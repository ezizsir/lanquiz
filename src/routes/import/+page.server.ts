import { m } from '$lib/paraglide/messages';
import { db, dbSelect } from '$lib/server/db';
import {
	AskTable,
	ChoiceTable,
	ContentTable,
	CropTable,
	HostTable,
	ImageTable,
	PickTable,
	PlayTable,
	QuestionTable,
	QuizTable
} from '$lib/server/db/schema';
import { error, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';

import type { Actions } from './$types';

interface Card {
	cover?: string;
	coverMetadata?: ImageMetadata;
	creator_username: string;
	description: string;
	slug: string;
	title: string;
	uuid: string;
}

interface ImageMetadata {
	crop?: { origin: { x: number; y: number }; target: { x: number; y: number } };
	height: number;
	width: number;
}

async function cacheImage({
	alt,
	createdAt,
	metadata,
	url
}: {
	alt: string;
	createdAt: number;
	metadata: ImageMetadata;
	url: string;
}) {
	const { crop, height, width } = metadata;
	await db
		.insert(ImageTable)
		.values({ alt, createdAt, height, id: url, width })
		.onConflictDoUpdate({ set: { alt, createdAt, height, width }, target: ImageTable.id });
	const base64 = Buffer.from(await (await (await fetch(url)).blob()).arrayBuffer()).toString(
		'base64'
	);
	await db
		.insert(ContentTable)
		.values({ base64, imageId: url })
		.onConflictDoUpdate({ set: { base64 }, target: ContentTable.imageId });
	if (crop) {
		await db
			.insert(CropTable)
			.values({
				imageId: url,
				originX: crop.origin.x,
				originY: crop.origin.y,
				targetX: crop.target.x,
				targetY: crop.target.y
			})
			.onConflictDoUpdate({
				set: {
					originX: crop.origin.x,
					originY: crop.origin.y,
					targetX: crop.target.x,
					targetY: crop.target.y
				},
				target: CropTable.imageId
			});
	}
}

export const actions = {
	default: async ({ request }) => {
		const host = 'https://create.kahoot.it';
		const cdn = 'https://images-cdn.kahoot.it';

		const { now, Quiz } = await dbSelect();
		const formData = await request.formData();
		let quizId = formData.get('quizId')?.toString().trim().replace(/\?.*/, '').split('/').at(-1);
		if (!quizId) {
			const search = formData.get('search')?.toString().trim();
			const author = formData.get('author')?.toString().trim();
			if (!search || search.length < 10) {
				error(400, m.pleaseSearchOrEnterUrl());
			}
			const {
				entities
			}: {
				entities: { card: Card }[];
			} = await (
				await fetch(
					(() => {
						const url = new URL(host);
						url.pathname = '/rest/kahoots';
						url.searchParams.set('query', search);
						return url;
					})()
				)
			).json();
			const entity = author
				? entities.find(({ card: { creator_username } }) =>
						creator_username.toLowerCase().includes(author.toLowerCase())
					)
				: entities.at(0);
			if (!entity) {
				error(400, m.quizNotFound());
			}
			quizId = entity.card.uuid;
		}

		const {
			card: { cover, coverMetadata, creator_username, description, slug, title },
			kahoot: { questions, themeId }
		}: {
			card: Card;
			kahoot: {
				questions: {
					choices?: { answer: string; correct: boolean }[];
					description?: string;
					image?: string;
					imageMetadata?: ImageMetadata;
					layout: string;
					question?: string;
					time?: number;
					title?: string;
					type: string;
				}[];
				themeId?: string;
			};
		} = await (
			await fetch(
				(() => {
					const url = new URL(host);
					url.pathname = `/rest/kahoots/${encodeURIComponent(quizId)}/card/`;
					url.searchParams.set('includeKahoot', 'true');
					return url;
				})()
			)
		).json();
		if (cover && coverMetadata) {
			await cacheImage({
				alt: `${title}. ${description}`,
				createdAt: now,
				metadata: coverMetadata,
				url: cover
			});
		}
		await db
			.insert(QuizTable)
			.values({
				coverId: cover,
				createdAt: now,
				creatorUsername: creator_username,
				description,
				id: quizId,
				slug,
				title
			})
			.onConflictDoUpdate({
				set: {
					coverId: cover,
					createdAt: now,
					creatorUsername: creator_username,
					description,
					slug,
					title
				},
				target: QuizTable.id
			});

		for (const { Host, id, Question } of Quiz.filter(({ id }) => id == quizId)) {
			for (const { pin } of Host) {
				await db.delete(AskTable).where(eq(AskTable.hostPin, pin));
			}
			for (const { pin, Play } of Host) {
				for (const { id: playId } of Play) {
					await db.delete(PickTable).where(eq(PickTable.playId, playId));
				}
				await db.delete(PlayTable).where(eq(PlayTable.hostPin, pin));
			}
			await db.delete(HostTable).where(eq(HostTable.quizId, id));
			for (const { id: questionId } of Question) {
				await db.delete(ChoiceTable).where(eq(ChoiceTable.questionId, questionId));
			}
			await db.delete(QuestionTable).where(eq(QuestionTable.quizId, id));
		}
		let questionPriority = 0;
		for (const {
			choices,
			description,
			image,
			imageMetadata,
			layout,
			question,
			time = 10e3,
			title,
			type
		} of questions) {
			if (type != 'quiz' && type != 'content') {
				error(400, m.unknownQuestionType({ type }));
			}
			if (layout != 'CLASSIC' && layout != 'TOP_IMAGE') {
				error(400, m.unknownQuestionLayout({ layout }));
			}
			const alt = [question, title, description].filter(Boolean).join(' - ');
			if (image && imageMetadata) {
				await cacheImage({ alt, createdAt: now, metadata: imageMetadata, url: image });
			}
			const [{ id: questionId }] = await db
				.insert(QuestionTable)
				.values({
					imageId: image,
					priority: questionPriority++,
					question: alt,
					quizId: quizId,
					time
				})
				.returning();
			let choicePriority = 0;
			for (const { answer, correct } of choices || []) {
				await db
					.insert(ChoiceTable)
					.values({ answer, correct: Number(correct), priority: choicePriority++, questionId });
			}
		}

		if (themeId) {
			const {
				background: { id },
				name
			} = await (
				await fetch(
					(() => {
						const url = new URL(host);
						url.pathname = `/rest/themes/${themeId}`;
						return url;
					})()
				)
			).json();
			const url = (() => {
				const url = new URL(cdn);
				url.pathname = `/${encodeURIComponent(id)}`;
				url.searchParams.set('auto', 'webp');
				url.searchParams.set('dpr', '1');
				return url;
			})().toString();
			await cacheImage({
				alt: name,
				createdAt: now,
				metadata: { height: 0, width: 0 }, // FIXME
				url
			});
			await db.update(QuizTable).set({ themeId: url }).where(eq(QuizTable.id, quizId));
		}

		redirect(303, `/details/${encodeURIComponent(slug)}/${encodeURIComponent(quizId)}`);
	}
} satisfies Actions;

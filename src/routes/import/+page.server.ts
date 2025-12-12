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
import { isResponseError, isValidationError, up } from 'up-fetch';
import {
	array,
	boolean,
	type InferInput,
	nullish,
	number,
	object,
	optional,
	parse,
	picklist,
	string
} from 'valibot';

import type { Actions } from './$types';

const ImageMetadata = object({
	crop: optional(
		object({
			origin: object({ x: number(), y: number() }),
			target: object({ x: number(), y: number() })
		})
	),
	height: number(),
	width: number()
});

const Card = object({
	cover: string(),
	coverMetadata: optional(ImageMetadata),
	creator_username: string(),
	description: string(),
	slug: string(),
	title: string(),
	uuid: string()
});

async function cacheImage({
	alt,
	createdAt,
	metadata,
	url
}: {
	alt: string;
	createdAt: number;
	metadata: InferInput<typeof ImageMetadata>;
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
		const kahoot = up(fetch, () => ({ baseUrl: host }));

		const { now, Quiz } = await dbSelect();
		const formData = await request.formData();
		const parsed = parse(
			object({
				author: string(),
				quizId: string(),
				search: string()
			}),
			{
				author: formData.get('author'),
				quizId: formData.get('quizId'),
				search: formData.get('search')
			}
		);
		let quizId = parsed.quizId.trim().replace(/\?.*/, '').split('/').at(-1);
		if (!quizId) {
			let { author, search } = parsed;
			author = author.trim();
			search = search.trim();
			if (!search || search.length < 10) {
				error(400, m.pleaseSearchOrEnterUrl());
			}
			const { entities } = await kahoot('/rest/kahoots', {
				params: { query: search },
				schema: object({ entities: array(object({ card: Card })) })
			});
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

		let restKahootsIdCard;
		try {
			restKahootsIdCard = await kahoot(`/rest/kahoots/${encodeURIComponent(quizId)}/card/`, {
				params: { includeKahoot: 'true' },
				schema: object({
					card: Card,
					kahoot: object({
						questions: array(
							object({
								choices: optional(array(object({ answer: string(), correct: boolean() }))),
								description: optional(string()),
								image: optional(string()),
								imageMetadata: optional(ImageMetadata),
								layout: picklist(['CLASSIC', 'TOP_IMAGE', 'TRUE_FALSE']),
								question: optional(string()),
								time: optional(number()),
								title: optional(string()),
								type: picklist(['quiz', 'content'])
							})
						),
						themeId: nullish(string())
					})
				})
			});
		} catch (e) {
			if (isResponseError(e) && e.status == 400) {
				error(400, m.unsupportedUrl());
			} else if (isValidationError(e)) {
				error(400, m.quizHasUnsupportedFeatures());
			} else {
				throw e;
			}
		}
		const {
			card: { cover, coverMetadata, creator_username, description, slug, title },
			kahoot: { questions, themeId }
		} = restKahootsIdCard;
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
			question,
			time = 10e3,
			title
		} of questions) {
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
			} = await kahoot(`/rest/themes/${themeId}`, {
				schema: object({ background: object({ id: string() }), name: string() })
			});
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

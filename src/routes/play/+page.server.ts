import { m } from '$lib/paraglide/messages';
import { db, dbContent, dbSelect } from '$lib/server/db';
import { PickTable, UserTable } from '$lib/server/db/schema';
import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { nullable, object, parse, string } from 'valibot';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	const { Quiz, User } = await dbSelect();
	const playId = cookies.get('playId')?.toString();
	const quiz = Quiz.find(({ Host }) =>
		Host.some(({ Play }) => Play.some(({ id }) => id == playId))
	);
	if (!quiz) {
		error(404);
	}
	const { Content } = await dbContent({
		imageIds: [quiz.theme?.id, ...quiz.Question.map(({ Image }) => Image?.id)]
	});
	const host = quiz.Host.find(({ Play }) => Play.some(({ id }) => id == playId))!;
	const unasked = quiz.Question.filter(
		({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
	);
	const user = User.find(({ id }) => id == host.Play.find(({ id }) => id == playId)!.userId)!;
	return { Content, host, quiz, unasked, user };
};

export const actions = {
	pick: async ({ cookies, request }) => {
		const playId = cookies.get('playId')!.toString();
		const formData = await request.formData();
		const { choiceId } = parse(object({ choiceId: string() }), {
			choiceId: formData.get('choiceId')
		});
		const { now, Quiz } = await dbSelect();
		if (!Quiz.find(({ Host }) => Host.some(({ Play }) => Play.some(({ id }) => id == playId)))) {
			error(404);
		}
		if (
			!Quiz.some(({ Question }) =>
				Question.some(({ Choice }) => Choice.some(({ id }) => id == choiceId))
			)
		) {
			error(400, m.answerNotFound());
		}
		await db.insert(PickTable).values({ choiceId, createdAt: now, playId });
	},

	user: async ({ cookies, request }) => {
		const playId = cookies.get('playId')!.toString();
		const formData = await request.formData();
		const { name, nick } = parse(
			object({
				name: nullable(string()),
				nick: nullable(string())
			}),
			{
				name: formData.get('name'),
				nick: formData.get('nick')
			}
		);
		const { Quiz, User } = await dbSelect();
		const quiz = Quiz.find(({ Host }) =>
			Host.some(({ Play }) => Play.some(({ id }) => id == playId))
		);
		if (!quiz) {
			error(400, m.quizNotFound());
		}
		const host = quiz.Host.find(({ Play }) => Play.some(({ id }) => id == playId))!;
		const user = User.find(({ id }) => id == host.Play.find(({ id }) => id == playId)!.userId)!;
		if (nick) {
			await db.update(UserTable).set({ nick }).where(eq(UserTable.id, user.id));
		}
		if (name) {
			await db.update(UserTable).set({ name }).where(eq(UserTable.id, user.id));
		}
	}
} satisfies Actions;

import { m } from '$lib/paraglide/messages';
import { db, dbContent, dbSelect } from '$lib/server/db';
import { PickTable, UserTable } from '$lib/server/db/schema';
import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';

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
		const choiceId = formData.get('choiceId')?.toString();
		if (!choiceId) {
			error(400, m.pleaseChoose());
		}
		const { now } = await dbSelect();
		await db.insert(PickTable).values({ choiceId, createdAt: now, playId });
	},

	user: async ({ cookies, request }) => {
		const playId = cookies.get('playId')!.toString();
		const formData = await request.formData();
		const nick = formData.get('nick')?.toString().trim();
		const name = formData.get('name')?.toString().trim();
		const { Quiz, User } = await dbSelect();
		const quiz = Quiz.find(({ Host }) =>
			Host.some(({ Play }) => Play.some(({ id }) => id == playId))
		)!;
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

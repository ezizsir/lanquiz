import { db, dbContent, dbSelect } from '$lib/server/db';
import { HostTable } from '$lib/server/db/schema';
import { error, redirect } from '@sveltejs/kit';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const { Quiz } = await dbSelect();
	const quiz = Quiz.find(({ id }) => id == params.id);
	if (!quiz) {
		error(404);
	}
	const { Content } = await dbContent({
		imageIds: [quiz.cover?.id, quiz.theme?.id, ...quiz.Question.map(({ Image }) => Image?.id)]
	});
	return { Content, params, quiz };
};

export const actions = {
	host: async ({ cookies, params }) => {
		const { now, Quiz } = await dbSelect();
		if (!Quiz.some(({ id }) => id == params.id)) {
			error(404);
		}
		const [{ pin }] = await db
			.insert(HostTable)
			.values({ createdAt: now, quizId: params.id })
			.returning();
		cookies.set('hostPin', pin.toString(), {
			path: '/',
			secure: /^https/.test(process.env.ORIGIN || '')
		});
		redirect(303, '/host');
	}
} satisfies Actions;

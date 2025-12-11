import { m } from '$lib/paraglide/messages';
import { db, dbContent, dbSelect } from '$lib/server/db';
import { AskTable } from '$lib/server/db/schema';
import { error, redirect } from '@sveltejs/kit';
import shuffle from 'lodash/shuffle';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	const { Quiz } = await dbSelect();
	const hostPin = Number(cookies.get('hostPin'));
	const quiz = Quiz.find(({ Host }) => Host.some(({ pin }) => pin == hostPin));
	if (!quiz) {
		error(404);
	}
	const { Content } = await dbContent({
		imageIds: [quiz.theme?.id, ...quiz.Question.map(({ Image }) => Image?.id)]
	});
	const host = quiz.Host.find(({ pin }) => pin == hostPin)!;
	const unasked = quiz.Question.filter(
		({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
	);
	return { Content, host, quiz, unasked };
};

export const actions = {
	ask: async ({ cookies }) => {
		const hostPin = Number(cookies.get('hostPin'));
		const { now, Quiz } = await dbSelect();
		const quiz = Quiz.find(({ Host }) => Host.find(({ pin }) => pin == hostPin));
		if (!quiz) {
			error(400, m.quizNotFoundByPin());
		}
		const host = quiz.Host.find(({ pin }) => pin == hostPin)!;
		const unasked = quiz.Question.filter(
			({ id }) => !host.Ask.some(({ questionId }) => questionId == id)
		);
		const question = shuffle(unasked).pop();
		if (!question) {
			error(400, m.noMoreQuestionsInQuiz());
		}
		await db.insert(AskTable).values({ createdAt: now, hostPin, questionId: question.id });
		redirect(303, '/host');
	}
} satisfies Actions;

import { m } from '$lib/paraglide/messages';
import { db, dbSelect } from '$lib/server/db';
import { PlayTable, UserTable } from '$lib/server/db/schema';
import { error, redirect } from '@sveltejs/kit';
import shuffle from 'lodash/shuffle';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const { Quiz } = await dbSelect();
	return { Quiz };
};

export const actions = {
	play: async ({ cookies, request }) => {
		const formData = await request.formData();
		const hostPin = Number(formData.get('hostPin')?.toString().trim());
		const { now, Quiz } = await dbSelect();
		if (!Quiz.some(({ Host }) => Host.some(({ pin }) => pin == hostPin))) {
			error(400, m.quizNotFoundByPin());
		}
		const [{ id: userId }] = await db
			.insert(UserTable)
			.values({
				createdAt: now,
				emoji: shuffle([
					'🐱',
					'🦊',
					'🐯',
					'🦬',
					'🐭',
					'🦔',
					'🐧',
					'🦆',
					'🦇',
					'🦖',
					'🐸',
					'🐞',
					'🐠',
					'🐍',
					'🐢',
					'🐻',
					'🐨'
				]).shift()
			})
			.returning();
		const [{ id: playId }] = await db
			.insert(PlayTable)
			.values({ createdAt: now, hostPin, userId })
			.returning();
		cookies.set('playId', playId, { path: '/', secure: /^https/.test(process.env.ORIGIN || '') });
		redirect(303, '/play');
	}
} satisfies Actions;

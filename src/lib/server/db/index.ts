import { env } from '$env/dynamic/private';
import { inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { createRequire } from 'module';

import * as schema from './schema';

if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

// https://github.com/WiseLibs/better-sqlite3/issues/887#issuecomment-2587155409
const require = createRequire(import.meta.url);
const Database = require('better-sqlite3');

const client = new Database(env.DATABASE_URL.replace('file:', ''));
process.on('sveltekit:shutdown', () => {
	client.close();
});

export const db = drizzle(client, { schema });

export async function dbContent({ imageIds }: { imageIds: (null | string | undefined)[] }) {
	const Content = await db.query.ContentTable.findMany({
		where: inArray(
			schema.ContentTable.imageId,
			imageIds.filter(Boolean).map((x) => x!)
		)
	});
	return { Content };
}

export async function dbSelect() {
	const now = Date.now();
	const User = await db.query.UserTable.findMany();
	const Quiz = (
		await db.query.QuizTable.findMany({
			with: {
				cover: true,
				Host: {
					with: {
						Ask: true,
						Play: { with: { Pick: true } }
					}
				},
				Question: { with: { Choice: true, Image: true } },
				theme: true
			}
		})
	).map((quiz) => ({
		...quiz,
		Host: quiz.Host.map((host) => ({
			...host,
			Play: host.Play.map((play) => ({
				...play,
				score: play.Pick.filter(({ choiceId }) =>
					quiz.Question.some(({ Choice }) =>
						Choice.some(({ correct, id }) => id == choiceId && correct)
					)
				).length,
				user: User.find(({ id }) => id == play.userId)!
			})).sort((a, b) => b.score - a.score),
			unanswered: quiz.Question.filter(
				({ Choice, id, time }) =>
					host.Ask.some(
						({ createdAt, questionId }) => questionId == id && createdAt >= now - time
					) &&
					!host.Play.every(({ Pick }) =>
						Pick.some(({ choiceId }) => Choice.some(({ id }) => id == choiceId))
					)
			)
		}))
	}));
	return { now, Quiz, User };
}

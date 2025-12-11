import type { RequestHandler } from '@sveltejs/kit';

import { dbSelect } from '$lib/server/db';

export const GET: RequestHandler = async () => {
	const { Quiz } = await dbSelect();
	return Response.json(Quiz.map(({ Host }) => Host));
};

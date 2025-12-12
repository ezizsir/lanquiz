<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '$lib/paraglide/messages';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.quizList()} - Lanquiz</title>
</svelte:head>

<form action="?/play" method="POST" use:enhance>
	<p>
		<label for="hostPin">{m.gamePin({ pin: '' })}</label>
		<input id="hostPin" name="hostPin" type="number" />
	</p>
	<p>
		<button>{m.playQuiz()}</button>
	</p>
</form>

<p>{m.or()}</p>
<p><a href={resolve('/import')}>{m.importQuiz()}</a></p>
<ol>
	{#each data.Quiz.sort((a, b) => a.createdAt - b.createdAt) as quiz (quiz.id)}
		<li>
			<a href={resolve(`/details/${encodeURIComponent(quiz.slug)}/${encodeURIComponent(quiz.id)}`)}>
				{quiz.title}
			</a>
			{quiz.creatorUsername}
		</li>
	{/each}
</ol>

<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<p><a href={resolve('/')}>{m.quizList()}</a></p>
<h1>{data.quiz.title}</h1>
<p>{data.quiz.description}</p>
<p>{data.quiz.creatorUsername} {new Date(data.quiz.createdAt).toLocaleDateString(getLocale())}</p>

{#if data.quiz.theme}
	{#each data.Content.filter(({ imageId }) => imageId == data.quiz.theme!.id) as content (content.imageId)}
		<p>
			<img
				alt={data.quiz.theme.alt}
				title={data.quiz.theme.alt}
				src={`data:image/png;base64,${content.base64}`}
				width={data.quiz.theme.width || 300}
				height={data.quiz.theme.height || 200}
			/>
		</p>
	{/each}
{/if}

{#if data.quiz.cover}
	{#each data.Content.filter(({ imageId }) => imageId == data.quiz.cover!.id) as content (content.imageId)}
		<p>
			<img
				alt={data.quiz.cover.alt}
				title={data.quiz.cover.alt}
				src={`data:image/png;base64,${content.base64}`}
				width={data.quiz.cover.width}
				height={data.quiz.cover.height}
			/>
		</p>
	{/each}
{/if}

<ol class="questions">
	{#each data.quiz.Question.sort((a, b) => a.priority - b.priority) as question (question.id)}
		<li>
			<h2>{question.question}</h2>
			<p>{m.s({ value: Math.floor(question.time / 1000) })}</p>
			{#if question.Image}
				{#each data.Content.filter(({ imageId }) => imageId == question.Image!.id) as content (content.imageId)}
					<p>
						<img
							alt={question.Image.alt}
							title={question.Image.alt}
							src={`data:image/png;base64,${content.base64}`}
							width={question.Image.width}
							height={question.Image.height}
						/>
					</p>
				{/each}
			{/if}
			<ol class="choices">
				{#each question.Choice.sort((a, b) => a.priority - b.priority) as choice (choice.id)}
					<li>
						<h3>
							{choice.answer}
							{#if choice.correct}
								<span class="correct">✅</span>
							{/if}
						</h3>
					</li>
				{/each}
			</ol>
		</li>
	{/each}
</ol>
<form method="POST" action="?/host" use:enhance>
	<p><button>{m.hostQuiz()}</button></p>
</form>

<style>
	img {
		max-width: 12em;
		height: auto;
	}
</style>

<script lang="ts">
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { m } from '$lib/paraglide/messages';

	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	$effect(() => {
		let length = 0;
		let isFetching = false;
		const interval = setInterval(async () => {
			if (!isFetching) {
				isFetching = true;
				let text;
				try {
					text = await (await fetch('/api/host')).text();
				} finally {
					isFetching = false;
				}
				if (text) {
					const newLength = text.length;
					if (newLength != length) {
						length = newLength;
						await refreshAll();
					}
				}
			}
		}, 1000);
		return () => clearInterval(interval);
	});
</script>

<svelte:head>
	{#if data.unasked.length || data.host.unanswered.length}
		<title>{data.quiz.title}</title>
	{:else}
		<title>{m.quizFinished()}</title>
	{/if}
</svelte:head>

{#if !data.unasked.length && !data.host.unanswered.length}
	<p><a href={resolve('/')}>{m.quizList()}</a></p>
	<h1>{m.quizFinished()}</h1>
{/if}

{#if data.quiz.theme}
	{#each data.Content.filter(({ imageId }) => imageId == data.quiz.theme!.id) as content (content.imageId)}
		<p>
			<img
				alt={data.quiz.theme.alt}
				height={data.quiz.theme.height || 200}
				src={`data:image/png;base64,${content.base64}`}
				title={data.quiz.theme.alt}
				width={data.quiz.theme.width || 300}
			/>
		</p>
	{/each}
{/if}

{#if data.host.unanswered.length}
	{#each data.host.unanswered.slice(0, 1) as question (question.id)}
		<h1>{question.question}</h1>
		<p>{m.s({ value: Math.floor(question.time / 1000) })}</p>
		{#if question.Image}
			{#each data.Content.filter(({ imageId }) => imageId == question.Image!.id) as content (content.imageId)}
				<p>
					<img
						alt={question.Image.alt}
						height={question.Image.height}
						src={`data:image/png;base64,${content.base64}`}
						title={question.Image.alt}
						width={question.Image.width}
					/>
				</p>
			{/each}
		{/if}
		<ol class="choices">
			{#each question.Choice.sort((a, b) => a.priority - b.priority) as choice (choice.id)}
				<li>
					<h3>{choice.answer}</h3>
				</li>
			{/each}
		</ol>
	{/each}
{:else}
	{#if data.unasked.length}
		{#if data.unasked.length == data.quiz.Question.length}
			<p class="pin">{m.gamePin({ pin: data.host.pin })}</p>
		{/if}
		<form action="?/ask" method="POST" use:enhance>
			<button>
				{#if data.unasked.length == data.quiz.Question.length}
					{m.startQuiz()}
				{:else}
					{m.nextQuestion()}
				{/if}
			</button>
		</form>
	{/if}
	<ol>
		{#each data.host.Play as play (play.id)}
			<li>
				{play.user.emoji}
				{play.user.nick}
				<b>{play.user.name}</b>{#if play.score}: {play.score}{/if}
			</li>
		{/each}
	</ol>
{/if}

<style>
	.pin {
		font-size: 2.5em;
	}
	img {
		max-width: 12em;
		height: auto;
	}
</style>

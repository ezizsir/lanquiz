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
				title={data.quiz.theme.alt}
				src={`data:image/png;base64,${content.base64}`}
				width={data.quiz.theme.width || 300}
				height={data.quiz.theme.height || 200}
			/>
		</p>
	{/each}
{/if}

<form method="POST" action="?/user" use:enhance>
	<p>{data.user.emoji}</p>
	{#if data.unasked.length}
		<p>
			<label for="nick">{m.nick()}</label>
			<input id="nick" name="nick" value={data.user.nick} />
		</p>
	{:else}
		<p>{data.user.nick}</p>
		{#if !data.host.unanswered.length}
			<p>
				<label for="name">{m.realName()}</label>
				<input id="name" name="name" value={data.user.name} />
				({m.ifResultIsGood()})
			</p>
		{/if}
	{/if}
	<p><button>{m.save()}</button></p>
</form>

{#if data.host.unanswered.length}
	{#each data.host.unanswered.slice(0, 1) as question (question.id)}
		<h1>{question.question}</h1>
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
					{#if data.host.Play.find(({ userId }) => userId == data.user.id)?.Pick.some( ({ choiceId }) => question.Choice.some(({ id }) => id == choiceId) )}
						<h3>
							{choice.answer}
							{#if choice.correct}✅{/if}
						</h3>
					{:else}
						<form method="POST" action="?/pick" use:enhance>
							<input type="hidden" name="choiceId" value={choice.id} />
							<button><h3>{choice.answer}</h3></button>
						</form>
					{/if}
				</li>
			{/each}
		</ol>
	{/each}
{:else}
	<ol>
		{#each data.host.Play as play (play.id)}
			<li>
				{play.user.emoji}
				{#if play.user.nick == data.user.nick}<b>{play.user.nick}</b>{:else}{play.user.nick}{/if}
				<i>{play.user.name}</i>{#if play.score}: {play.score}{/if}
			</li>
		{/each}
	</ol>
{/if}

<style>
	img {
		max-width: 12em;
		height: auto;
	}
</style>

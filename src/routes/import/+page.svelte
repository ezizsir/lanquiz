<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { m } from '$lib/paraglide/messages';
</script>

<svelte:head>
	<title>{m.importQuiz()}</title>
</svelte:head>

<p><a href={resolve('/')}>{m.quizList()}</a></p>
<h1>{m.import()}</h1>
<form method="POST" use:enhance>
	<p><label for="quizId">{m.url()}</label> <input id="quizId" name="quizId" type="url" /></p>
	<p>{m.or()}</p>
	<p>
		<label for="search">{m.search()}</label>
		<input id="search" name="search" placeholder="unity beginner lesson 11" />
	</p>
	<p>
		<label for="author">{m.author()}</label>
		<input id="author" name="author" placeholder="nykula" />
	</p>
	<button>{m.importQuiz()}</button>
</form>

<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import { m } from '$lib/paraglide/messages';

	let { children } = $props();
</script>

<svelte:head>
	<link href={favicon} rel="icon" />
</svelte:head>

{@render children()}

<p>
	{m.sourceCode()}:
	<a href="https://codeberg.org/nykula/lanquiz" rel="noopener noreferrer" target="_blank">Lanquiz</a
	>
</p>

<style>
	:root {
		color-scheme: dark light;
		font-family: system-ui, sans-serif;
	}
	:global(.choices > :nth-child(1) h3) {
		color: red;
	}
	:global(.choices > :nth-child(1) h3::before) {
		content: '◀ ';
	}
	:global(.choices > :nth-child(2) h3) {
		color: blue;
	}
	:global(.choices > :nth-child(2) h3::before) {
		content: '◆ ';
	}
	:global(.choices > :nth-child(3) h3) {
		color: orange;
	}
	:global(.choices > :nth-child(3) h3::before) {
		content: '● ';
	}
	:global(.choices > :nth-child(4) h3) {
		color: green;
	}
	:global(.choices > :nth-child(4) h3::before) {
		content: '■ ';
	}
</style>

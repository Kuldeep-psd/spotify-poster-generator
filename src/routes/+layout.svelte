<script>
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import AppHeader from '$lib/components/AppHeader.svelte';
	import { page } from '$app/state';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="app-shell">
	<AppHeader active={page.url.pathname === '/info' ? 'info' : 'studio'} />
	<div class="route-content">
		{@render children?.()}
	</div>
</div>

<style>
	.app-shell { position: fixed; inset: 0; height: 100dvh; display: flex; flex-direction: column; overflow: hidden; background: var(--bg); }
	.route-content { flex: 1; min-width: 0; min-height: 0; overflow: hidden; }
</style>

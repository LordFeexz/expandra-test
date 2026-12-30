<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';

	let {
		action,
		children,
		retryMessage = 'Could not complete the request. Try again.'
	}: { action?: string; children: Snippet<[boolean]>; retryMessage?: string } = $props();
	let pending = $state(false);
	let retry = $state(false);
</script>

<form
	method="POST"
	{action}
	aria-busy={pending}
	class="grid gap-3"
	{@attach enhance(({ cancel }) => {
		if (pending) {
			cancel();
			return;
		}
		pending = true;
		retry = false;
		return async ({ result, update }) => {
			try {
				if (result.type === 'error') retry = true;
				else await update({ reset: false });
			} finally {
				pending = false;
			}
		};
	})}
>
	{@render children(pending)}
	{#if retry}<p class="text-sm" role="alert">{retryMessage}</p>{/if}
</form>

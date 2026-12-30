<script lang="ts">
	import Brand from '#lib/components/Brand.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="min-h-dvh">
	<header
		class="flex min-h-[62px] flex-wrap items-center justify-between gap-3 border-b border-rule bg-navigation px-4 py-2 sm:px-6"
	>
		<Brand />
		<p class="max-w-full text-sm [overflow-wrap:anywhere] text-secondary">{data.account.name}</p>
	</header>
	{@render children()}
</div>

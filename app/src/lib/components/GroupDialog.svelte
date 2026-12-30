<script lang="ts">
	import { Dialog } from 'bits-ui';
	import gsap from 'gsap';
	import { X } from 'lucide-svelte';
	import type { Snippet } from 'svelte';

	let {
		title,
		description,
		trigger,
		triggerClass = 'secondary-button',
		drawer = false,
		open = $bindable(false),
		children
	}: {
		title: string;
		description: string;
		trigger: Snippet;
		triggerClass?: string;
		drawer?: boolean;
		open?: boolean;
		children: Snippet;
	} = $props();

	function entrance(node: HTMLElement) {
		const motion = gsap.matchMedia();
		motion.add('(prefers-reduced-motion: no-preference)', () => {
			gsap.from(node, {
				x: drawer ? -20 : 0,
				y: drawer ? 0 : 12,
				opacity: 0,
				duration: 0.2,
				ease: 'power2.out'
			});
		});
		return () => motion.revert();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger class={triggerClass}>{@render trigger()}</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-20 bg-black/55" />
		<Dialog.Content
			class={drawer
				? 'fixed inset-y-0 left-0 z-30 w-[min(20rem,calc(100%-2rem))] overflow-y-auto bg-navigation'
				: 'fixed inset-x-0 bottom-0 z-30 mx-auto max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-rule bg-navigation sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 sm:rounded-xl'}
		>
			<div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:p-6" {@attach entrance}>
				<div class="flex items-start justify-between gap-2">
					<div class="min-w-0">
						<Dialog.Title class="text-lg font-semibold [overflow-wrap:anywhere]">
							{title}
						</Dialog.Title>
						<Dialog.Description class="mt-1 text-sm text-secondary">
							{description}
						</Dialog.Description>
					</div>
					<Dialog.Close aria-label="Close" class="secondary-button size-11 shrink-0 p-0">
						<X size={18} aria-hidden="true" />
					</Dialog.Close>
				</div>
				{@render children()}
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

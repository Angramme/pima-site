<script>
	import { cn } from "#lib/util.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	} = $props();
</script>

<div bind:this={ref} data-slot="card-content" class={cn(className)} {...restProps}>
	{@render children?.()}
</div>
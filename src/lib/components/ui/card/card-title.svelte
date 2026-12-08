<script>
	import { cn } from "#lib/util.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="card-title"
	class={cn("text-2xl leading-tight", className)}
	{...restProps}
>
	{@render children?.()}
</div>
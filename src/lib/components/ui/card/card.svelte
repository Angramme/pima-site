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
	data-slot="card"
	class={cn(
		"text-card-foreground flex flex-col gap-6 pt-16",
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
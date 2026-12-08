// A long text, cut to its first lines until the reader asks for the rest.
import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

export default function Expandable({ children }: { children: ComponentChildren }){
    const [open, setOpen] = useState(false);
    return (
        <>
            <div class={`relative ${open ? "" : "max-h-64 overflow-hidden"}`}>
                {children}
                {!open && <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background" />}
            </div>
            <button class="mt-4 cursor-pointer text-sm underline underline-offset-4" onClick={() => setOpen(!open)}>
                {open ? "Réduire" : "Lire la suite"}
            </button>
        </>
    );
}

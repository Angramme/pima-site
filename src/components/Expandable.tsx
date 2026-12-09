// A text in a box of fixed height, so that every entry of a list is as tall as the others;
// a longer one is cut with a fade until the reader asks for the rest.
import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";

export default function Expandable({ children }: { children: ComponentChildren }){
    const [open, setOpen] = useState(false);
    // before hydration (and without JavaScript) every text is treated as long
    const [overflows, setOverflows] = useState(true);
    const box = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const el = box.current;
        if(el) setOverflows(el.scrollHeight > el.clientHeight + 1);
    }, []);

    return (
        <>
            <div ref={box} class={`relative ${open ? "" : "h-64 overflow-hidden"}`}>
                {children}
                {!open && overflows && <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background" />}
            </div>
            {/* kept in place when there is nothing more to read: the height stays the same */}
            <button class={`mt-4 cursor-pointer text-sm underline underline-offset-4 ${overflows ? "" : "invisible"}`}
                disabled={!overflows} onClick={() => setOpen(!open)}>
                {open ? "Réduire" : "Lire la suite"}
            </button>
        </>
    );
}

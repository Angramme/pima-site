// Dev only: press "g" to show the 12 column grid over the page.
import { useEffect, useState } from "preact/hooks";

export default function GridOverlay(){
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        function onkeydown(e: KeyboardEvent){
            const target = e.target as HTMLElement;
            if(e.key != "g" || e.metaKey || e.ctrlKey || e.altKey) return;
            if(target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
            setVisible(v => !v);
        }
        window.addEventListener("keydown", onkeydown);
        return () => window.removeEventListener("keydown", onkeydown);
    }, []);

    if(!visible) return null;
    return (
        <div class="pointer-events-none fixed inset-0 z-[100]" aria-hidden="true">
            <div class="wrap h-full">
                <div class="swiss-grid h-full">
                    {Array.from({ length: 12 }, (_, i) => (
                        <div class={`h-full bg-red-500/10 outline outline-1 outline-red-500/30 ${i >= 4 ? "hidden md:block" : ""}`} />
                    ))}
                </div>
            </div>
        </div>
    );
}

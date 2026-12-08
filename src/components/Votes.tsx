// Votes on a conseil: chevron, score, chevron, flush right, on the first line of the entry.
import { actions } from "astro:actions";
import { ChevronDown, ChevronUp } from "lucide-preact";
import { useState } from "preact/hooks";

type Vote = "up" | "down" | null;

export default function Votes(props: { id: string | null, upvotes: number, downvotes: number, mine: Vote }){
    // counts without our own vote, so changing it is just a matter of adding it back
    const [others] = useState({
        up: props.upvotes - (props.mine == "up" ? 1 : 0),
        down: props.downvotes - (props.mine == "down" ? 1 : 0),
    });
    const [mine, setMine] = useState<Vote>(props.mine);
    const [busy, setBusy] = useState<"up" | "down" | null>(null);

    const up = others.up + (mine == "up" ? 1 : 0);
    const down = others.down + (mine == "down" ? 1 : 0);
    const score = up - down;

    async function vote(clicked: "up" | "down"){
        if(!props.id || busy) return;
        const next = mine == clicked ? null : clicked;
        const before = mine;
        setMine(next);
        setBusy(clicked);
        const { error } = await actions.vote({ id: props.id, vote: next });
        if(error) setMine(before);
        setBusy(null);
    }

    const button = (kind: "up" | "down") => {
        const label = kind == "up" ? "Utile" : "Pas utile";
        const Icon = kind == "up" ? ChevronUp : ChevronDown;
        return (
            <button
                type="button"
                onClick={() => vote(kind)}
                disabled={!props.id}
                aria-pressed={mine == kind}
                aria-label={label}
                title={props.id ? label : "Connectez-vous pour voter"}
                class={`grid cursor-pointer place-items-center text-muted-foreground enabled:hover:text-foreground disabled:cursor-default ${mine == kind ? "text-foreground" : ""}`}
            >{busy == kind ? <span class="spinner text-xs" /> : <Icon class="size-4" strokeWidth={1.5} />}</button>
        );
    };

    return (
        <div class="col-span-4 flex h-7 items-center gap-2 md:col-span-2 md:col-start-11 md:justify-end">
            {button("up")}
            <span class="tabular-nums" title={`${up} pour, ${down} contre`}>{score > 0 ? "+" : ""}{score}</span>
            {button("down")}
        </div>
    );
}

// Admin: deleting an account takes typing its login first.
import { useState } from "preact/hooks";

export default function ConfirmDelete(props: { action: string, user_id: string, login: string, allowed: boolean }){
    const [typed, setTyped] = useState("");
    return (
        <form method="POST" action={props.action}>
            <input name="user_id" type="hidden" value={props.user_id} />
            <label for="confirm_login" class="block text-sm text-muted-foreground">
                Pour supprimer ce compte, tapez son login <span class="font-mono text-foreground">{props.login}</span>
            </label>
            <div class="mt-3 flex flex-wrap gap-3">
                <input id="confirm_login" value={typed} onInput={(e) => setTyped(e.currentTarget.value)} type="text" autocomplete="off"
                    class="min-w-0 flex-1 border-0 bg-transparent py-2 outline-none" />
                <button class="btn btn-danger" disabled={typed != props.login || !props.allowed}>Supprimer</button>
            </div>
        </form>
    );
}

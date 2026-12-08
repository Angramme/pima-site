// Deleting one's own account: unlock the button, press it, then confirm.
import { useRef, useState } from "preact/hooks";

export default function DeleteAccount({ action, error }: { action: string, error: string | null }){
    const [unlocked, setUnlocked] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const form = useRef<HTMLFormElement>(null);

    function delete_now(){
        if(!confirm("Voulez-vous vraiment supprimer votre compte ? Attention, cette opération n'est pas réversible.")) return;
        setDeleting(true);
        form.current?.submit();
    }

    return (
        <form ref={form} method="POST" action={action}>
            <fieldset class="danger">
                <legend>Supprimer ce compte</legend>
                {error && <p class="error">Erreur : {error}</p>}
                <p class="info">
                    Pour supprimer votre compte, débloquez d'abord le bouton « Supprimer
                    ce compte » avec le bouton « Débloquer ». Ensuite appuyez sur
                    « Supprimer ce compte ». Enfin confirmez que vous voulez supprimer
                    votre compte.
                </p>
                <input type="button" value="Débloquer" onClick={() => setUnlocked(true)} />
                <button type="button" onClick={delete_now} disabled={!unlocked} aria-busy={deleting}>Supprimer ce compte</button>
            </fieldset>
        </form>
    );
}

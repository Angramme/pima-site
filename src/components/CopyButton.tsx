import { useState } from "preact/hooks";

export default function CopyButton({ text }: { text: string }){
    const [copied, setCopied] = useState(false);
    return (
        <input type="button" value={copied ? "copié" : "copier"}
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))} />
    );
}

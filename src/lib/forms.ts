/**
 * The form `action` for an Astro action that keeps the page's own query string
 * (e.g. ?redirect= on /login, ?token= on /setup); `actions.x` alone would drop it.
 * @param action e.g. actions.login, which is the string "?_action=login"
 */
export function form_action(url: URL, action: string){
    const params = new URLSearchParams(url.search);
    for(const [k, v] of new URLSearchParams(action)) params.set(k, v);
    return `${url.pathname}?${params}`;
}

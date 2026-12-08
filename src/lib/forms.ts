/**
 * The form `action` for an Astro action that keeps the page's own query string
 * (e.g. ?redirect= on /login, ?token= on /setup); `actions.x` alone would drop it.
 * @param action e.g. actions.login, a function whose toString() is "?_action=login"
 */
export function form_action(url: URL, action: { toString(): string }){
    const params = new URLSearchParams(url.search);
    // String(): given the function itself, URLSearchParams would read its properties instead
    // (only in production builds, where they are enumerable)
    for(const [k, v] of new URLSearchParams(String(action))) params.set(k, v);
    return `${url.pathname}?${params}`;
}

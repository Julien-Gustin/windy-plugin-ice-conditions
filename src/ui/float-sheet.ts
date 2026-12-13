/**
 * Svelte action for the phone layout: moves the plugin out of Windy's container into <body>, where our CSS
 * places it as a sheet fixed to the bottom of the screen.
 *
 * Why: Windy's phone container ('small') has a fixed height and clips its content, and on narrow tablets
 * its desktop pane covers the map. Outside of it, the sheet can be small (map usable) or fill the whole
 * screen. Windy's container is made see-through meanwhile, and everything is put back on destroy.
 */
export function floatSheet(node: HTMLElement, enabled: boolean) {
    if (!enabled) return {};
    const saved: [HTMLElement, string][] = [];
    for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
        saved.push([el, el.style.cssText]);
        el.style.background = 'transparent';
        el.style.boxShadow = 'none';
        el.style.pointerEvents = 'none';
    }
    document.body.appendChild(node);
    return {
        destroy() {
            node.remove();
            saved.forEach(([el, css]) => (el.style.cssText = css));
        },
    };
}

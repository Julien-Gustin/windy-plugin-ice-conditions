// Used by editors and svelte-check; the build has its own preprocess setup in rollup.config.js.
import sveltePreprocess from 'svelte-preprocess';

export default { preprocess: sveltePreprocess() };

import { mergeConfig } from 'vite';
import baseConfig from './vite.config';

// Phones drop the dev socket whenever the browser goes to the background, and the
// Vite client answers a dropped socket with location.reload(). Serve without one;
// source changes show up after a manual refresh.
export default mergeConfig(baseConfig, { server: { hmr: false, ws: false } });

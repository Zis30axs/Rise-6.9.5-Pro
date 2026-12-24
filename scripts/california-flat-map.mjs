// Legacy source geometry for comparing map layouts. The current California sheet
// uses its own atlas coordinates and is maintained directly in flat-map/data.json.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const CALIFORNIA_BOUNDS = [-216, -240, 216, 245];

/** Preserved planar coastline, including the Bay Area islands and inland holes.
 * The old terrain mesh was projected once into these ordered 2D rings. The
 * source-geometry compiler now reproduces the same paths without any GLB reader.
 */
export function californiaLand() {
  return JSON.parse(readFileSync(new URL('../assets/california-sandbox/planar-land.json', import.meta.url), 'utf8'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.info('加州二维地图使用独立坐标，请在 src/frontend/flat-map/data.json 中维护；旧沙盘坐标可由 build_flat_maps.mjs 导出作为对照。');
}

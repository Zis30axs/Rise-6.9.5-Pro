import type { Region } from './maps';

/** Presentation-only snapshot owned by the shell, not by WorldState or the map renderer. */
export interface MapBrowseSnapshot {
  scope: string;
  context: string;
  region: Region;
  center: { x: number; y: number };
  zoom: number;
  selected: string;
  group: string;
  cat: string;
  routeFrom: string;
  theme: 'dark' | 'day';
  themeChosen: boolean;
  atlasRail: boolean;
  atlasLabels: boolean;
  atlasPins: boolean;
  tokyoRail: boolean;
  tokyoNames: boolean;
  showBuildings: boolean;
  showRoads: boolean;
  showRail: boolean;
  showFoot: boolean;
}
export interface MapBrowseMemory { current?: MapBrowseSnapshot }

import { estatePin } from '../../runtime/tsurumaki-estate';

const bends = new Map<string, number[][]>();
function road(start: string, end: string, via: number[][]) {
 start = 'tsurumaki-' + start;
 end = 'tsurumaki-' + end;
 bends.set(start+'|'+end,via);
 bends.set(end+'|'+start,via.slice().reverse());
}
road('estate','fountain',[[610,1085],[610,997],[610,943]]);
road('mill','field',[[187,352],[216,368]]);
road('mill','stable',[[213,324],[255,328]]);
const fountain='fountain';
const east=[[683,863],[722,848],[755,869],[802,866],[845,874],[903,848]];
const west=[[538,866],[486,843],[457,862],[421,856],[368,849]];
const toLake=[[932,827],[951,865],[952,888]];
const toBend=[[930,804],[891,721],[896,675],[866,631],[799,600],[777,570]];
const toWheel=[[810,530],[878,489],[896,451],[860,416],[813,381],[821,335],[858,312],[917,301]];
road(fountain,'salon',[[541,856],[507,829],[544,801],[604,800]]);
road(fountain,'rotunda',[...west,[320,856],[310,755],[260,730]]);
road(fountain,'pier',[...east,...toLake]);
road(fountain,'dome',[...east,...toBend,[740,531],[649,513],[548,498],[470,506],[424,486],[445,409],[476,337],[513,273]]);
road('rotunda','mill',[[272,707],[326,705],[349,671],[351,635],[313,605],[304,566],[351,509],[365,470],[243,463],[211,436],[207,349]]);
road('mill','dome',[[206,321],[254,338],[329,344],[383,345],[418,373],[433,351],[472,295],[501,243]]);
road('dome','wheel',[[642,255],[719,287],[749,351],[794,385],[815,340],[858,312],[917,301]]);
road('pier','wheel',[...toLake.slice().reverse(),...toBend,...toWheel]);
road('wheel','circus',[[968,313],[989,360],[1004,401],[1053,403]]);
road('wheel','coaster',[[1045,292],[1111,270]]);
road('wheel','carousel',[[988,317],[978,379],[958,398]]);
road('dome','falls',[[624,242],[690,282],[724,315],[682,336],[638,398]]);
road('dome','airship',[[644,195],[704,196]]);
road('pier','beacon',[...toLake.slice().reverse(),...toBend.slice(0,4),[894,609],[948,582],[1048,544],[1105,588],[1097,647]]);
road('pier','swan',[[944,951],[978,976],[1033,993]]);
road('rotunda','maze',[[180,800],[155,807],[116,841],[127,881],[168,894]]);
road(fountain,'glasshouse',[...west.slice(0,4),[389,840]]);
road(fountain,'music-hall',[...east.slice(0,4),[835,837]]);
road('pier','cottage',[...toLake.slice().reverse(),[904,740],[910,676]]);
road('pier','shell',[...toLake.slice().reverse(),[916,804]]);
road('mill','dairy',[[211,320],[247,278],[292,232]]);
road('mill','orchard',[[100,330],[42,289],[48,256]]);
road('dome','lodge',[[534,227],[499,255],[464,264]]);
road('dome','library',[[518,207],[475,187]]);
road('wheel','candy',[[1087,284],[1198,314]]);
road('rotunda','arch',[[298,731],[335,850],[361,968],[307,1025]]);
road('rotunda','tea',[[248,724],[310,683]]);
road('rotunda','bee',[[138,720],[100,727]]);

export function estateStreetLine(ids: string[]) {
  return ids.flatMap((id, i) => [
    ...(i ? bends.get(ids[i-1] + '|' + id) ?? [] : []),
    estatePin.get(id)!.point,
  ]);
}

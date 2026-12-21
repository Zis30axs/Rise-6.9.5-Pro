import type { InternationalLeg } from './california';
import { estate } from './tsurumaki-estate';

export const takeshiba = {
  id:'takeshiba-pier', name:'东京竹芝客船码头', subtitle:'伊豆群岛 · 高速船',
  description:'候船厅面朝东京湾。沿蓝色标线到栈桥，开往式根岛野伏港的高速船就在这里靠岸。',
};
export const nobushi = {
  id:'shikine-nobushi', name:'野伏港', subtitle:'式根岛 · 客船码头',
  description:'客船在岛北侧靠岸。白色接驳车停在候船室外，车头的小旗上绣着弦卷家的金色花纹。沿海岸走几分钟便到泊海水浴场。',
};
export const tomari = {
  id:'shikine-tomari', name:'泊海水浴场', subtitle:'式根岛 · 北岸',
  description:'石阶下是一弯白沙滩，两侧的岩岬几乎在入口处合拢。只有一线深蓝从外海伸进浅绿的水里。',
};
export const lookout = {
  id:'shikine-kambiki', name:'神引展望台', subtitle:'式根岛 · 西侧山道',
  description:'爬上林间石阶，海湾忽然展现在脚下。阳光透过水面，照亮一块块浅色的礁石。',
};
export const islandStops = [nobushi,tomari,lookout];
export const coastalStops = [takeshiba,...islandStops];
export const islandAddress = (id:string) => id.startsWith('tsurumaki-') || islandStops.some(p => p.id === id);
export const coastalTransfer = (id:string) => id === estate.id || coastalStops.some(p => p.id === id);

// Duration and fares are game values. The mansion provides the boat and its island shuttle.
export const islandLegs: readonly InternationalLeg[] = [
  {from:'bus-stop',to:takeshiba.id,minutes:35,fare:220,method:'竹芝码头接驳车',mode:'bus'},
  {from:takeshiba.id,to:nobushi.id,minutes:180,fare:0,method:'弦卷家高速船'},
  {from:nobushi.id,to:estate.id,minutes:9,fare:0,method:'庄园接驳车',mode:'bus'},
  {from:nobushi.id,to:tomari.id,minutes:5,fare:0,method:'沿海岸步行'},
  {from:tomari.id,to:lookout.id,minutes:24,fare:0,method:'沿山道步行'},
  {from:lookout.id,to:estate.id,minutes:18,fare:0,method:'沿西侧林道步行'},
];

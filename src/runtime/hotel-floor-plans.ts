import { HOTELS } from './hotels';
import type { HomeRoom } from './home-floor-plan';

// Only the current guest's suite is represented. The station inns open on the
// opposite side of the floor from the airport inns; neither has a public bath.
const details: Record<string, [string, string]> = {
  'hotel-lune': [
    '池袋西口的情侣酒店。月牙灯照着自助终端，选好房型与时段后，房卡从柜台下方滑出。',
    '纱帘后透着城市的灯光。床头有调光旋钮，沙发旁放着投影遥控器和客房餐单。',
  ],
  'hotel-heathrow': [
    '前台旁夹着一叠航站楼导览图，玻璃门外不时有接驳车驶过。',
    '厚窗帘边留了一线光。关上窗，飞机掠过的声音就只剩低低的嗡鸣。',
  ],
  'hotel-beijing': [
    '行李箱滚过门口的地砖。前台玻璃板下压着一张北京站周边的街巷图。',
    '窗台正对着背街的小院，靠窗的书桌旁留着一块刚好能摊开行李箱的空地。',
  ],
  'hotel-cdg': [
    '前台的铜铃旁摊着一张机场线的折页，背面用笔圈出了去巴黎市区的换乘站。',
    '床头灯下放着两张空白明信片，窗边的帘子垂到地板上。',
  ],
  'hotel-moscow': [
    '从车站一路跟来的风被两道门挡在外面，木柜台一角摆着一座黄铜小钟。',
    '房门收住了走廊里的脚步声。窗下有暖气片，床尾叠着一条格子毯。',
  ],
  'hotel-sfo': [
    '前台墙上挂着一幅旧金山湾的航拍照片，旁边的小架子上插满了折页地图。',
    '浅木色的床头柜上放着一盏小灯，窗外的车灯从帘缝里一闪而过。',
  ],
};

export const hotelPlans: HomeRoom['plan'][] = HOTELS.map(hotel => {
  const [lobby, guest] = details[hotel.id];
  const station = hotel.id === 'hotel-beijing' || hotel.id === 'hotel-moscow';
  const extent = [320, 156];
  const rect = (x: number, y: number, w: number, h: number) => [station ? extent[0] - x - w : x, y, w, h];
  const common = { owner: '', fallbackArt: '' };
  return {
    id: hotel.id, name: hotel.name, address: hotel.lobbyId, extent, stairs: [],
    floors: [{
      id: '1F', title: '大堂与客房',
      rooms: [
        { ...common, key: 'entry', id: hotel.lobbyId, name: '大堂前台', detail: lobby,
          private: false, finish: 'entry', art: 'shared/hall', rect: rect(0, 0, 108, 156) },
        { ...common, key: 'guest', id: hotel.roomId, name: '客房', detail: guest,
          private: true, finish: 'wood', art: station ? 'studio/main' : 'family/bed1', rect: rect(108, 0, 136, 156) },
        { ...common, key: 'bath', id: hotel.bathroomId, name: '浴室', detail: '推开客房内侧的门，干净的浴巾叠在架上，浴缸旁挂着花洒。',
          private: true, finish: 'wet', art: station ? 'shared/bath' : 'shared/wash-bath', rect: rect(244, station ? 0 : 24, 76, 132) },
      ],
      doors: [['entry', 'street'], ['entry', 'guest'], ['guest', 'bath']],
    }],
  };
});

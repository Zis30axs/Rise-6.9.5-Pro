import { speakerLabel } from './speaker-label';
import { isAnonSpeaker } from '../frontend/anon-art-policy';
import { isMutsumiSpeaker } from '../frontend/mutsumi-art-policy';
import { isRaanaSpeaker } from '../frontend/raana-art-policy';
import { isTakiSpeaker } from '../frontend/taki-art-policy';
import { isTomoriSpeaker } from '../frontend/tomori-art-policy';
import { isSakikoSpeaker } from '../frontend/sakiko-art-policy';
import { ourNotesPeople, type Live2dPerson } from './live2d-pack';

export const live2dNames: Record<Live2dPerson,string> = {...ourNotesPeople,soyo:'长崎素世',anon:'千早爱音',tomori:'高松灯',raana:'要乐奈',taki:'椎名立希',sakiko:'丰川祥子',mutsumi:'若叶睦',uika:'三角初华',umiri:'八幡海铃',nyamu:'祐天寺若麦','poppin-kasumi':'户山香澄','poppin-tae':'花园多惠','poppin-rimi':'牛込里美','poppin-saya':'山吹沙绫','poppin-arisa':'市谷有咲','sumimi-mana':'纯田真奈','bang-kokoro':'弦卷心','bang-mashiro':'仓田真白','bang-aya':'丸山彩','bang-himari':'上原绯玛丽','bang-nanami':'广町七深','bang-yukina':'凑友希那','bang-rokka':'朝日六花','toyama-asuka':'户山明日香','bang-arale':'仲町阿拉蕾','bang-nonoka':'宫永野乃花','bang-viola':'薇欧拉','toyokawa-mizuho':'丰川瑞穗','toyokawa-kiyoaki':'丰川清告','toyokawa-sadaharu':'丰川定治','mori-minami':'森美奈美','tsuzuki-shifune':'都筑诗船'};
const aliases: Partial<Record<Live2dPerson,readonly string[]>> = {
  'toyokawa-mizuho':['toyokawa-mizuho','丰川瑞穗','豊川瑞穂','mizuho'],
  'toyokawa-kiyoaki':['toyokawa-kiyoaki','丰川清告','豊川清告','kiyotsugu','kiyoaki'],
  'toyokawa-sadaharu':['toyokawa-sadaharu','丰川定治','豊川定治','sadaharu'],
  'mori-minami':['mori-minami','森美奈美','森\u307f\u306a\u307f','mori minami'],
  'tsuzuki-shifune':['tsuzuki-shifune','都筑诗船','都築詩船','tsuzuki shifune'],
  'bang-kokoro':['bang-kokoro','弦卷心','弦巻\u3053\u3053\u308d','弦卷 心','心','kokoro'],
  'bang-mashiro':['bang-mashiro','仓田真白','倉田真白','真白','mashiro'],
  'bang-aya':['bang-aya','丸山彩','丸山 彩','彩彩','aya'],
  'bang-himari':['bang-himari','上原绯玛丽','上原\u3072\u307e\u308a','上原緋瑪麗','绯玛丽','himari'],
  'bang-nanami':['bang-nanami','广町七深','広町七深','廣町七深','七深','nanami'],
  'bang-yukina':['bang-yukina','凑友希那','湊友希那','友希那','yukina'],
  'bang-rokka':['bang-rokka','朝日六花','六花','lock','rokka'],
  'toyama-asuka':['toyama-asuka','户山明日香','戸山明日香','明日香','asuka'],
  'bang-arale':['bang-arale','仲町阿拉蕾','仲町\u3042\u3089\u308c','阿拉蕾','arale'],
  'bang-nonoka':['bang-nonoka','宫永野乃花','宮永\u306e\u306e\u304b','野乃花','nonoka'],
  'bang-viola':['bang-viola','薇欧拉','薇歐拉','薇奥拉','\u30f4\u30a3\u30aa\u30e9','viola'],
  'poppin-kasumi':['poppin-kasumi','kasumi','户山香澄','戸山香澄','香澄','toyama kasumi'],
  'poppin-tae':['poppin-tae','tae','花园多惠','花園多惠','花園たえ','たえ','おたえ','多惠','hanazono tae'],
  'poppin-rimi':['poppin-rimi','rimi','牛込里美','牛込りみ','りみ','りみりん','里美','ushigome rimi'],
  'poppin-saya':['poppin-saya','saya','山吹沙绫','山吹沙綾','沙绫','沙綾','yamabuki saya','yamabuki saaya'],
  'poppin-arisa':['poppin-arisa','arisa','市谷有咲','市ヶ谷有咲','有咲','ichigaya arisa'],
  'sumimi-mana':['sumimi-mana','mana','sumita mana','mana sumita','sumita-mana','纯田真奈','純田真奈','纯田\u307e\u306a','純田\u307e\u306a','真奈','\u307e\u306a'],
  soyo:['soyo','长崎素世','長崎素世','長崎そよ','長崎 そよ','そよ','素世','protagonist-soyo'],
  sakiko:['protagonist-sakiko'], raana:['bang-rana','bang-raana','rana','raana'],
  uika:['uika','misumi uika','uika misumi','misumi-uika','bang-uika','三角初华','初华','doloris'],
  umiri:['umiri','yahata umiri','umiri yahata','yahata-umiri','bang-umiri','八幡海铃','海铃','timoris'],
  nyamu:['nyamu','yutenji nyamu','nyamu yutenji','yutenji-nyamu','bang-nyamu','祐天寺若麦','祐天寺にゃむ','祐天寺 にゃむ','にゃむ','にゃむち','若麦','喵梦','amoris'],
};
/** No substring matches; narration/empty names never identify a person. */
export function live2dIdentity(value: string): Live2dPerson | null {
  const text = speakerLabel(value).toLowerCase();
  if (!text || text === '旁白') return null;
  for (const [person, names] of Object.entries(aliases)) if (names.includes(text)) return person as Live2dPerson;
  const policies = {anon:isAnonSpeaker,mutsumi:isMutsumiSpeaker,raana:isRaanaSpeaker,taki:isTakiSpeaker,tomori:isTomoriSpeaker,sakiko:isSakikoSpeaker};
  for (const [person, matches] of Object.entries(policies)) if (matches(text)) return person as Live2dPerson;
  for (const [person, name] of Object.entries(ourNotesPeople)) {
    if (person === text || name.toLowerCase() === text) return person as Live2dPerson;
  }
  return null;
}

import networkArt from 'virtual:handset-network-art';
import { protagonistAvatars } from '../protagonist-photos';

// Only game-owned applications have a desktop icon. No extension UI assets.
const icons = import.meta.glob<string>('../../../assets/phone-visuals/*/icons/{appie,worldmessages,worlddelivery,worldshop,worldcalendar,worldstock,twiitch,peek,settings,forum,music,law,code,econ,design,lit,math,psych,bio}.svg',{eager:true,query:'?url',import:'default'});
export const icon = (owner:string,id:string) => icons[`../../../assets/phone-visuals/${owner}/icons/${id}.svg`];
const cards=import.meta.glob<string>('../../../assets/phone-visuals/*/cards/{gpt,claude,gemini}.svg',{eager:true,query:'?url',import:'default'});
export const cardFace=(owner:string,key:string)=>cards[`../../../assets/phone-visuals/${owner}/cards/${key}.svg`];
export const art = { ...networkArt, avatars: { ...networkArt.avatars, ...protagonistAvatars } };

// Public Xitter profiles have their own authored avatars. The ID-card photo is
// only a fallback when an account has no dedicated social image.
export const xitterAvatars: Record<string,string> = { ...protagonistAvatars, ...networkArt.avatars };

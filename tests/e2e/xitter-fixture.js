import {createApp,h,reactive,toRaw} from 'vue';
import Network from '../../src/frontend/phone/Network.vue';
import {createNewGameState,parseState,reduceState} from '../../src/runtime/model';
import {createWorldPhoneApi} from '../../src/frontend/world-phone';
const session='native-xitter-qa', key='unread-city-native-xitter-fixture-v2';
let saved;try{const raw=localStorage.getItem(key);if(raw)saved=parseState(JSON.parse(raw));}catch{}
const model=reactive({memoryScope:session,busy:false,state:saved??createNewGameState()});
function commit(a){const next=reduceState(toRaw(model.state),a);localStorage.setItem(key,JSON.stringify(next));model.state=next;return next;}
const api=createWorldPhoneApi({session,state:()=>toRaw(model.state),current:()=>true,busy:()=>false,commit});
const samples=[['路过的纸飞机','晚风很凉。 #放学后的天空#','park-dusk'],['窗台上的橘子','走到这条街时，灯都亮了。','street-night']];
let count=0;
const actions={phoneApi:api,async refreshNetwork(parent){const [author,text,photo]=samples[count++%samples.length];commit({type:'phone_app',requestId:crypto.randomUUID(),owner:model.state.protagonists.accounts.active,command:{type:'network_update',parent:parent??null,items:[{author,text:parent?'谢谢分享！':text,fact:null,...(parent?{}:{photo})}]}});}};
createApp({render:()=>h(Network,{key:model.state.protagonists.accounts.active,model,actions})}).mount('#app');
window.xitterQA={count:()=>count,switchOwner:target=>commit({type:'switch_protagonist',target})};

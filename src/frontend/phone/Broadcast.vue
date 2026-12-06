<script setup lang="ts">
import {computed,ref} from 'vue';
import Stage from './LiveStage.vue';
import kaguyaAvatar from '../../../assets/kaguya-live/live2d/avatar.webp?url';
import kaguyaPoster from '../../../assets/kaguya-live/live2d/on-air.webp?url';
const props=defineProps<{hour:number;binding:string}>();
const channels={
  kaguya:{name:'辉夜姬 · 月读空间',start:18,end:21,cover:'kaguya-channel-cover',avatar:'kaguya-avatar',on:'kaguya-stream-card',off:'kaguya-offline-card',livePost:'月读空间已接入！今晚一起写新曲吧。',nextPost:'今天在彩叶的房间写新曲，下次舞台见。'},
  coco:{name:'泽渡可可 · 夜间频道',start:20,end:23,cover:'coco-channel-cover',avatar:'coco-avatar',on:'stream-overlay',off:'offline-card',livePost:'今晚继续闲聊，镜头前营业，镜头后照旧。',nextPost:'今天的直播到这里。谢谢你们来陪我聊天。'},
} as const;
const id=ref<keyof typeof channels>('kaguya'),stage=ref(false),channel=computed(()=>channels[id.value]);
const images=import.meta.glob<string>('../../../assets/majo-cast/twiitch/*.svg',{eager:true,query:'?url',import:'default'});
const img=(key:string)=>images[`../../../assets/majo-cast/twiitch/${key}.svg`];
const onAir=(key:keyof typeof channels)=>props.hour>=channels[key].start&&props.hour<channels[key].end;
const live=computed(()=>onAir(id.value));
function change(key:keyof typeof channels){stage.value=false;id.value=key;}
</script>
<template><div class="hs-page tw">
  <nav class="tw-channels" aria-label="直播频道"><button v-for="(c,key) in channels" :key="key" :aria-pressed="key===id" @click="change(key)"><span class="tw-face" :data-live="onAir(key)||undefined"><img :src="key==='kaguya'?kaguyaAvatar:img(c.avatar)" alt=""></span>{{c.name}}</button></nav>
  <section class="tw-hero"><img class="channel" :src="img(channel.cover)" :alt="channel.name+'封面'">
    <div><h3>{{channel.name}}</h3><p><span class="tw-status" :data-live="live||undefined">{{live?'直播中':'离线'}}</span>每天 {{channel.start}}:00–{{channel.end}}:00</p></div></section>
  <Stage v-if="stage&&id==='kaguya'" :live="live" :binding="binding"/>
  <div v-else-if="id==='kaguya' && live" class="tw-poster"><img class="channel tw-player" :src="img(channel.on)" alt=""><img class="tw-performer" :src="kaguyaPoster" alt="辉夜姬正在月读空间直播"></div>
  <img v-else class="channel tw-player" :src="img(live?channel.on:channel.off)" alt="频道画面">
  <button v-if="id==='kaguya'" class="hs-primary" @click="stage=!stage">{{stage?'收起舞台':'打开月读舞台'}}</button>
  <article class="hs-card tw-post"><strong>最近的频道动态</strong><p>{{live?channel.livePost:channel.nextPost}}</p></article></div></template>

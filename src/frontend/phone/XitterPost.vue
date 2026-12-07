<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref,watch} from 'vue';
import {onlineImageQuery,onlineImageCandidates,selectOnlineImage} from './online-image-search';
import type {NetworkPost} from '../../runtime/network-posts';
import type {NetworkAccount} from '../../runtime/network-identities';
import {networkPhotoLabels} from '../../runtime/network-media';
import {networkPhotos} from './network-art';
import {postedAgo} from './network-discovery';
import {art} from './art';
import XitterIcon from './XitterIcon.vue';
const props=defineProps<{post:NetworkPost;author:NetworkAccount;me:string;now:number;replies:number;busy:boolean;isReply?:boolean;threadContinues?:boolean}>();
const emit=defineEmits<{profile:[id:string];thread:[id:string];like:[post:NetworkPost]}>();
const article=ref<HTMLElement|null>(null),visible=ref(false),onlinePhoto=ref<string>();
let observer:IntersectionObserver|undefined;
onMounted(()=>{
  if(typeof IntersectionObserver==='undefined'){visible.value=true;return;}
  observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){visible.value=true;observer?.disconnect();}
  },{rootMargin:'150px'});
  if(article.value)observer.observe(article.value);
});
onBeforeUnmount(()=>observer?.disconnect());
watch(()=>[visible.value,props.post.id,props.post.text,props.post.photo,props.post.parent,props.post.author,props.me,props.isReply] as const,([shown,id,text,photo,parent,author,me,reply],_,onCleanup)=>{
  onlinePhoto.value=undefined;
  if(!shown||photo||parent!==null||reply||author===me)return;
  const query=onlineImageQuery(text);if(!query)return;
  let stale=false;onCleanup(()=>{stale=true;});
  void onlineImageCandidates(query).then(urls=>{if(!stale)onlinePhoto.value=selectOnlineImage(urls,id);}).catch(()=>{});
},{immediate:true});
</script>
<template><article ref="article" class="xt-post" :class="{'xt-post-reply':isReply,'xt-post-continues':threadContinues}" :data-xt-post="post.id">
  <button class="xt-avatar-button" :aria-label="`查看${author.nickname}的主页`" @click="emit('profile',author.id)"><img class="xt-avatar" :src="art.avatars[author.avatarId]||art.avatars.default" alt=""></button>
  <div><header class="xt-person"><button class="xt-name" @click="emit('profile',author.id)">{{author.nickname}}</button><small>@{{author.username}}</small><time>{{postedAgo(post.at,now)}}</time></header>
    <p class="xt-text">{{post.text}}</p><img v-if="post.photo" class="xt-photo" :src="networkPhotos[post.photo]" :alt="networkPhotoLabels[post.photo]" decoding="async" loading="lazy">
    <img v-else-if="onlinePhoto" class="xt-photo" :src="onlinePhoto" alt="在线主题配图（非角色实拍）" referrerpolicy="no-referrer" decoding="async" loading="lazy" @error="onlinePhoto=undefined">
    <div class="xt-actions"><button v-if="!isReply" :aria-label="`查看评论，${replies}条`" @click="emit('thread',post.id)"><XitterIcon name="comment"/>{{replies}}</button>
      <button :disabled="busy" :aria-label="post.likes.includes(me)?'取消喜欢':'喜欢'" :aria-pressed="post.likes.includes(me)" @click="emit('like',post)"><XitterIcon name="heart"/>{{post.likes.length}}</button></div>
  </div></article></template>

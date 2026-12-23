<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref} from 'vue';
import {useOnlineImage} from './use-online-image';
import type {NetworkPost} from '../../runtime/network-posts';
import {isVerifiedIssuer,type NetworkAccount} from '../../runtime/network-identities';
import {networkPhotoLabels} from '../../runtime/network-media';
import {networkPhotos} from './network-art';
import {postedAgo,postTextParts} from './network-discovery';
import {handsetImage} from './handset-media';
import Avatar from './Avatar.vue';
import {xitterAvatars} from './art';
import XitterIcon from './XitterIcon.vue';
import XitterVerified from './XitterVerified.vue';
const props=defineProps<{post:NetworkPost;author:NetworkAccount;me:string;now:number;replies:number;busy:boolean;isReply?:boolean;detail?:boolean;threadContinues?:boolean}>();
const emit=defineEmits<{profile:[id:string];thread:[id:string];like:[post:NetworkPost];topic:[word:string];zoom:[src:string,caption:string,trigger:HTMLElement]}>();
const parts=computed(()=>postTextParts(props.post.text));
const photo=computed(()=>props.post.photo ? handsetImage(networkPhotos[props.post.photo]) : undefined);
const label=computed(()=>props.post.photo ? networkPhotoLabels[props.post.photo] : '在线主题配图（非角色实拍）');
const article=ref<HTMLElement|null>(null),visible=ref(false);
let observer:IntersectionObserver|undefined;
const {photo:onlinePhoto,failed:nextOnlinePhoto}=useOnlineImage(
  ()=>props.post.id,
  ()=>visible.value && !props.post.photo && props.post.parent===null && !props.isReply ? props.post.image_search : undefined,
);
onMounted(()=>{
  if(typeof IntersectionObserver==='undefined'){visible.value=true;return;}
  observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){visible.value=true;observer?.disconnect();}
  },{rootMargin:'150px'});
  if(article.value)observer.observe(article.value);
});
onBeforeUnmount(()=>observer?.disconnect());
function zoom(event:Event) {
  const url=photo.value??onlinePhoto.value;
  if (url) emit('zoom',url,label.value,event.currentTarget as HTMLElement);
}
</script>
<template>
  <article ref="article" class="xt-post" :class="{'xt-post-reply':isReply,'xt-reply':isReply,'xt-detail':detail,'xt-post-continues':threadContinues}" :data-xt-post="post.id">
    <button type="button" class="xt-avatar-button" :aria-label="'查看'+author.nickname+'的主页'" @click="emit('profile',author.id)">
      <Avatar class="xt-avatar" :src="xitterAvatars[author.avatarId]" :name="author.nickname"/>
    </button>
    <div class="xt-body">
      <header class="xt-person"><button class="xt-name" @click="emit('profile',author.id)">{{author.nickname}}</button>
        <XitterVerified v-if="isVerifiedIssuer(author.id)"/><small>@{{author.username}}</small><time>{{postedAgo(post.at,now)}}</time>
      </header>
      <p class="xt-text"><template v-for="(part,i) in parts" :key="i"><button v-if="part.topic" type="button" class="xt-tag" @click="emit('topic',part.topic)">{{part.text}}</button><template v-else>{{part.text}}</template></template></p>
      <button v-if="photo||onlinePhoto" class="xt-photo-btn" type="button" :aria-label="'放大查看：'+label" @click="zoom">
        <img v-if="photo" class="xt-photo" :src="photo" :alt="label" decoding="async" loading="lazy">
        <img v-else-if="onlinePhoto" :key="onlinePhoto" class="xt-photo" :src="onlinePhoto" :alt="label" referrerpolicy="no-referrer" decoding="async" loading="lazy" @error="nextOnlinePhoto">
      </button>
      <small v-else-if="post.photo" class="xt-missing"><XitterIcon name="image"/>{{label}}</small>
      <div class="xt-actions">
        <button v-if="!isReply" type="button" :aria-label="'查看评论，'+replies+'条'" @click="emit('thread',post.id)">
          <XitterIcon name="comment"/>{{replies}}
        </button>
        <button type="button" :disabled="busy" :aria-label="post.likes.includes(me)?'取消喜欢':'喜欢'" :aria-pressed="post.likes.includes(me)" @click="emit('like',post)">
          <XitterIcon name="heart"/>{{post.likes.length}}
        </button>
        <button v-if="!isReply&&!detail" type="button" class="xt-read" aria-label="查看动态" @click="emit('thread',post.id)">
          <XitterIcon name="forward"/>
        </button>
      </div>
    </div>
  </article>
</template>

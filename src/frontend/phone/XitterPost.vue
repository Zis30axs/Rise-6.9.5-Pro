<script setup lang="ts">
import type {NetworkPost} from '../../runtime/network-posts';
import type {NetworkAccount} from '../../runtime/network-identities';
import {networkPhotoLabels} from '../../runtime/network-media';
import {networkPhotos} from './network-art';
import {postedAgo} from './network-discovery';
import {art} from './art';
import XitterIcon from './XitterIcon.vue';
defineProps<{post:NetworkPost;author:NetworkAccount;me:string;now:number;replies:number;busy:boolean;isReply?:boolean;threadContinues?:boolean}>();
const emit=defineEmits<{profile:[id:string];thread:[id:string];like:[post:NetworkPost]}>();
</script>
<template><article class="xt-post" :class="{'xt-post-reply':isReply,'xt-post-continues':threadContinues}" :data-xt-post="post.id">
  <button class="xt-avatar-button" :aria-label="`查看${author.nickname}的主页`" @click="emit('profile',author.id)"><img class="xt-avatar" :src="art.avatars[author.avatarId]||art.avatars.default" alt=""></button>
  <div><header class="xt-person"><button class="xt-name" @click="emit('profile',author.id)">{{author.nickname}}</button><small>@{{author.username}}</small><time>{{postedAgo(post.at,now)}}</time></header>
    <p class="xt-text">{{post.text}}</p><img v-if="post.photo" class="xt-photo" :src="networkPhotos[post.photo]" :alt="networkPhotoLabels[post.photo]" decoding="async" loading="lazy">
    <div class="xt-actions"><button v-if="!isReply" :aria-label="`查看评论，${replies}条`" @click="emit('thread',post.id)"><XitterIcon name="comment"/>{{replies}}</button>
      <button :disabled="busy" :aria-label="post.likes.includes(me)?'取消喜欢':'喜欢'" :aria-pressed="post.likes.includes(me)" @click="emit('like',post)"><XitterIcon name="heart"/>{{post.likes.length}}</button></div>
  </div></article></template>

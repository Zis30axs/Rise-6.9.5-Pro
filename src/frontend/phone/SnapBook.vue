<script setup lang="ts">
import {computed, nextTick, ref} from 'vue';
import {gameCalendar} from '../../runtime/game-calendar';
import {PHOTO_LIMIT, SNAP_SCENES, type AlbumPhoto, type SnapScene} from '../../runtime/handset-store';
import railway from '../../../assets/app-store/ikebukuro-dusk.webp?inline';
import classroom from '../../../assets/backgrounds/classroom-day.webp?inline';
import park from '../../../assets/backgrounds/park-dusk.webp?inline';
import aquarium from '../../../assets/backgrounds/aquarium-day.webp?inline';
const props = defineProps<{photos: AlbumPhoto[]; busy:boolean; notice:string}>();
const emit = defineEmits<{save:[scene:SnapScene, note:string]}>();
const art = {railway:{src:railway, name:'池袋道口'}, classroom:{src:classroom, name:'教室窗边'}, park:{src:park, name:'傍晚的公园'}, aquarium:{src:aquarium, name:'水族馆'}};
const editing = ref(false), selected = ref<SnapScene>('railway'), note = ref(''), detail = ref<AlbumPhoto>();
const dayOf = (at:number) => gameCalendar(Math.floor(at/1440)+1).iso;
const timestamp = (at:number) => [Math.floor(at%1440/60),at%60].map(n=>String(n).padStart(2,'0')).join(':');
const groups = computed(() => {
  const days = new Map<string, AlbumPhoto[]>();
  for (const photo of props.photos) {
    const day = dayOf(photo.at);
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(photo);
  }
  return days;
});
async function save() {
  const count = props.photos.length;
  emit('save', selected.value, note.value.trim());
  // The handset updates the prop when the world transaction is committed.
  await nextTick();
  if (props.photos.length > count) { editing.value = false; note.value = ''; }
}
function back() {
  if (detail.value || editing.value) { detail.value = undefined; editing.value = false; return true; }
  return false;
}
defineExpose({back});
</script>
<template>
  <section class="as-album">
    <template v-if="detail">
      <div class="as-album-bar"><button @click="back">返回相册</button><small>{{dayOf(detail.at)}} · {{timestamp(detail.at)}}</small></div>
      <figure class="as-print"><img :src="art[detail.scene].src" :alt="art[detail.scene].name"><figcaption>{{detail.note || art[detail.scene].name}}</figcaption></figure>
    </template>
    <template v-else-if="editing">
      <div class="as-album-bar"><button @click="back">取消</button><h2>添加照片</h2><button class="as-get" :disabled="busy" @click="save">保存</button></div>
      <img class="as-selected" :src="art[selected].src" :alt="art[selected].name">
      <div class="as-scenes"><button v-for="id in SNAP_SCENES" :key="id" :aria-label="art[id].name" :aria-pressed="id===selected" @click="selected=id"><img :src="art[id].src" alt=""></button></div>
      <label>备注<input v-model="note" maxlength="120" placeholder="想记住什么？"></label>
      <p v-if="notice" role="status">{{notice}}</p>
    </template>
    <template v-else>
      <div class="as-album-bar"><h2>我的相册</h2><button class="as-get" :disabled="busy || photos.length>=PHOTO_LIMIT" @click="editing=true">{{photos.length>=PHOTO_LIMIT?'相册已满':'添加照片'}}</button></div>
      <p v-if="!photos.length" class="as-empty">相册还是空的。挑张照片，留一句话吧。</p>
      <section v-for="[day,rows] in groups" :key="day"><h3>{{day}}</h3><div class="as-gallery">
        <button v-for="(photo,i) in rows" :key="i" :aria-label="art[photo.scene].name+' '+timestamp(photo.at)" @click="detail=photo">
          <img :src="art[photo.scene].src" alt=""><time>{{timestamp(photo.at)}}</time>
        </button>
      </div></section>
    </template>
  </section>
</template>

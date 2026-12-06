<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import illustration from '../../assets/story-cg/soyo-bass-practice.webp?inline';

const lines = [
  '嗯……刚才换弦的声音有点大。那两小节，再来一次吧。',
  '要是立希在，刚才抢的那半拍，她肯定听见了。',
  '每次弹到这里，脑子里都会自己冒出灯的声音呢。',
  '刚才明明还记得要翻谱的……算了，这一页我好像也能背下来。',
  '还是把音量调小一点吧。这么低的音，隔着墙也听得见呢。',
  '原来是这个音一直在响啊。左手稍微放松一点……嗯，这样就好了。',
  '爱音要是问我练了几遍……就说，稍微弹了一会儿吧。',
  '以前在谱子上画了这么大一个圈。现在弹过去，都忘了这里本来有多难。',
];
const dialog = ref<HTMLDialogElement>();
const line = ref('');
let resolvePractice: ((confirmed: boolean) => void) | undefined;

function play(): Promise<boolean> {
  if (!dialog.value || resolvePractice) return Promise.resolve(false);
  const choices = lines.filter(quote => quote !== line.value);
  line.value = choices[Math.floor(Math.random() * choices.length)];
  dialog.value.showModal();
  return new Promise(resolve => { resolvePractice = resolve; });
}

function finish(confirmed: boolean): boolean {
  if (!resolvePractice) return false;
  const resolve = resolvePractice;
  resolvePractice = undefined;
  dialog.value?.close();
  resolve(confirmed);
  return true;
}

function cancel() { return finish(false); }
onBeforeUnmount(cancel);
defineExpose({ play, cancel });
</script>

<template>
  <dialog ref="dialog" class="soyo-bass-practice" aria-label="素世的贝斯练习" @cancel.prevent="cancel">
    <template v-if="line">
      <img class="soyo-bass-art" :src="illustration" alt="素世坐在公寓的音乐角，手指搭在贝斯弦上。" />
      <div class="soyo-bass-dialogue">
        <strong>长崎素世</strong>
        <p>“{{ line }}”</p>
      </div>
    </template>
    <footer>
      <button type="button" class="soyo-bass-back" @click="cancel">返回</button>
      <button type="button" class="soyo-bass-next" autofocus @click="finish(true)">继续 <span aria-hidden="true">›</span></button>
    </footer>
  </dialog>
</template>

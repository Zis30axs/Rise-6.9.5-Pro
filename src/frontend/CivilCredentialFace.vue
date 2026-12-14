<script setup lang="ts">
import { ref, watch } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import type { CivilCredential } from './civil-credential';
import type { MapAvatarIdentity } from './map-character-avatar';
import { civilArt } from './civil-credential-art';

const props = defineProps<{
  data: CivilCredential;
  avatar: MapAvatarIdentity;
  poseUrl?: string;
  reverse?: boolean;
}>();
const art = civilArt();
const poseFailed = ref(false);
watch(() => props.poseUrl, () => { poseFailed.value = false; });
</script>

<template>
  <div class="cv-paper" :class="{ 'cv-reverse': reverse }" :data-civil-face="reverse ? 'back' : 'front'">
    <img class="cv-print" :src="reverse ? art.back : art.front" alt="" draggable="false">
    <div class="cv-banner">
      <img :src="art.emblem" alt="" draggable="false">
      <div class="cv-title"><strong>{{ reverse ? '个人番号' : '个人番号卡' }}</strong>
        <small>{{ reverse ? 'INDIVIDUAL NUMBER' : 'INDIVIDUAL NUMBER CARD' }}</small>
      </div>
      <div class="cv-province"><strong>{{ data.jurisdiction }}</strong><small>未读之城</small></div>
    </div>

    <template v-if="!reverse">
      <div class="cv-photo cred-photo" :aria-label="data.name + '证件照'" role="img">
        <svg v-if="poseUrl && !poseFailed" viewBox="0 0 256 256" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
          <image :href="poseUrl" x="-200.53" y="-6.68" width="668.44" height="1170.07" @error="poseFailed = true"/>
        </svg>
        <MapCharacterAvatar v-else class="idcard-avatar" v-bind="avatar" />
      </div>
      <span class="cv-code">{{ data.securityCode }}</span>
      <div class="cv-foil" aria-hidden="true"><img :src="art.hologram" alt="" draggable="false"></div>
      <dl class="cv-person">
        <div class="cv-row cv-identity">
          <dt>姓名</dt>
          <dd class="cv-name" :class="{ 'cv-long': data.nativeName.length > 7 }">
            <strong>{{ data.nativeName }}</strong>
            <small v-if="data.romanized">{{ data.romanized }}</small>
          </dd>
          <dt>性别</dt><dd class="cv-gender">{{ data.gender }}</dd>
        </div>
        <div class="cv-row cv-birth">
          <dt>出生</dt><dd class="jp-birth-text">{{ data.birthLabel }}</dd>
        </div>
        <div class="cv-row cv-address"><dt>住所</dt><dd>{{ data.address }}</dd></div>
      </dl>
      <div class="cv-dates">
        <div><span>有效期至</span><b>{{ data.expiry }}</b></div>
        <div><span>电子证明书有效期</span><b>{{ data.certificate }}</b></div>
      </div>
      <div class="cv-bottom">
        <div class="cv-sign"><small>本人签名</small><strong>{{ data.signature }}</strong></div>
        <div class="cv-issuer"><small>{{ data.issue }} 交付</small><strong>{{ data.authority }}</strong></div>
        <div class="cv-seal" role="img" :aria-label="data.seal">
          <span>{{ data.seal.slice(0, 3) }}</span><span>{{ data.seal.slice(3) }}</span>
        </div>
      </div>
    </template>

    <template v-else>
      <img class="cv-scenic" :src="art.river" alt="" draggable="false">
      <img class="cv-chip" :src="art.chip" alt="IC 芯片" draggable="false">
      <div class="cv-digits" aria-label="12位个人番号">
        <span v-for="(item, index) in data.blocks" :key="index">{{ item }}</span>
      </div>
      <div class="cv-owner"><strong>{{ data.nativeName }}</strong><span>{{ data.birthLabel.split('（')[0] }}</span></div>
      <div class="cv-memo"><b>追记栏</b><span>无追记事项</span></div>
      <div class="cv-ghost" aria-hidden="true">
        <MapCharacterAvatar class="idcard-avatar" v-bind="avatar" />
      </div>
    </template>
    <div class="cv-glint" aria-hidden="true"></div>
  </div>
</template>

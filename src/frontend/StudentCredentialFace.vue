<script setup lang="ts">
import { computed } from 'vue';
import MapCharacterAvatar from './MapCharacterAvatar.vue';
import { barcodeBars, type StudentCredential } from './credentials';
import type { MapAvatarIdentity } from './map-character-avatar';
import { studentBadgeArt } from './student-credential-art';
import { studentSignaturePaths, studentSignatureText, STUDENT_SIGNATURE_VIEWBOX } from './student-signature';

const props = defineProps<{
  credential: StudentCredential;
  avatar: MapAvatarIdentity;
  reverse?: boolean;
}>();

const enrolled = computed(() => props.credential.status === 'enrolled');
const signature = computed(() => {
  const id = props.avatar.protagonistId;
  if (!props.reverse || props.credential.status === 'none' || !id) return undefined;
  return studentSignatureText(id, props.credential.holderName);
});
const strokes = computed(() => signature.value && props.avatar.protagonistId !== 'custom'
  ? studentSignaturePaths(signature.value) : []);
const bars = computed(() => {
  let x = 0;
  const number = props.credential.studentNo;
  if (!number) return [];
  return barcodeBars(number, 69).flatMap((w, i) => {
    const bar = { x, w };
    x += w + 1;
    return i % 2 === 0 ? [bar] : [];
  });
});
const barsWidth = computed(() => {
  const last = bars.value.at(-1);
  return last ? last.x + last.w : 1;
});

const accessIllustrations: Record<string, string> = {
  校园南门: 'M-20 15H20M-17 15V-3H17V15M-20-3 0-18 20-3M-7 15V3H7V15',
  教学楼: 'M-20 15H20M-17 15V-3H17V15M-20-3 0-18 20-3M-7 15V3H7V15M0-13v6h4',
  普通教室: 'M-18-12H18V8H-18ZM-10 8V15M10 8V15M-14 15H14M-11-5H5M-11 1H0',
  图书馆: 'M0 13Q-8 8-17 10V-10Q-7-12 0-5 7-12 17-10V10Q8 8 0 13ZM0-5V13',
  图书室: 'M0 13Q-8 8-17 10V-10Q-7-12 0-5 7-12 17-10V10Q8 8 0 13ZM0-5V13',
  音乐教室: 'M-6 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm18-3a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM-6 10V-11L12-15V7',
  园艺庭院: 'M0 15V-2M0 5C-9 5-13-2-13-8c6 0 13 4 13 10Zm0-4C9 1 13-6 13-12c-6 0-13 4-13 10ZM-10 15H10',
  社团栋: 'M-18 15H18M-14 15V-5H14V15M-17-5 0-17 17-5M-5 15V4H5V15',
  天文部室: 'M-14 14-4 2M6-2l-14 8-4-6 14-8ZM8-14l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z',
  体育馆: 'M-18 15H18M-15 15V-4L0-15 15-4V15M-15 1H15M0-15V15',
  运动场: 'M-12-14H12a9 9 0 0 1 0 28H-12a9 9 0 0 1 0-28Zm0 6H12a4 4 0 0 1 0 16H-12a4 4 0 0 1 0-16Z',
};
</script>

<template>
  <article class="sc-paper" :class="{ 'sc-paper-reverse': reverse, 'sc-paper-signed': !!signature }"
           :data-student-card="reverse ? undefined : ''" :data-student-card-back="reverse ? '' : undefined">
    <img class="sc-paper-art" :src="reverse ? studentBadgeArt.back : studentBadgeArt.front" alt="" draggable="false">
    <div class="sc-paper-heading">
      <strong>{{ reverse ? '校园通行' : credential.schoolName }}</strong>
      <small>{{ reverse ? 'CAMPUS ACCESS' : credential.schoolEnglish }}</small>
    </div>
    <div class="sc-paper-kind">
      <strong>{{ reverse ? '须知' : '学生证' }}</strong>
      <small>{{ reverse ? 'NOTES' : 'STUDENT ID' }}</small>
    </div>

    <template v-if="!reverse">
      <div class="sc-photo cred-photo" role="img" :aria-label="credential.holderName + '证件照'">
        <MapCharacterAvatar class="idcard-avatar" v-bind="avatar" />
      </div>
      <img v-if="enrolled" class="sc-foil" :src="studentBadgeArt.foil" alt="" draggable="false">

      <dl class="sc-identity-fields">
        <div class="sc-field-name" :class="{ 'sc-name-long': credential.holderName.length > 5 }">
          <dt>姓名</dt><dd>{{ credential.holderName }}</dd>
        </div>
        <div v-if="credential.studentNo || !enrolled" class="sc-field-number">
          <dt>学号</dt><dd :class="{ 'sc-mono': credential.studentNo, 'sc-long-number': (credential.studentNo?.length ?? 0) > 12 }">{{ credential.studentNo ?? '报到后发放' }}</dd>
        </div>
        <div v-if="credential.grade" class="sc-field-grade">
          <dt>年级</dt><dd>{{ credential.grade }}<small v-if="credential.cohort">{{ credential.cohort }}</small></dd>
        </div>
        <div v-if="credential.faculty" class="sc-field-faculty">
          <dt>{{ credential.departmentLabel }}</dt>
          <dd>{{ credential.faculty }}<small v-if="credential.major && credential.faculty !== credential.major">{{ credential.major }}</small></dd>
        </div>
      </dl>
      <div class="sc-paper-foot">
        <span v-if="enrolled && credential.validUntil">有效期至 <b class="sc-mono">{{ credential.validUntil }}</b></span>
        <span v-else-if="!enrolled">报到后启用</span>
        <svg v-if="bars.length" class="cred-barcode sc-barcode" :viewBox="'0 0 ' + barsWidth + ' 26'" preserveAspectRatio="none" aria-hidden="true">
          <rect v-for="{ x, w } in bars" :key="x" :x="x" y="0" :width="w" height="26" />
        </svg>
      </div>
      <div class="sc-cert-seal" :class="{ 'sc-cert-pending': !enrolled }">
        <small>{{ credential.sealLabel }}</small><strong>{{ credential.statusLabel }}</strong>
      </div>
    </template>

    <template v-else>
      <p class="sc-back-note">{{ credential.statusNote }}</p>
      <ul v-if="enrolled" class="sc-access-list cred-chip-list" aria-label="可通行地点">
        <li v-for="place in credential.access" :key="place" class="sc-access-medallion">
          <svg viewBox="-24 -23 48 44" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="accessIllustrations[place] ?? 'M0-18 5-5 18 0 5 5 0 18-5 5-18 0-5-5Z'" />
          </svg>
          <b>{{ place }}</b>
        </li>
      </ul>
      <div v-else class="sc-waiting-mark"><img :src="studentBadgeArt.crest" alt="" draggable="false"></div>
      <div v-if="signature" class="sc-signature">
        <span>本人签名</span>
        <b :lang="avatar.protagonistId === 'custom' ? undefined : 'ja'" class="sc-signature-ink">
          <svg v-if="strokes.length" :viewBox="STUDENT_SIGNATURE_VIEWBOX" aria-hidden="true" fill="none"
               stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <path v-for="(stroke, i) in strokes" :key="i" :d="stroke.d" :stroke-width="stroke.width" :transform="stroke.transform" />
          </svg>
          <span :class="{ 'sc-signature-readout': strokes.length }">{{ signature }}</span>
        </b>
      </div>
      <div class="sc-back-footer">
        <span>{{ credential.officeLabel }}</span>
        <span v-if="enrolled && credential.issueDate" class="sc-mono">发证 {{ credential.issueDate }}</span>
      </div>
    </template>
  </article>
</template>

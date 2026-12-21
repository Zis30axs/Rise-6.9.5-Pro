<script setup lang="ts">
import { computed } from 'vue';
import { accountById, campaignIssuers, type CampaignId } from '../../runtime/network-identities';
import type { XitterOffer } from './xitter-promotions';
import XitterVerified from './XitterVerified.vue';
import XitterIcon from './XitterIcon.vue';
const props = defineProps<{offer: XitterOffer; busy: boolean}>();
const emit = defineEmits<{issuer: [id: string]; claim: [id: CampaignId]; use: [offer: XitterOffer]}>();
const issuer = computed(() => accountById(campaignIssuers[props.offer.id])!);
const yen = (cents: number) => '¥' + (cents / 100).toLocaleString('zh-CN');
</script>

<template>
  <article class="xt-promo" :data-xt-promo="offer.id" :data-coupon-status="offer.status">
    <header>
      <button class="xt-promo-issuer" type="button" :aria-label="'查看'+issuer.nickname+'的主页'" @click="emit('issuer',issuer.id)">
        <i class="xt-promo-icon" aria-hidden="true">{{offer.id==='market'?'星':'饭'}}</i>
        <span><strong>{{issuer.nickname}} <XitterVerified/></strong><small>@{{issuer.username}}</small></span>
      </button>
      <span class="xt-promo-marker">赞助推广</span>
    </header>
    <div class="xt-promo-ticket">
      <div><h2>{{offer.title}}</h2><strong>满 {{yen(offer.minimumCents)}} 减 {{yen(offer.discountCents)}}</strong></div>
      <svg viewBox="0 0 80 72" aria-hidden="true">
        <circle cx="36" cy="36" r="30" fill="none" stroke="currentColor" opacity=".25" stroke-dasharray="2 4"/>
        <circle cx="36" cy="36" r="23" fill="none" stroke="currentColor" opacity=".2"/>
        <g v-if="offer.id==='market'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M26 31h20l3 17H23l3-17Zm5 1v-4a5 5 0 0 1 10 0v4M57 15v10m-5-5h10M17 19v6m-3-3h6"/>
          <path d="m37 37 .8 2 2.2.3-1.7 1.4.5 2.3-1.8-1.1-2 1.1.5-2.3-1.7-1.4 2.2-.3Z"/>
        </g>
        <g v-else fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="23" y="31" width="26" height="15" rx="4"/><path d="M24 36h24M33 31v14M25 22l23 4m-22-8 24 6"/>
          <path d="M57 15v10m-5-5h10M17 47v6m-3-3h6"/>
        </g>
      </svg>
    </div>
    <p v-if="offer.summary" class="xt-promo-summary">{{offer.summary}}</p>
    <footer>
      <small role="status">{{offer.status==='claimed'?'已放进券包':'每周限领 1 次'}}</small>
      <button v-if="offer.status==='available'" class="xt-promo-cta" type="button" :disabled="busy" :aria-label="'领取'+offer.title" @click="emit('claim',offer.id)">领券</button>
      <button v-else-if="offer.status==='claimed'" class="xt-promo-cta" type="button" :disabled="busy" @click="emit('use',offer)">{{offer.kind==='shop'?'去购物':'去点外卖'}}<XitterIcon name="forward"/></button>
      <small v-else role="status">本周已使用</small>
    </footer>
  </article>
</template>

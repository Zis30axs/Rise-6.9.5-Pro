<script setup lang="ts">
import { computed, ref } from 'vue';
import type { StoreItem } from '../../runtime/convenience-store';
import type { ShopProductGameplay } from '../../runtime/shop-product-effects';
import type { FictionalCardId } from '../../runtime/dual-protagonists';
import Glyph from './Glyph.vue';

type Product = Pick<StoreItem, 'id' | 'name' | 'category' | 'price' | 'description' | 'purchaseUnit' | 'packSize' | 'useUnit'> & {
  brand?: string;
  gameplay: ShopProductGameplay;
};
const props = defineProps<{
  product: Product;
  aisle: string;
  home: string;
  arrival: string;
  card: FictionalCardId;
  cards: Record<FictionalCardId, string>;
  balances: Record<FictionalCardId, number>;
  photo?: string;
  icon?: string;
  symbol?: string;
  checkoutTotal?:number;
  working: boolean;
}>();
const emit = defineEmits<{ 'update:card': [card: FictionalCardId]; order: [] }>();
const selectedCard = computed({ get: () => props.card, set: value => emit('update:card', value) });
const scrollArea = ref<HTMLElement>();
const effectsHeading = ref<HTMLElement>();
function showEffects() {
  const scroller = scrollArea.value, heading = effectsHeading.value;
  if (!scroller || !heading) return;
  scroller.scrollTop += heading.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12;
  heading.focus({preventScroll: true});
}
const yen = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const price = computed(() => '¥' + yen.format(props.product.price));
</script>

<template>
  <article class="shop-detail" :aria-label="product.name">
    <div ref="scrollArea" class="shop-detail-scroll">
      <figure class="shop-detail-hero" :data-category="product.category">
        <img v-if="photo" class="shop-detail-photo" :src="photo" :alt="product.name" />
        <img v-else-if="icon" class="shop-detail-icon" :src="icon" alt="" />
        <span v-else-if="symbol" class="shop-detail-symbol" aria-hidden="true">{{ symbol }}</span>
        <Glyph v-else :name="product.category" />
      </figure>

      <section class="shop-detail-copy">
        <p class="shop-detail-aisle"><template v-if="product.brand">{{ product.brand }} <span aria-hidden="true">/</span> </template>{{ aisle }}</p>
        <div class="shop-detail-title">
          <h2>{{ product.name }}</h2>
          <strong>{{ price }}</strong>
        </div>
        <p v-if="product.description" class="shop-detail-description">{{ product.description }}</p>
        <small v-if="product.packSize > 1" class="shop-detail-pack">每{{ product.purchaseUnit }} {{ product.packSize }} {{ product.useUnit }}</small>
        <button type="button" class="shop-effect-link" @click="showEffects">查看使用效果 <span aria-hidden="true">↓</span></button>
      </section>

      <div class="shop-detail-terms">
        <div class="shop-detail-row">
          <Glyph name="pin" /><span>收货地址</span><strong>{{ home }}</strong>
        </div>
        <div class="shop-detail-row">
          <Glyph name="truck" /><span>预计送达</span>
          <div class="shop-detail-value"><strong>{{ arrival }}</strong><small>免配送费</small></div>
        </div>
        <label class="shop-detail-row shop-detail-payment">
          <Glyph name="card" /><span>付款卡</span>
          <span class="shop-detail-card-choice"><strong>{{ cards[card] }}</strong><Glyph name="next" /></span>
          <select v-model="selectedCard" aria-label="付款卡" :disabled="working">
            <option v-for="(name, id) in cards" :key="id" :value="id">{{ name }} · 余额 ¥{{ yen.format(balances[id] / 100) }}</option>
          </select>
        </label>
      </div>

      <slot name="options"/>
      <section class="shop-detail-gameplay" aria-label="使用效果">
        <h3 ref="effectsHeading" tabindex="-1">使用效果</h3>
        <p>{{ product.gameplay.usage }}</p>
        <dl v-if="product.gameplay.facts.length">
          <div v-for="fact in product.gameplay.facts" :key="fact.label">
            <dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd>
          </div>
        </dl>
        <small v-if="product.gameplay.note" class="shop-detail-effect-note">{{ product.gameplay.note }}</small>
      </section>
    </div>
    <footer class="shop-detail-checkout">
      <div class="shop-detail-total"><span>合计</span><strong>{{ checkoutTotal===undefined?price:'¥'+yen.format(checkoutTotal) }}</strong></div>
      <button type="button" :disabled="working" @click="emit('order')">立即下单</button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue';
import AkihabaraStore from './AkihabaraStore.vue';
import OtomeStore from './OtomeStore.vue';
import HarajukuPopUpStore from './HarajukuPopUpStore.vue';
import JinbochoStore from './JinbochoStore.vue';
import OchanomizuMusicStore from './OchanomizuMusicStore.vue';
import EdogawaStore from './EdogawaStore.vue';
import InventoryPanel from './InventoryPanel.vue';
import StoreProductImage from './StoreProductImage.vue';
import { bookRewardText, getBook } from '../runtime/book-reading';
import { formatGameNumber } from './format-game-number';
import { runInteraction } from './interaction-action';
import { getPurchaseQuote, getShopFront, getStoreAvailability, shopFronts, type StoreItem } from '../runtime/convenience-store';
import type { ShellActions, ShellModel } from './types';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ encounter: [personId: string]; instruments: [] }>();
// Each room owns its presentation. Only the storefront selected by the world can route here.
const specialtyStores = new Map<string, Component>([
  ['akihabara-games', AkihabaraStore],
  ['otome-road', OtomeStore],
  ['harajuku-pop-up', HarajukuPopUpStore],
  ['jinbocho-books', JinbochoStore],
  ['ochanomizu-music', OchanomizuMusicStore],
  ['edogawa-music', EdogawaStore],
]);
const allCategories: { id: StoreItem['category']; label: string; description: string }[] = [
  { id: 'meal', label: '饭食', description: '带上一份热量，继续今天的行程。' },
  { id: 'snack', label: '零食', description: '课间与路上的小小补给。' },
  { id: 'drink', label: '饮品', description: '在货架前挑一瓶喜欢的饮品。' },
  { id: 'cigarette', label: '香烟', description: '按盒购买，按支使用；效果包含健康损失。' },
  { id: 'medicine', label: '医药', description: '常备非处方药与急救调理品。' },
  { id: 'ingredient', label: '食材', description: '买回去，在有厨房的住处自己做。' },
  { id: 'collectible', label: '周边', description: '买下放进背包，可以留着，也可以送人。' },
  { id: 'book', label: '书籍', description: '挑一本到背包里，随身带着慢慢读。' },
  { id: 'tool', label: '乐器', description: '买下放进背包，可以反复拿出来用。' },
];
const tiers: Record<StoreItem['tier'], string> = { basic: '基础款', standard: '标准款', premium: '精选款' };
const shop = computed(() => getShopFront(props.model.state) ?? shopFronts[0]);
const categories = computed(() => allCategories.filter(category => shop.value.categories.includes(category.id)));
const selectedCategory = ref<StoreItem['category']>(shop.value.categories[0]);
watch(shop, value => { if (!value.categories.includes(selectedCategory.value)) selectedCategory.value = value.categories[0]; });
const expandedItemId = ref<string | null>(null);
watch(selectedCategory, () => { expandedItemId.value = null; });
function toggleDetails(itemId: string) {
  expandedItemId.value = expandedItemId.value === itemId ? null : itemId;
}
const quantity = ref(1);
const receipt = ref('');
const availability = computed(() => getStoreAvailability(props.model.state));
const specialty = computed(() => availability.value.shop && specialtyStores.get(availability.value.shop.locationId));
const currentStats = computed(() => [
  { id: 'energy', label: '精力', value: props.model.state.player.energy, unit: '/ 100' },
  { id: 'morale', label: '精神', value: props.model.state.player.morale, unit: '/ 100' },
  { id: 'health', label: '健康', value: props.model.state.player.health, unit: '/ 100' },
  { id: 'stress', label: '压力', value: props.model.state.player.stress, unit: '/ 100' },
  { id: 'satiety', label: '饱腹', value: props.model.state.player.satiety, unit: '/ 100' },
  { id: 'foodEnergy', label: '食物能量储备', value: props.model.state.player.foodEnergy, unit: 'kcal' },
]);
const currentCategory = computed(() => categories.value.find(category => category.id === selectedCategory.value) ?? categories.value[0]);
const products = computed(() => shop.value.items.filter(item => item.category === selectedCategory.value)
  .map(item => ({ item, book: getBook(item.id), quote: getPurchaseQuote(props.model.state, item.id, quantity.value) })));
const effectLabels: Record<keyof StoreItem['effects'], string> = {
  energy: '精力', morale: '精神', satiety: '饱腹', stress: '压力', health: '健康',
};
function effects(item: StoreItem) {
  return (Object.keys(effectLabels) as (keyof StoreItem['effects'])[])
    .filter(key => (item.effects[key] ?? 0) !== 0)
    .map(key => ({ key, label: effectLabels[key], value: item.effects[key] ?? 0, harmful: key === 'stress' ? (item.effects[key] ?? 0) > 0 : (item.effects[key] ?? 0) < 0 }));
}
async function buy(itemId: string) {
  const quote = getPurchaseQuote(props.model.state, itemId, quantity.value);
  if (props.model.busy || quote.blockedReason || !quote.item) return;
  receipt.value = '';
  if (!await runInteraction(props.model, props.actions, { type: 'buy_item', itemId, quantity: quantity.value })) return;
  receipt.value = `${quote.item.name} × ${quote.quantity} ${quote.item.purchaseUnit}，共 ¥${quote.totalPrice.toFixed(2)}，已放入背包。`;
}
</script>

<template>
  <section v-if="specialty" class="specialty-store" data-convenience-store :data-shop="shop.locationId" :aria-label="`${shop.label}货架`">
    <component :is="specialty" :key="[model.memoryScope, model.state.protagonists?.accounts.active].join(':')" :model="model" :actions="actions" :shop="shop"
      @encounter="emit('encounter', $event)" @instruments="emit('instruments')" />
  </section>
  <section v-else class="convenience-store" data-convenience-store :data-shop="shop.locationId" :aria-label="`${shop.label}货架`">
    <header class="store-heading"><div><small>{{ shop.tagline }}</small><h2>{{ shop.label }}</h2></div><div class="store-wallet"><span>可用余额</span><strong data-store-balance>¥{{ model.state.player.balance.toFixed(2) }}</strong></div></header>
    <p v-if="!availability.available" class="store-unavailable" role="status">{{ availability.blockedReason }}</p>
    <p v-if="receipt" class="store-receipt" role="status" data-purchase-receipt>{{ receipt }}</p>
    <nav v-if="categories.length > 1" class="store-categories" aria-label="商品分类"><button v-for="category in categories" :key="category.id" type="button" :data-store-category="category.id" :aria-pressed="selectedCategory === category.id" @click="selectedCategory = category.id">{{ category.label }}</button></nav>
    <div class="store-shelf-heading"><p>{{ currentCategory.description }}</p><fieldset class="store-quantity"><legend>每次购买数量</legend><button v-for="amount in [1, 3, 5]" :key="amount" type="button" :data-store-quantity="amount" :aria-pressed="quantity === amount" @click="quantity = amount">{{ amount }} 件</button></fieldset></div>
    <div class="store-products">
      <article v-for="{ item, book, quote } in products" :key="item.id" class="store-product" :data-product-id="item.id">
        <button type="button" class="store-inspect" :aria-label="`${item.name}详情`" :aria-expanded="expandedItemId === item.id"
          :aria-controls="expandedItemId === item.id ? `store-details-${item.id}` : undefined" @click="toggleDetails(item.id)">
          <StoreProductImage :item-id="item.id" :name="item.name" class="store-shelf-image" />
          <span aria-hidden="true">{{ expandedItemId === item.id ? '收起' : '详情' }}</span>
        </button>
        <div class="store-product-summary">
          <h3>{{ item.name }}</h3>
          <p class="store-product-price"><strong>¥{{ item.price.toFixed(2) }}</strong><span>/ {{ item.purchaseUnit }}</span></p>
        </div>
        <button type="button" class="store-buy" :aria-label="`购买${item.name}，${quantity}${item.purchaseUnit}，共${quote.totalPrice}日元`"
          :disabled="model.busy || !!quote.blockedReason" @click="buy(item.id)"><span>购买 {{ quantity }} {{ item.purchaseUnit }}</span><strong v-if="quantity > 1">¥{{ quote.totalPrice.toFixed(2) }}</strong></button>
        <p v-if="quote.blockedReason" class="store-blocked">{{ quote.blockedReason }}</p>
        <div v-if="expandedItemId === item.id" :id="`store-details-${item.id}`" class="store-item-details">
          <div class="store-product-heading"><span class="store-brand">{{ item.brand }}</span><span class="store-tier">{{ tiers[item.tier] }}</span></div>
          <p v-if="item.description">{{ item.description }}</p>
          <p v-if="item.packSize > 1" class="store-serving">每{{ item.purchaseUnit }} {{ item.packSize }} {{ item.useUnit }}</p>
          <p v-if="item.category === 'ingredient'" class="store-serving">下厨用食材</p>
          <template v-else-if="book">
            <p class="store-serving">阅读时长 {{ book.readingHours }}h · 装备后开始读</p>
            <p class="store-serving">{{ bookRewardText(book) }}</p>
          </template>
          <p v-else-if="item.category === 'collectible'" class="store-serving">放进背包留着，也可以送人</p>
          <template v-else-if="item.category === 'tool'">
            <p class="store-serving">可重复使用 · 每次 {{ item.useMinutes }} 分钟</p>
            <ul class="store-effects" :aria-label="`每${item.useUnit}基础效果`"><li v-for="effect in effects(item)" :key="effect.key" :class="{ harmful: effect.harmful }">{{ effect.label }} {{ effect.value > 0 ? '+' : '−' }}{{ Math.abs(effect.value) }}</li></ul>
          </template>
          <template v-else>
            <p class="store-serving">每{{ item.useUnit }} {{ item.kcal }} kcal · 用时 {{ item.useMinutes }} 分钟</p>
            <ul class="store-effects" :aria-label="`每${item.useUnit}基础效果`"><li v-for="effect in effects(item)" :key="effect.key" :class="{ harmful: effect.harmful }">{{ effect.label }} {{ effect.value > 0 ? '+' : '−' }}{{ Math.abs(effect.value) }}</li></ul>
          </template>
          <p class="store-owned" data-product-owned>背包里有 {{ quote.owned }} {{ item.useUnit }}</p>
        </div>
      </article>
    </div>
    <dl class="store-current-stats" aria-label="当前身体状态"><div v-for="stat in currentStats" :key="stat.id"><dt>{{ stat.label }}</dt><dd :data-store-player-stat="stat.id">{{ formatGameNumber(stat.value) }} <small>{{ stat.unit }}</small></dd></div></dl>
    <InventoryPanel :model="model" :actions="actions" />
  </section>
</template>

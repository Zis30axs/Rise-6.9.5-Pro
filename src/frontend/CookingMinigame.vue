<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  COOK_TIER_LABEL, cookingIngredientItems, cookingRecipeOptions, cookingRecipes,
  kitchenAt, kitchenResidences, openCookingSession, type CookingRecipeOption,
} from '../runtime/cooking';
import { activeProtagonist, protagonistName } from '../runtime/protagonist-world';
import { resolveWeather } from '../runtime/weather';
import { formatGameNumber } from './format-game-number';
import type { ShellActions, ShellModel } from './types';
import KitchenScene from './KitchenScene.vue';
import KitchenDish from './KitchenDish.vue';
import KitchenIngredient from './KitchenIngredient.vue';
import KitchenDial from './KitchenDial.vue';

const props = defineProps<{ model: ShellModel; actions: ShellActions }>();
const emit = defineEmits<{ close: [] }>();

type Station = 'book' | 'fridge' | 'stove';
const dialog = ref<HTMLDialogElement>();
const page = ref<HTMLElement>();
const list = ref<HTMLElement>();
const station = ref<Station>('book');
const filter = ref('');
const chosenId = ref('');
const finishedId = ref('');
const failure = ref('');
let previousScroll = 0;
let pantryScroll = 0;
const state = computed(() => props.model.state);
const kitchen = computed(() => kitchenAt(state.value));
const clock = computed(() => state.value.clock);
const weather = computed(() => resolveWeather(state.value).id);
const cookName = computed(() => protagonistName(state.value, activeProtagonist(state.value)));
const energy = computed(() => formatGameNumber(state.value.player.energy));
const pad = (n: number) => String(n).padStart(2, '0');
const time = computed(() => pad(clock.value.hour) + ':' + pad(clock.value.minute));
const active = computed(() => openCookingSession(state.value));
const activeHome = computed(() => kitchenResidences().find(item => item.roomId === active.value?.roomId));
const activeElsewhere = computed(() => !!active.value && active.value.roomId !== kitchen.value?.roomId);
const recipes = computed(() => cookingRecipeOptions(state.value));
const ready = computed(() => recipes.value.filter(item => !item.blockedReason));
const selected = computed(() => recipes.value.find(item => item.id === chosenId.value));
const activeRecipe = computed(() => recipes.value.find(item => item.id === active.value?.recipeId));
// Display only the exact dish which this stop saved, even if other cooks have recent results.
const finished = computed(() => {
  const saved = state.value.cooking?.sessions.find(item => item.id === finishedId.value);
  if (!saved || saved.status !== 'settled' || !saved.tier || saved.owner !== activeProtagonist(state.value)) return null;
  const recipe = cookingRecipes.find(item => item.id === saved.recipeId);
  if (!recipe) return null;
  return { recipe, dish: recipe.dishes[saved.tier], tier: saved.tier };
});
const ingredients = computed(() => {
  const stock = new Map(state.value.inventory.map(entry => [entry.itemId, entry.quantity]));
  return cookingIngredientItems.map(item => ({
    id: item.id, name: item.name, owned: stock.get(item.id) ?? 0,
  })).sort((a, b) => Number(b.owned > 0) - Number(a.owned > 0));
});
const stocked = computed(() => ingredients.value.filter(item => item.owned > 0));
const byIngredient = computed(() => ingredients.value.find(item => item.id === filter.value));
const visibleRecipes = computed(() => {
  if (station.value === 'stove') return ready.value;
  const source = filter.value
    ? recipes.value.filter(item => item.ingredients.some(i => i.id === filter.value))
    : [...recipes.value];
  return source.sort((a, b) => Number(!!a.blockedReason) - Number(!!b.blockedReason));
});
const view = computed(() => finished.value ? 'result' : active.value ? 'dial' : selected.value ? 'detail'
  : filter.value ? 'ingredient' : station.value);
const heading = computed(() => station.value === 'stove' ? '现在能做' : byIngredient.value
  ? byIngredient.value.name + '能做什么？' : '全部菜谱');
const missing = (recipe: CookingRecipeOption) => recipe.ingredients.filter(item => item.owned < item.needed);
function availability(recipe: CookingRecipeOption) {
  if (!recipe.blockedReason) return '能做';
  if (state.value.player.energy < recipe.energyCost) return '精力不足';
  const count = missing(recipe).length;
  return count ? '缺 ' + count + ' 种' : '暂不可做';
}

function changeStation(next: Station) {
  if (active.value) return;
  failure.value = '';
  chosenId.value = filter.value = finishedId.value = '';
  station.value = next;
  if (list.value) list.value.scrollTop = 0;
}
function chooseIngredient(id: string) {
  pantryScroll = list.value?.scrollTop ?? 0;
  filter.value = id;
}
function chooseRecipe(id: string) {
  previousScroll = list.value?.scrollTop ?? 0;
  chosenId.value = id;
}
async function back() {
  const fromRecipe = chosenId.value;
  const id = fromRecipe || filter.value;
  if (!id || active.value || finished.value) { emit('close'); return; }
  failure.value = '';
  if (fromRecipe) chosenId.value = '';
  else filter.value = '';
  await nextTick();
  if (!list.value) return;
  list.value.scrollTop = fromRecipe ? previousScroll : pantryScroll;
  const attr = fromRecipe ? 'data-cook-recipe' : 'data-cook-ingredient';
  list.value.querySelector<HTMLButtonElement>('[' + attr + '="' + id + '"]')?.focus({ preventScroll: true });
}
function begin() {
  const recipe = selected.value;
  if (props.model.busy || active.value || !recipe || recipe.blockedReason) return;
  failure.value = '';
  props.actions.dispatch({ type: 'cook_begin', recipeId: recipe.id });
  if (!active.value) failure.value = props.model.notice || '没能开始下厨，请重试。';
}
function stop(position: number) {
  const current = active.value;
  if (!current || activeElsewhere.value || props.model.busy) return;
  failure.value = '';
  props.actions.dispatch({ type: 'cook_settle', sessionId: current.id, position });
  finishedId.value = current.id;
  if (!finished.value) {
    finishedId.value = '';
    failure.value = props.model.notice || '料理还没完成，请再试一次。';
  }
}
function cancelDish() {
  const current = active.value;
  if (props.model.busy || !current) return;
  props.actions.dispatch({ type: 'cook_cancel', sessionId: current.id });
  if (active.value) {
    failure.value = props.model.notice || '没能取消，请重试。';
    return;
  }
  emit('close');
}
watch(view, async () => {
  await nextTick();
  page.value?.focus({ preventScroll: true });
});
onMounted(() => {
  const el = dialog.value;
  if (typeof el?.showModal === 'function') el.showModal();
  else el?.setAttribute('open', '');
  el?.focus({ preventScroll: true });
});
onBeforeUnmount(() => {
  if (dialog.value?.open && typeof dialog.value.close === 'function') dialog.value.close();
});
</script>

<template>
  <dialog ref="dialog" class="cook-dialog" tabindex="-1" data-cooking data-shell-native-dialog
    :data-cook-page="view" aria-label="下厨" aria-modal="true" @cancel.prevent="back" @wheel.stop>
    <div class="cook-layout">
      <section class="cook-room" aria-label="厨房">
        <header class="cook-address">
          <div>
            <b>{{ kitchen?.label || cookName }} · 厨房</b>
            <span><time>{{ time }}</time><i></i>{{ cookName }}<i></i>精力 {{ energy }}</span>
          </div>
          <button type="button" class="cook-close" data-cook-close :aria-label="active ? '暂时离开厨房' : '关闭厨房'" @click="emit('close')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
          </button>
        </header>
        <div class="cook-illustration">
          <KitchenScene :hour="clock.hour" :weather="weather" :time="time" :stock="stocked.slice(0, 9)"
            :open="station === 'fridge' && !active && !finished && !filter"
            :simmer="!!active && !activeElsewhere" :reading="!active && !finished && (station === 'book' || !!filter || !!selected)" />
          <nav v-if="!active && !finished" aria-label="厨房用具">
            <button type="button" data-cook-station="fridge" aria-label="打开冰箱，查看食材" :aria-pressed="view === 'fridge'" @click="changeStation('fridge')">
              <span>冰箱</span>
            </button>
            <button type="button" data-cook-station="stove" aria-label="灶台，查看现在能做的菜" :aria-pressed="view === 'stove'" @click="changeStation('stove')">
              <span>灶台</span>
            </button>
            <button type="button" data-cook-station="book" aria-label="翻开全部菜谱" :aria-pressed="view === 'book'" @click="changeStation('book')">
              <span>菜谱</span>
            </button>
          </nav>
        </div>
      </section>

      <section ref="page" class="cook-page" tabindex="-1" aria-label="料理台">
        <div v-if="finished" class="cook-result cook-sheet" data-cook-result :data-tier="finished.tier">
          <div class="cook-scroll">
            <div role="status">
              <div class="cook-award">{{ COOK_TIER_LABEL[finished.tier] }}</div>
              <KitchenDish :recipe="finished.recipe.id" :tier="finished.tier" />
              <h2>{{ finished.dish.name }}</h2>
              <p>用了 {{ finished.recipe.minutes }} 分钟，成品已放进背包。</p>
            </div>
            <div class="cook-nutrition">
              <span>一份 <b>{{ finished.dish.kcal }}</b> 千卡</span>
              <span>食用后饱腹 <b>+{{ finished.dish.effects.satiety }}</b></span>
            </div>
          </div>
          <footer class="cook-foot">
            <button type="button" data-cook-again class="cook-quiet" @click="changeStation('book')">再做一道</button>
            <button type="button" class="cook-main" data-cook-done @click="emit('close')">完成</button>
          </footer>
        </div>

        <div v-else-if="active && activeRecipe" class="cook-timing cook-sheet">
          <div class="cook-scroll">
            <h2>{{ activeRecipe.name }}</h2>
            <p v-if="activeElsewhere" role="alert">这道菜还在{{ activeHome?.label }}的厨房，回去才能继续。</p>
            <template v-else>
              <p>看准指针，停在绿色区间。</p>
              <KitchenDial :key="active.id" :session="active" :busy="model.busy" @stop="stop" />
            </template>
            <p v-if="failure" class="cook-error" role="alert">{{ failure }}</p>
            <button type="button" class="cook-quiet" data-cook-cancel :disabled="model.busy" @click="cancelDish">先不煮了</button>
          </div>
        </div>

        <div v-else-if="selected" class="cook-detail cook-sheet">
          <header class="cook-section-title">
            <button type="button" class="cook-back" data-cook-back @click="back">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6"/></svg>返回
            </button>
            <span>难度 {{ selected.difficulty }} / 4</span>
          </header>
          <div class="cook-scroll">
            <div class="cook-lead">
              <KitchenDish :recipe="selected.id" />
              <div>
                <h2>{{ selected.name }}</h2>
                <p>{{ selected.blurb }}</p>
              </div>
            </div>
            <div class="cook-stats">
              <span>{{ selected.minutes }} 分钟</span>
              <span>精力 −{{ selected.energyCost }}</span>
              <span>食材折合 ¥{{ selected.ingredientCost }}</span>
            </div>
            <div class="cook-portion-heading"><strong>所需食材</strong><span>持有 / 需要（份）</span></div>
            <ul class="cook-ingredients">
              <li v-for="item in selected.ingredients" :key="item.id" :class="{ 'cook-missing': item.owned < item.needed }">
                <KitchenIngredient :ingredient="item.id" />
                <span>{{ item.name }}</span>
                <small v-if="item.owned < item.needed">还差 {{ item.needed - item.owned }} 份</small>
                <svg v-else viewBox="0 0 20 20" aria-label="已备齐"><path d="m4 10 4 4 8-9"/></svg>
                <b>{{ item.owned }} / {{ item.needed }}</b>
              </li>
            </ul>
            <p v-if="missing(selected).length" class="cook-tip">缺的食材可以去便利店买，也可以用手机购物。</p>
          </div>
          <footer class="cook-foot">
            <p v-if="failure" class="cook-error" role="alert">{{ failure }}</p>
            <button type="button" class="cook-main" :data-cook-begin="selected.id" :disabled="model.busy || !!selected.blockedReason" @click="begin">
              {{ selected.blockedReason || '开始下厨' }}
            </button>
          </footer>
        </div>

        <div v-else-if="view === 'fridge'" class="cook-fridge cook-sheet">
          <header class="cook-section-title">
            <h2>食材一览</h2><span>已有 {{ stocked.length }} 种</span>
          </header>
          <div ref="list" class="cook-scroll">
            <p>点食材看相关菜谱。<span v-if="!stocked.length">可在便利店或手机购物时补货。</span></p>
            <div class="cook-shelves">
              <button v-for="item in ingredients" :key="item.id" type="button" :data-cook-ingredient="item.id"
                :data-empty="!item.owned || undefined" @click="chooseIngredient(item.id)">
                <KitchenIngredient :ingredient="item.id"/>
                <strong>{{ item.name }}</strong><span>{{ item.owned }} 份</span>
              </button>
            </div>
          </div>
        </div>

        <div v-else class="cook-menu cook-sheet" :key="view">
          <header class="cook-section-title">
            <button v-if="filter" type="button" class="cook-back" data-cook-back @click="back">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6"/></svg>冰箱
            </button>
            <h2>{{ heading }}<small>{{ visibleRecipes.length }}</small></h2>
            <button v-if="!filter" type="button" class="cook-toggle" :aria-pressed="station === 'stove'"
              @click="changeStation(station === 'stove' ? 'book' : 'stove')">
              {{ station === 'stove' ? '全部菜谱' : '现在能做 ' + ready.length }}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>
            </button>
          </header>
          <div ref="list" class="cook-scroll">
            <div v-if="!visibleRecipes.length" class="cook-empty" role="status">
              <p>{{ !stocked.length ? '还没有食材。' : '现在没有能做的菜。' }}</p>
              <p>{{ !stocked.length ? '去便利店挑几样，或者用手机购物。' : '翻翻菜谱，看看还缺什么。' }}</p>
              <button type="button" class="cook-quiet" @click="changeStation('book')">查看全部菜谱</button>
            </div>
            <div v-else class="cook-recipes">
              <button v-for="recipe in visibleRecipes" :key="recipe.id" type="button" class="cook-recipe"
                :data-cook-recipe="recipe.id" :data-ready="!recipe.blockedReason || undefined" @click="chooseRecipe(recipe.id)">
                <KitchenDish :recipe="recipe.id" />
                <span class="cook-recipe-info">
                  <strong>{{ recipe.name }}</strong>
                  <small>{{ recipe.minutes }} 分钟<i></i>难度 {{ recipe.difficulty }}<i></i>精力 −{{ recipe.energyCost }}</small>
                </span>
                <span class="cook-availability">{{ availability(recipe) }}</span>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </dialog>
</template>

import { R27ET1_ITEM_ID, type StoreItem } from './convenience-store';
import { cookingRecipes } from './cooking-catalog';
import { R27ET1_STUDY_BONUS } from './equipment';
import { BICYCLE_ITEM_ID, GUITAR_ITEM_IDS } from './online-shop';

export interface ShopProductGameplay {
  usage: string;
  facts: { label: string; value: string }[];
  note?: string;
}

const statLabels = {
  stress: '压力',
  morale: '精神',
  energy: '精力',
  health: '健康',
  satiety: '饱腹',
} as const;

function useDescription(item: StoreItem): string {
  if (item.id === 'online-handheld') return '在背包中使用掌机。每次游玩结束时结算效果，可以反复游玩。';
  if (GUITAR_ITEM_IDS.includes(item.id)) return '每次从背包使用都会练一次琴。练完后吉他仍在，可以再次练习。';
  if (item.category === 'tool') return '从背包使用后结算一次效果。物品可以重复使用。';
  return `在背包中使用，每次消耗 1 ${item.useUnit}。`;
}

/** Describe the item's base effect before purchase. The backpack computes the actual change at use time. */
export function shopProductGameplay(item: StoreItem): ShopProductGameplay {
  if (item.id === R27ET1_ITEM_ID) {
    return {
      usage: '装备到背包的常驻道具栏，学习时生效。多支同时装备只计一次。',
      facts: [{ label: '学习点', value: `+${Math.round((R27ET1_STUDY_BONUS - 1) * 100)}%` }],
    };
  }
  if (item.id === BICYCLE_ITEM_ID) {
    return {
      usage: '装备到常驻道具栏后，在东京地图选择骑行。可骑到高尾山山脚。',
      facts: [{ label: '骑行精力', value: '约为同程步行的一半' }, { label: '骑行车费', value: '免费' }],
    };
  }
  if (item.category === 'ingredient') {
    const facts = cookingRecipes.flatMap(recipe => {
      const portion = recipe.ingredients.find(ingredient => ingredient.id === item.id);
      return portion ? [{ label: recipe.name, value: `需 ${portion.quantity} ${item.useUnit}` }] : [];
    });
    return { usage: '在有厨房的住处下厨。以下是每做一道菜所需的这项食材用量。', facts };
  }
  if (item.category === 'collectible') {
    return {
      usage: '收进背包留作纪念，也可以在故事中送给联系人。送礼时的关系变化取决于当时的情境。',
      facts: [{ label: '持有时', value: '无属性加成' }],
    };
  }

  const facts = [{ label: '每次用时', value: `${item.useMinutes} 分钟` }];
  for (const key of Object.keys(statLabels) as (keyof typeof statLabels)[]) {
    const value = item.effects[key];
    if (value) facts.push({ label: statLabels[key], value: `${value > 0 ? '+' : '−'}${Math.abs(value)}` });
  }
  if (item.kcal) facts.push({ label: '食物能量', value: `+${item.kcal} kcal` });
  return {
    usage: useDescription(item),
    facts,
    note: '以上为每次使用的基础效果。实际变化取决于当前状态，经过的时间也会消耗饱腹和食物能量。',
  };
}

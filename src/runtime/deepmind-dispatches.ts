/**
 * Deterministic pre-authored future @GoogleDeepMind Xitter dispatches (2025-09 — 2026-10).
 *
 * Architectural contract:
 * 1. Root posts by `institution:google-deepmind` are NEVER synthesized by the LLM
 *    (`isReplyOnlyNetworkAccount` blocks freeform root drafts while still allowing
 *    contextual thread replies).
 * 2. Future dispatches unlock strictly when `gameMinute(state) >= releaseMinute`
 *    (conservative GMT+8 publication gates — zero future spoilers, no day-1 pollution,
 *    and no invented engagement `likes: []` matching native Xitter rules).
 * 3. Bilingual Chinese auto-translations live in this read-only lookup table so
 *    `NetworkPost` save schema remains 100% backward-compatible.
 */
import { gameDayFromISO } from './game-calendar';
import { DEEPMIND_ACCOUNT_ID, type InternetState } from './network-identities';
import type { NetworkPost } from './network-posts';

export interface DeepMindDispatchSpec {
  readonly id: string;
  readonly releaseISO: string;
  readonly hourGMT8: number;
  readonly minuteGMT8: number;
  readonly text: string;
  readonly zh: string;
}

const BIO_ZH = '探索智能本质，推动科学发展并造福人类。';

export const DEEPMIND_DISPATCHES: readonly DeepMindDispatchSpec[] = Object.freeze([
  {
    id: 'gdm-20250918-icpc',
    releaseISO: '2025-09-18',
    hourGMT8: 10,
    minuteGMT8: 0,
    text: 'An advanced version of Gemini 2.5 Deep Think has achieved gold-medal level performance at the ICPC World Finals, solving complex algorithmic programming challenges alongside university finalists. #Gemini25# #ICPC#',
    zh: 'Gemini 2.5 Deep Think 进阶版在 ICPC 国际大学生程序设计竞赛全球总决赛中达到金牌水平，成功攻克多项高难度算法赛题。#Gemini25# #ICPC#',
  },
  {
    id: 'gdm-20250926-robotics15',
    releaseISO: '2025-09-26',
    hourGMT8: 9,
    minuteGMT8: 0,
    text: 'Gemini Robotics 1.5 and Embodied Reasoning 1.5 bring multi-step physical planning and visual-motor execution to robotic agents operating in unstructured real-world spaces. #GeminiRobotics#',
    zh: 'Gemini Robotics 1.5 与具身推理模型 ER 1.5 发布：将多步物理规划与视觉动作执行带入真实非结构化环境中的机器人智能体。#GeminiRobotics#',
  },
  {
    id: 'gdm-20251016-veo31',
    releaseISO: '2025-10-16',
    hourGMT8: 9,
    minuteGMT8: 0,
    text: 'Introducing Veo 3.1 in Flow and the Gemini API — featuring richer native audio synthesis, first-to-last frame guidance, and finer multi-shot cinematic control. #Veo3#',
    zh: 'Veo 3.1 正式登陆 Flow 与 Gemini API——带来更细腻的原生音画同步合成、首尾帧引导以及多镜头叙事控制能力。#Veo3#',
  },
  {
    id: 'gdm-20251114-sima2',
    releaseISO: '2025-11-14',
    hourGMT8: 9,
    minuteGMT8: 0,
    text: 'Meet SIMA 2: a Gemini-powered AI agent that plays, reasons, converses, and learns alongside you across diverse 3D virtual worlds. #SIMA2#',
    zh: '认识 SIMA 2：由 Gemini 驱动的 3D 虚拟世界通用智能体，能够在不同三维环境中与玩家并肩探索、推理对话并持续自主学习。#SIMA2#',
  },
  {
    id: 'gdm-20251119-gemini3',
    releaseISO: '2025-11-19',
    hourGMT8: 2,
    minuteGMT8: 0,
    text: 'A new era of intelligence with Gemini 3. Topping LMArena at 1501 Elo with Gemini 3 Pro, Deep Think mode, Generative UI in Search, and our new agentic development platform Google Antigravity. #Gemini3#',
    zh: '迈入智能新纪元：Gemini 3 正式发布。Gemini 3 Pro 以 1501 Elo 登顶 LMArena，同步带来 Deep Think 深度推理、搜索生成式 UI 以及智能体开发平台 Google Antigravity。#Gemini3#',
  },
  {
    id: 'gdm-20251121-nanobanana-pro',
    releaseISO: '2025-11-21',
    hourGMT8: 2,
    minuteGMT8: 0,
    text: 'Introducing Nano Banana Pro (Gemini 3 Pro Image) — native 4K studio-grade visuals, reasoning-guided scene composition, and crisp multilingual typography rendering across Japanese, Chinese and English. #NanoBananaPro# #Gemini3#',
    zh: '推出 Nano Banana Pro（Gemini 3 Pro Image）——支持原生 4K 画质、推理驱动构图，并大幅提升日文、中文与英文等多语种画面文字排版准确度。#NanoBananaPro# #Gemini3#',
  },
  {
    id: 'gdm-20251218-gemini3-flash',
    releaseISO: '2025-12-18',
    hourGMT8: 2,
    minuteGMT8: 0,
    text: 'Gemini 3 Flash: frontier intelligence built for speed. Outperforming Gemini 2.5 Pro while running 3x faster — rolling out globally today as the default model in the Gemini app and AI Mode in Search. #Gemini3Flash#',
    zh: 'Gemini 3 Flash 发布：为速度而生的前沿智能。综合表现超越 Gemini 2.5 Pro 且推理速度提升至 3 倍，今日起成为 Gemini 应用与搜索 AI 模式的默认模型。#Gemini3Flash#',
  },
  {
    id: 'gdm-20260123-d4rt',
    releaseISO: '2026-01-23',
    hourGMT8: 9,
    minuteGMT8: 0,
    text: 'D4RT: Teaching AI to see the world in four dimensions — reconstructing dynamic 3D geometry and camera motion through time from everyday monocular video. #DeepMindResearch#',
    zh: 'D4RT：教会 AI 从四维时空理解世界——仅凭日常单目视频即可连续重建动态三维几何结构与相机运动轨迹。#DeepMindResearch#',
  },
  {
    id: 'gdm-20260227-nanobanana2',
    releaseISO: '2026-02-27',
    hourGMT8: 2,
    minuteGMT8: 0,
    text: 'Nano Banana 2 is here: combining Gemini 3 Pro Image fidelity and multi-subject consistency across up to 14 objects with Flash-level generation speed. #NanoBanana2#',
    zh: 'Nano Banana 2 现已上线：将 Pro 级画质、最多 14 个主体与物件的一致性保持能力，与 Flash 级闪电生成速度融为一体。#NanoBanana2#',
  },
  {
    id: 'gdm-20261028-genie4',
    releaseISO: '2026-10-28',
    hourGMT8: 2,
    minuteGMT8: 0,
    text: 'Genie 4: A new generation of world simulation — long-horizon interactive environments with coherent physics, dynamic lighting, and multi-agent interaction in real time. #Genie4#',
    zh: 'Genie 4：新一代实时世界模拟模型——支持超长时程交互环境、连贯物理规律演化、动态光影以及多智能体实时协同。#Genie4#',
  },
]);

const translationById = new Map<string, string>(DEEPMIND_DISPATCHES.map(d => [d.id, d.zh]));

export function deepMindPostTranslation(postId: string): string | null {
  return translationById.get(postId) ?? null;
}

export function deepMindBioTranslation(accountId: string): string | null {
  return accountId === DEEPMIND_ACCOUNT_ID ? BIO_ZH : null;
}

function releaseMinuteFor(spec: DeepMindDispatchSpec): number {
  return (gameDayFromISO(spec.releaseISO) - 1) * 1440 + spec.hourGMT8 * 60 + spec.minuteGMT8;
}

/**
 * Idempotently appends any pre-authored future @GoogleDeepMind dispatches whose
 * GMT+8 release timestamp has arrived (`releaseMinute <= nowMinute`).
 */
export function mergeScheduledDeepMindPosts(
  posts: readonly NetworkPost[] | undefined,
  nowMinute: number,
): NetworkPost[] {
  const base = posts ? [...posts] : [];
  const existing = new Set(base.map(p => p.id));
  const due = DEEPMIND_DISPATCHES.filter(spec => !existing.has(spec.id) && releaseMinuteFor(spec) <= nowMinute);
  if (!due.length) return base;
  const room = Math.max(0, 600 - base.length);
  if (!room) return base;
  for (const spec of due.slice(0, room)) {
    base.push({
      id: spec.id,
      author: DEEPMIND_ACCOUNT_ID,
      parent: null,
      at: releaseMinuteFor(spec),
      text: spec.text,
      likes: [],
    });
  }
  return base;
}

export function syncScheduledDeepMindPosts(
  internet: InternetState | undefined,
  nowMinute: number,
): InternetState | undefined {
  if (!internet?.posts) return internet;
  const merged = mergeScheduledDeepMindPosts(internet.posts, nowMinute);
  if (merged.length === internet.posts.length) return internet;
  return { ...internet, posts: merged };
}

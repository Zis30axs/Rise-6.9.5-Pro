import { auxiliaryRouteIdentity, loadStoryApiSettings, requestCustomModel } from '../story-api';
import { assertMemoryEndpoint, memoryApiKey } from './settings';
import type { MemorySettings } from './settings';

export interface PaidResponse {
  text: string;
  usage: { input: number; output: number };
  estimated: boolean;
}
function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}
function bounded(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}
type TavernMemoryProvider = (system: string, input: string, limit: number, signal: AbortSignal) => Promise<string>;
const tavernProviders = new Map<string, TavernMemoryProvider>();

export class MemoryProviderBusy extends Error {
  constructor() { super('酒馆正在生成，稍后继续整理'); }
}
export function registerTavernMemoryProvider(scope: string, provider: TavernMemoryProvider): () => void {
  tavernProviders.set(scope, provider);
  return () => { if (tavernProviders.get(scope) === provider) tavernProviders.delete(scope); };
}
export function memoryProviderReady(scope: string, settings: MemorySettings): boolean {
  const api = loadStoryApiSettings();
  return !!(settings.archiveRoute && settings.archiveRoute === auxiliaryRouteIdentity(api)
    && (api.mode === 'custom' ? api.endpoint && api.model : tavernProviders.has(scope)));
}
export async function requestMemoryJson(scope: string, settings: MemorySettings, system: string, input: string,
  signal: AbortSignal): Promise<PaidResponse> {
  const api = loadStoryApiSettings();
  if (settings.archiveRoute !== auxiliaryRouteIdentity(api)) throw new Error('辅助模型已变更，请重新启用记忆整理');
  const tavern = tavernProviders.get(scope);
  if (api.mode === 'tavern' && !tavern) throw new Error('酒馆整理模型不可用');
  const response = api.mode === 'custom'
    ? await requestCustomModel(api, input, system, signal, settings.outputBudget)
    : { text: await tavern!(system, input, settings.outputBudget, signal), inputTokens: undefined, outputTokens: undefined };
  const text = response.text.trim();
  if (!text || text.length > 64000) throw new Error('记忆整理输出为空或过长');
  return { text, usage: { input: response.inputTokens ?? approximateTokens(system + input),
    output: response.outputTokens ?? approximateTokens(text) }, estimated: response.inputTokens === undefined || response.outputTokens === undefined };
}

export async function requestEmbedding(settings: MemorySettings, input: string,
  signal: AbortSignal): Promise<{ vector: number[]; tokens: number; estimated: boolean }> {
  const url = assertMemoryEndpoint(settings.embeddingEndpoint, 'embeddings');
  const data = await safeFetch(url, { model: settings.embeddingModel, input }, memoryApiKey('embedding'), signal);
  const rows = record(data)?.data;
  const first = Array.isArray(rows) ? record(rows[0]) : null;
  const vector = first?.embedding;
  if (!Array.isArray(vector) || vector.length < 8 || vector.length > 8192
    || vector.some(v => typeof v !== 'number' || !Number.isFinite(v))) throw new Error('Embedding 向量格式错误');
  const usage = bounded(record(record(data)?.usage)?.total_tokens);
  return { vector, tokens: usage ?? approximateTokens(input), estimated: usage === null };
}
/** Conservative local quota estimate; exact usage comes from the provider. */
export function approximateTokens(text: string): number {
  let han = 0;
  for (const char of text) if (/\p{Script=Han}/u.test(char)) han++;
  return Math.ceil(han * 1.6 + (text.length - han) / 2.5 + 16);
}

async function safeFetch(url: string, body: unknown, secret: string, signal: AbortSignal): Promise<unknown> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (secret) headers.Authorization = 'Bearer ' + secret;
  const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body),
    signal, redirect: 'error' });
  if (!response.ok) throw new Error('记忆 API 返回 HTTP ' + response.status);
  const length = Number(response.headers.get('content-length') ?? 0);
  if (length > 1_000_000) throw new Error('记忆 API 回复体积超限');
  const text = await response.text();
  if (text.length > 1_000_000) throw new Error('记忆 API 回复体积超限');
  return JSON.parse(text) as unknown;
}

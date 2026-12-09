export type RemoteAssetKind = 'core' | 'live2d' | 'sandbox';
interface RemoteAssetOffer { filename: string; bytes: number; releaseUrl: string; mirrorUrl?: string }
interface RemoteAssetApi {
  offers: Partial<Record<RemoteAssetKind, RemoteAssetOffer>>;
  download(kind: RemoteAssetKind, report: (text: string) => void, signal?: AbortSignal): Promise<File>;
}
export function remoteAssetPacks(): RemoteAssetApi | undefined {
  return (globalThis as typeof globalThis & { __UC_REMOTE_ASSETS__?: RemoteAssetApi }).__UC_REMOTE_ASSETS__;
}

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sandboxAssetIds } from '../src/runtime/sandbox-pack';
import { TOKYO_SANDBOX_MODEL_SHA256 } from '../src/frontend/tokyo-sandbox-map';

const pack = JSON.parse(readFileSync('integration/tokyo-sandbox/pack.json', 'utf8')) as {
  bytes: number; sha256: string; archive: string; bundledIn: string; loader: string;
  source: string; id: string; manifestSchema: string;
};

describe('Tokyo sandbox asset packaging', () => {
  it('matches the committed GLB to the pack registration', () => {
    const bytes = readFileSync(pack.source);
    expect(bytes.subarray(0, 4).toString('ascii')).toBe('glTF');
    expect(bytes.length).toBe(pack.bytes);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(pack.sha256);
    expect(pack.sha256).toBe(TOKYO_SANDBOX_MODEL_SHA256);
    expect(pack.bytes).toBe(6_230_700);
    expect(pack.id).toBe('tokyo-sandbox');
    expect(pack.archive).toBe('unread-city-sandbox.zip');
    expect(pack.bundledIn).toBe('unread-city-sandbox.zip');
    expect(pack.manifestSchema).toBe('unread-city-sandbox-v1');
  });

  it('keeps every sandbox file out of the core ZIP and ships them as an optional pack', () => {
    const release = readFileSync('scripts/build_lite_release.py', 'utf8');
    const sandbox = readFileSync('scripts/build_sandbox_pack.py', 'utf8');
    const loader = readFileSync('scripts/sandbox_asset_loader.js', 'utf8');
    const scene = readFileSync('src/frontend/CitySandboxScene.vue', 'utf8');
    const card = readFileSync('scripts/build_lite_card.py', 'utf8');
    const workflow = readFileSync('.github/workflows/lite-prerelease.yml', 'utf8');
    expect(release).toContain('build_sandbox_pack');
    expect(release).not.toContain('tokyoSandboxInCoreZip');
    for (const id of sandboxAssetIds) {
      if (!id.startsWith('still-')) expect(sandbox).toContain(`'${id}': (`);
      else expect(sandbox).toContain(`'${id.slice('still-'.length)}'`);
    }
    expect(loader).toContain('unread-city-sandbox-v1');
    expect(loader).not.toContain('unread-city-lite-assets-v1');
    expect(scene).toContain("sandboxAsset('tokyo')");
    expect(scene).not.toMatch(/\.glb\?/);
    expect(scene).toContain('TOKYO_SANDBOX_MODEL_SHA256');
    expect(card).toContain("'archive': 'unread-city-sandbox.zip', 'required': False");
    expect(workflow).toContain('dist/unread-city-sandbox.zip');
    expect(workflow).toContain('sandboxInCoreZip');
  });
});

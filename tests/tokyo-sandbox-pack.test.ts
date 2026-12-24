import {readFileSync} from 'node:fs';
import {it,expect} from 'vitest';
const text=(name:string)=>readFileSync(name,'utf8');
it('exposes just Live2D as the optional download, while both map entry points are flat',()=>{
 const settings=text('src/frontend/App.vue'),view=text('src/frontend/MapView.vue'),swap=text('src/frontend/ProtagonistSwitchOverlay.vue');
 expect(settings).toContain('<Live2dPackSettings />');
 expect(settings).not.toMatch(/SandboxPackSettings|ExtrasPackSettings|sandboxPack\(/);
 expect(view).toContain('<FlatMap');expect(swap).toContain('<SwitchFlatMap');
 expect(view+swap).not.toMatch(/sandbox-loader|<SandboxMap|<SandboxCity/);
 expect(text('scripts/build_lite_card.py')).toContain("'archive': 'unread-city-live2d.zip', 'required': False");
 expect(text('.github/workflows/lite-prerelease.yml')).not.toMatch(/unread-city-(?:extras|sandbox)\.zip/);
});

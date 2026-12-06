import {describe,expect,it} from 'vitest';
import {handsetGroupAvatar} from '../src/frontend/phone/group-avatar';
import {createNewGameState} from '../src/runtime/model';
import {unreadLockPreview} from '../src/frontend/phone/inbox';

describe('saved group avatars',()=>{
  it('reuses each band emblem and supplies a distinct offline icon for other groups',()=>{
    const logos={'band:mygo':'mygo-logo','band:avemujica':'ave-logo'};
    expect(handsetGroupAvatar('group:mygo-band',logos)).toBe('mygo-logo');
    expect(handsetGroupAvatar('ave-mujica',logos)).toBe('ave-logo');
    const keys=['watanare-quintet','majo-circle','mine-soyo-1'];
    const others=keys.map(key=>handsetGroupAvatar(key,logos));
    expect(new Set(others).size).toBe(3);
    expect(others.every(src=>src.startsWith('data:image/svg+xml,'))).toBe(true);
    expect(handsetGroupAvatar('group:mine-soyo-1',logos)).toBe(others[2]);
  });
  it('uses the group avatar key and keeps the sender in the notification text',()=>{
    expect(unreadLockPreview(createNewGameState())[0]).toMatchObject({
      avatarKey:'group:mygo-band',text:expect.stringContaining('椎名立希：'),
    });
  });
});

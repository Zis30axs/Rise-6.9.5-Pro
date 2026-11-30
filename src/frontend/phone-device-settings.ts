import type {createWorldPhoneApi} from './world-phone';
import type {DeviceState} from '../runtime/protagonist-world';
import {phoneRequestId} from './phone/request-id';

type Api = ReturnType<typeof createWorldPhoneApi>;
type Settings = Pick<ReturnType<Api['read']>, 'binding'|'owner'|'locked'|'share'>;

/** The original form is bound to its owner and permission values, not an unrelated clock tick. */
export async function saveDevicePrivacy(api: Pick<Api,'read'|'act'>, opened: Settings, locked: boolean, share: DeviceState['share']) {
  const now=api.read();
  if(now.owner!==opened.owner || now.binding!==opened.binding) throw Error('主角或聊天已切换，请重新打开设置。');
  if(now.locked!==opened.locked || now.share!==opened.share) throw Error('共享权限已改变，请重新打开设置。');
  if(now.locked===locked && now.share===share)return now;
  return api.act({binding:opened.binding,owner:opened.owner,revision:now.revision,requestId:phoneRequestId(),command:{type:'device',locked,share}});
}

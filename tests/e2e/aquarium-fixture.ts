import { createDemoHost } from '../../src/frontend/demo';
import { mountShell } from '../../src/frontend/lifecycle';
import { aquariumState } from '../aquarium-state';

const bridge = createDemoHost().createBridge();
bridge.save(aquariumState(location.search));
mountShell(window, window, bridge, () => {});
Object.assign(window, { readAquariumState: () => bridge.load() });

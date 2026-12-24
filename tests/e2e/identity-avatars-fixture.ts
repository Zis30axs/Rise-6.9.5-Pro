import { createApp, h, reactive } from 'vue';
import IdentityCardPanel from '../../src/frontend/IdentityCardPanel.vue';
import PersonRelationsPanel from '../../src/frontend/PersonRelationsPanel.vue';
import MapCharacterAvatar from '../../src/frontend/MapCharacterAvatar.vue';
import '../../src/frontend/identity-card.css';
import '../../src/frontend/relationship-map.css';
import '../../src/frontend/relationship-blueprint.css';
import '../../src/frontend/credential-cards.css';
import '../../src/frontend/student-credential.css';
import '../../src/frontend/live-house-pass.css';
import '../../src/frontend/civil-credential.css';
import '../../src/frontend/flat-map/map.css';
import { createInitialState } from '../../src/runtime/model';
import type { ShellActions, ShellModel } from '../../src/frontend/types';

const model = reactive({ state: createInitialState() } as ShellModel);
const actions = { dispatch() {} } as unknown as ShellActions;
const showRelations = new URLSearchParams(location.search).get('panel') === 'relations';
const people = [
  { personId: 'bang-uika', name: '三角初华' },
  { personId: 'bang-umiri', name: '八幡海铃' },
  { personId: 'bang-nyamu', name: '祐天寺若麦' },
];
createApp({
  render: () => h('main', [
    h('div', { class: 'fm-here-people avatar-samples' }, people.map(person =>
      h('div', { 'data-avatar-sample': person.personId }, [h(MapCharacterAvatar, person), h('p', person.name)]))),
    showRelations ? h(PersonRelationsPanel, { model, actions }) : h(IdentityCardPanel, { model, actions }),
  ]),
}).mount('#app');

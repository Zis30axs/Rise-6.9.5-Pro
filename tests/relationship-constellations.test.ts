import { describe, expect, it } from 'vitest';
import { characterForPerson } from '../src/frontend/character-appearance';
import { relationshipNetwork } from '../src/frontend/relationship-network';
import { atlasChart, atlasPageFor, atlasPlates, personalPlateId } from '../src/frontend/relationship-constellations';
import { createInitialState } from '../src/runtime/model';
import { enableProtagonists } from '../src/runtime/protagonist-world';

describe('blueprint constellation data', () => {
  it('uses real memberships, preserves overlapping history, and lights no roster-only stranger', () => {
    const net = relationshipNetwork(createInitialState(), 'soyo');
    const plates = atlasPlates(net);
    const mygo = plates.find(item => item.id === 'mygo')!;
    const crychic = plates.find(item => item.id === 'crychic')!;
    const mujica = plates.find(item => item.id === 'ave-mujica')!;
    expect(mygo.ids).toContain('soyo');
    expect(crychic.ids).toContain('soyo');
    expect(crychic.ids).toContain('bang-mutsumi');
    expect(mujica.ids).toContain('bang-mutsumi');
    const chart = atlasChart(net, mujica, 0);
    expect(chart.byId.get('bang-mutsumi')?.lit).toBe(true);
    expect(chart.byId.get('bang-uika')?.lit).toBe(false);
    expect(net.atlas.known.has('bang-uika')).toBe(false);
    expect(chart.links.every(line => net.pairs.has(line.id))).toBe(true);
    expect(chart.links.some(line => !line.lit)).toBe(true);
  });

  it('reads confirmed encounter receipts only for their owner without writing to the game state', () => {
    const state = enableProtagonists(createInitialState());
    const base = relationshipNetwork(state, 'soyo');
    expect(base.atlas.known.has('bang-uika')).toBe(false);
    state.protagonists!.npcPhone = { version: 1,
      meetings: [{ id: 'met:soyo:bang-uika', owner: 'soyo', npcId: 'bang-uika', name: '三角初华',
        portraitId: characterForPerson('bang-uika'), summary: '在 RiNG 会面', at: 700, locationId: 'livehouse' }],
      evidence: [], requests: [], turns: [], relationships: [], groups: [], messages: [],
    };
    const before = JSON.stringify(state);
    const updated = relationshipNetwork(state, 'soyo');
    expect(updated.atlas.known.get('bang-uika')?.firstMeeting).toEqual({ at: 700, locationId: 'livehouse' });
    const mujica = atlasPlates(updated).find(plate => plate.id === 'ave-mujica')!;
    const oldMujica = atlasPlates(base).find(plate => plate.id === 'ave-mujica')!;
    expect(atlasChart(updated, mujica, 0).byId.get('bang-uika')).toMatchObject({ lit: true, x: 76, y: 36 });
    expect(atlasChart(base, oldMujica, 0).byId.get('bang-uika')).toMatchObject({ lit: false, x: 76, y: 36 });
    expect(relationshipNetwork(state, 'emma').atlas.known.has('bang-uika')).toBe(false);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('keeps the sources of affinity and acquaintance distinct as the ledger expands', () => {
    const state = createInitialState();
    const anchor = state.contacts.find(person => person.id === 'bang-mutsumi')!;
    anchor.affinity = -7;
    const net = relationshipNetwork(state, 'soyo');
    const ledger = atlasPlates(net).find(plate => plate.id === personalPlateId)!;
    expect(net.atlas.known.get('bang-mutsumi')?.affinity).toBe(-7);
    expect(atlasChart(net, ledger, 0).pages).toBeGreaterThan(1);
    for (const id of ledger.ids) expect(atlasChart(net, ledger, atlasPageFor(ledger, id)).byId.get(id)?.lit).toBe(true);
  });
});

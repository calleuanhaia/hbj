import assert from 'node:assert/strict';
import test from 'node:test';
import { getMuseumExhibitById, MUSEUM_EXHIBITS } from './museumCatalog';

test('museum catalog currently contains only CJ with valid model path and poses', () => {
  assert.equal(MUSEUM_EXHIBITS.length, 1);
  const cj = MUSEUM_EXHIBITS[0];
  assert.equal(cj.id, 'cj_ps2');
  assert.equal(cj.retroCharId, 'cj_ps2');
  assert.ok(cj.modelPath.endsWith('models/carl_johnson_cj.glb'));
  assert.deepEqual(
    cj.poses.map((p) => p.id),
    ['grove_stance', 'lowrider_seat', 'bind_tpose']
  );
});

test('getMuseumExhibitById falls back cleanly when id is unknown', () => {
  assert.equal(getMuseumExhibitById('cj_ps2').id, 'cj_ps2');
  assert.equal(getMuseumExhibitById('unknown_id').id, 'cj_ps2');
});

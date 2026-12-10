import assert from 'node:assert/strict';
import test from 'node:test';
import { getMuseumExhibitById, MUSEUM_EXHIBITS } from './museumCatalog';

test('museum catalog contains CJ and Sonic with valid model paths and poses', () => {
  assert.equal(MUSEUM_EXHIBITS.length, 2);
  const cj = MUSEUM_EXHIBITS[0];
  assert.equal(cj.id, 'cj_ps2');
  assert.equal(cj.retroCharId, 'cj_ps2');
  assert.ok(cj.modelPath.endsWith('models/carl_johnson_cj.glb'));
  assert.deepEqual(
    cj.poses.map((p) => p.id),
    ['grove_stance', 'lowrider_seat', 'bind_tpose']
  );

  const sonic = MUSEUM_EXHIBITS[1];
  assert.equal(sonic.id, 'sonic_md');
  assert.equal(sonic.retroCharId, 'sonic_md');
  assert.ok(
    sonic.modelPath.endsWith('models/xbox_360_-_sonic_unleashed_-_sonic_the_hedgehog.glb')
  );
  assert.deepEqual(
    sonic.poses.map((p) => p.id),
    ['sonic_stance', 'speedstar_seat', 'bind_tpose']
  );
});

test('getMuseumExhibitById returns matching exhibit or falls back cleanly when id is unknown', () => {
  assert.equal(getMuseumExhibitById('cj_ps2').id, 'cj_ps2');
  assert.equal(getMuseumExhibitById('sonic_md').id, 'sonic_md');
  assert.equal(getMuseumExhibitById('unknown_id').id, 'cj_ps2');
});

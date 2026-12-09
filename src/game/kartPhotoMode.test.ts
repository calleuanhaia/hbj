import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computePhotoCameraPlacement,
  getKartPhotoFilter,
  KART_PHOTO_ANGLES,
  KART_PHOTO_FILTERS,
  KART_PHOTO_FRAMES,
} from './kartPhotoMode';
import { createInitialKartRaceState } from './kartRaceEngine';

test('photo mode filter, frame, and angle catalogs expose expected options', () => {
  assert.ok(KART_PHOTO_FILTERS.length >= 4);
  assert.ok(KART_PHOTO_FRAMES.length >= 3);
  assert.ok(KART_PHOTO_ANGLES.length === 4);
  assert.equal(getKartPhotoFilter('san_andreas').label, 'San Andreas');
  assert.equal(getKartPhotoFilter('none').cssFilter, 'none');
});

test('computePhotoCameraPlacement places Hero Front in front of kart and Action Rear behind', () => {
  const race = createInitialKartRaceState(false, false, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  const player = race.player;
  const fwdX = Math.sin(player.yaw);
  const fwdZ = Math.cos(player.yaw);

  const rear = computePhotoCameraPlacement(player, 'action_rear');
  const front = computePhotoCameraPlacement(player, 'hero_front');
  const heli = computePhotoCameraPlacement(player, 'helicopter');

  const rearDot =
    (rear.position[0] - player.x) * fwdX + (rear.position[2] - player.z) * fwdZ;
  const frontDot =
    (front.position[0] - player.x) * fwdX + (front.position[2] - player.z) * fwdZ;

  assert.ok(rearDot < 0, 'action_rear camera should sit behind kart heading');
  assert.ok(frontDot > 0, 'hero_front camera should sit ahead of kart heading');
  assert.ok(
    heli.position[1] > rear.position[1] + 5,
    'helicopter camera should sit well above track height'
  );
});

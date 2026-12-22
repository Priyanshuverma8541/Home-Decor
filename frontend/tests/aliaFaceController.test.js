import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIAFaceController } from '../src/alia-avatar/aliaFaceController.js';

test('renders finite facial state before and during the first blink', () => {
  const controller = new ALIAFaceController();
  const initial = controller.update();
  assert.equal(initial.lids.left, 0);
  assert.equal(initial.lids.right, 0);
  controller._blink.nextBlink = 0;
  const blinking = controller.update();
  assert.ok(Number.isFinite(blinking.lids.left));
  assert.ok(Number.isFinite(blinking.lids.right));
  assert.ok(blinking.head.rot.every(Number.isFinite));
});

test('keeps speech events relative to the speech start', () => {
  const controller = new ALIAFaceController();
  controller.setSpeech('Hello', [{ charIndex: 0, t: 0 }, { charIndex: 5, t: 500 }], 10000);
  assert.ok(controller._lipSync.events.length > 0);
  assert.equal(controller._lipSync.events[0].t, 0);
  controller.setState('speaking');
  const active = controller._lipSync.events.find((event) => event.viseme !== 'rest');
  assert.ok(active);
  controller._lipSyncLayer(0.016, 10000 + active.t + 1);
  assert.notEqual(controller._lipSync.cur.viseme, 'rest');
});

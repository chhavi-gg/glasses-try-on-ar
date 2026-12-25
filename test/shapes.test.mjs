import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, LENS_X, outline } from '../src/catalogue.js';
import { blend } from '../src/smooth.js';

for (const [id, shape] of Object.entries(SHAPES)) {
  test(`${id}: lens is closed, finite and clear of the nose`, () => {
    const points = outline(shape, shape.rim);
    assert.ok(points.flat().every(Number.isFinite));
    assert.ok(Math.min(...points.map((p) => p[0])) + LENS_X > 0.2);
  });
  test(`${id}: the rim is always outside the glass`, () => {
    const glass = outline(shape), rim = outline(shape, shape.rim);
    glass.forEach((p, i) => assert.ok(Math.hypot(...rim[i]) > Math.hypot(...p)));
  });
}
test('small shakes are damped more than real movement', () => {
  assert.ok(blend(0.01, 0.05, 1, 1 / 30) < 0.2);
  assert.ok(blend(2, 0.05, 1, 1 / 30) > 0.8);
});

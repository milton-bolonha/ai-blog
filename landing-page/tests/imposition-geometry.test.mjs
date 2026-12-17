import test from 'node:test';
import assert from 'node:assert/strict';
import {
    getFGrid, calculateNesting, pieceOrigin, validDimension, DETAIL_LIMIT,
} from '../src/components/apps/imposition-geometry.mjs';

test('the last piece including bleed fits within the fraction, below the gripper', () => {
    const grid = getFGrid(96, 66, 4);
    const layout = calculateNesting(grid, { w: 15.2, h: 21.4 }, { bleed: 3, spacing: 2, gripper: 10 });
    assert.equal(layout.total, 4);
    assert.deepEqual(pieceOrigin(layout, 0), { x: 0, y: 1 });
    const end = pieceOrigin(layout, layout.total - 1);
    assert.ok(end.x + layout.itemW <= grid.cellW);
    assert.ok(end.y + layout.itemH <= grid.cellH);
    assert.equal(layout.itemW, layout.trimW + .6);
    assert.equal(layout.itemH, layout.trimH + .6);
});

test('gripper taller than the fraction leaves no space for pieces', () => {
    const grid = getFGrid(2, 1, 1);
    const layout = calculateNesting(grid, { w: 1, h: 1 }, { bleed: 0, spacing: 0, gripper: 20 });
    assert.equal(layout.total, 0);
});

test('large runs retain the exact total independently of the preview budget', () => {
    const grid = getFGrid(100, 100, 1);
    const layout = calculateNesting(grid, { w: .01, h: .01 }, { bleed: 0, spacing: 0, gripper: 0 });
    assert.equal(layout.total, 100_000_000);
    assert.ok(layout.total > DETAIL_LIMIT);
    for (const n of [0, NaN, Infinity, -10, 1e12]) assert.equal(validDimension(n), false);
});

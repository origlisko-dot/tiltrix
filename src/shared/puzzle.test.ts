import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, generatePuzzle, makeBoard, replay, solve, tilt, SUNK } from './puzzle.ts';

test('tilt slides until blocked and sinks into own hole', () => {
  // 3x3: puck0 at 0, its hole at 2; puck1 at 6, hole far away at 8 behind wall
  const board = makeBoard({ size: 3, walls: [7], holes: [2, 8] });
  const r = tilt(board, [0, 6], 'R');
  assert.deepEqual(r.positions, [SUNK, 6]);
  assert.deepEqual(r.paths[0], [1, 2]);
});

test('pucks block each other in lead order', () => {
  const board = makeBoard({ size: 4, walls: [], holes: [15, 14] });
  const r = tilt(board, [0, 1], 'R');
  assert.deepEqual(r.positions, [2, 3]);
});

test('daily puzzles are deterministic and solvable within range', () => {
  let day = '2026-12-01';
  for (let i = 0; i < 21; i++) {
    const t0 = Date.now();
    const a = generatePuzzle(day);
    const ms = Date.now() - t0;
    const b = generatePuzzle(day);
    assert.deepEqual(a, b);
    assert.ok(a.par > 0, `unsolvable ${day}`);
    const sol = solve(a, 20);
    assert.equal(sol.par, a.par);
    const rep = replay(a, sol.path);
    assert.ok(rep.solved);
    assert.equal(rep.tilts, a.par);
    console.log(day, a.difficulty, 'pucks', a.pucks.length, 'par', a.par, 'walls', a.walls.length, `${ms}ms`);
    day = addDays(day, 1);
  }
});

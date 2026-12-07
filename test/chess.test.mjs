import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, generateLegalMoves, makeMove, perft, squareName, isInCheck } from '../src/chess.js';

// Known perft values from the initial position. If move generation drifts,
// these break immediately.
const PERFT = { 1: 20, 2: 400, 3: 8902, 4: 197281 };

test('initial position has 20 legal moves', () => {
  assert.equal(generateLegalMoves(createState()).length, 20);
});

for (const depth of [1, 2, 3, 4]) {
  test(`perft(${depth}) = ${PERFT[depth]}`, () => {
    assert.equal(perft(createState(), depth), PERFT[depth]);
  });
}

test('squares are named correctly', () => {
  assert.equal(squareName(0), 'a8');
  assert.equal(squareName(63), 'h1');
  assert.equal(squareName(60), 'e1');
});

test('e2e4 is legal and flips the turn', () => {
  const state = createState();
  const move = generateLegalMoves(state).find((m) => m.from === 52 && m.to === 36);
  assert.ok(move, 'e2e4 should be legal');
  const next = makeMove(state, move);
  assert.equal(next.turn, 'b');
  assert.equal(next.board[36], 'P');
  assert.equal(next.board[52], null);
  assert.equal(next.ep, 44, 'en passant target should be e3');
});

test('white is not in check at the start', () => {
  assert.equal(isInCheck(createState()), false);
});

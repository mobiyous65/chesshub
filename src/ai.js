import { generateLegalMoves, makeMove, isInCheck } from './chess.js';

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;

// Small centralisation bonus so the engine does not shuffle pieces forever.
const CENTER_BONUS = [
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 5, 10, 10, 5, 0, 0,
  0, 0, 10, 20, 20, 10, 0, 0,
  0, 0, 10, 20, 20, 10, 0, 0,
  0, 0, 5, 10, 10, 5, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
];

export function evaluate(state) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const piece = state.board[i];
    if (!piece) continue;
    const value = VALUES[piece.toLowerCase()] + CENTER_BONUS[i];
    score += piece === piece.toUpperCase() ? value : -value;
  }
  return score;
}

function orderMoves(moves) {
  return moves.slice().sort((a, b) => {
    const scoreA = a.captured ? VALUES[a.captured.toLowerCase()] * 10 - VALUES[a.piece.toLowerCase()] : 0;
    const scoreB = b.captured ? VALUES[b.captured.toLowerCase()] * 10 - VALUES[b.piece.toLowerCase()] : 0;
    return scoreB - scoreA;
  });
}

function negamax(state, depth, alpha, beta) {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) {
    return isInCheck(state) ? -MATE - depth : 0;
  }
  if (depth === 0) {
    const score = evaluate(state);
    return state.turn === 'w' ? score : -score;
  }

  let best = -Infinity;
  for (const move of orderMoves(moves)) {
    const score = -negamax(makeMove(state, move), depth - 1, -beta, -alpha);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * Pick a move for the side to move. `depth` 1 is fast and weak, 3 is slower
 * and noticeably better.
 */
export function chooseMove(state, depth = 2) {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) return null;

  let best = null;
  let bestScore = -Infinity;
  let alpha = -Infinity;

  for (const move of orderMoves(moves)) {
    const score = -negamax(makeMove(state, move), depth - 1, -Infinity, -alpha);
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
    if (score > alpha) alpha = score;
  }
  return best;
}

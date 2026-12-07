// Minimal dependency-free chess core: move generation, legality checks, perft
// and a tiny search. Board index 0 = a8, 63 = h1. Uppercase pieces are white.

export const START_BOARD = [
  'r', 'n', 'b', 'q', 'k', 'b', 'n', 'r',
  'p', 'p', 'p', 'p', 'p', 'p', 'p', 'p',
  null, null, null, null, null, null, null, null,
  null, null, null, null, null, null, null, null,
  null, null, null, null, null, null, null, null,
  null, null, null, null, null, null, null, null,
  'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P',
  'R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R',
];

const KNIGHT_DELTAS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const KING_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

const ROOK_CORNERS = { 56: 'Q', 63: 'K', 0: 'q', 7: 'k' };
const KING_START = { w: 60, b: 4 };

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function colorOf(piece) {
  return piece === piece.toUpperCase() ? 'w' : 'b';
}

export function squareName(i) {
  return FILES[i % 8] + (8 - Math.floor(i / 8));
}

export function createState() {
  return {
    board: START_BOARD.slice(),
    turn: 'w',
    castling: { K: true, Q: true, k: true, q: true },
    ep: null,
    halfmove: 0,
    fullmove: 1,
    history: [],
  };
}

const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function isAttacked(board, square, byColor) {
  const r = Math.floor(square / 8);
  const c = square % 8;

  // Pawns
  const pawn = byColor === 'w' ? 'P' : 'p';
  const pawnRow = byColor === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    if (inside(pawnRow, c + dc) && board[pawnRow * 8 + c + dc] === pawn) return true;
  }

  // Knights
  for (const [dr, dc] of KNIGHT_DELTAS) {
    const rr = r + dr, cc = c + dc;
    if (!inside(rr, cc)) continue;
    const p = board[rr * 8 + cc];
    if (p && colorOf(p) === byColor && p.toLowerCase() === 'n') return true;
  }

  // King
  for (const [dr, dc] of KING_DIRS) {
    const rr = r + dr, cc = c + dc;
    if (!inside(rr, cc)) continue;
    const p = board[rr * 8 + cc];
    if (p && colorOf(p) === byColor && p.toLowerCase() === 'k') return true;
  }

  // Sliding pieces
  const slides = [
    [BISHOP_DIRS, 'b'],
    [ROOK_DIRS, 'r'],
  ];
  for (const [dirs, kind] of slides) {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (inside(rr, cc)) {
        const p = board[rr * 8 + cc];
        if (p) {
          if (colorOf(p) === byColor && (p.toLowerCase() === kind || p.toLowerCase() === 'q')) return true;
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
  }
  return false;
}

export function findKing(board, color) {
  const king = color === 'w' ? 'K' : 'k';
  for (let i = 0; i < 64; i++) if (board[i] === king) return i;
  return -1;
}

export function isInCheck(state, color = state.turn) {
  const king = findKing(state.board, color);
  if (king < 0) return false;
  return isAttacked(state.board, king, color === 'w' ? 'b' : 'w');
}

function addPawnMoves(state, moves, from, color) {
  const { board } = state;
  const r = Math.floor(from / 8);
  const c = from % 8;
  const dir = color === 'w' ? -1 : 1;
  const startRow = color === 'w' ? 6 : 1;
  const promoRow = color === 'w' ? 0 : 7;

  const oneR = r + dir;
  if (inside(oneR, c) && !board[oneR * 8 + c]) {
    pushPawn(moves, from, oneR * 8 + c, color, promoRow, null);
    const twoR = r + 2 * dir;
    if (r === startRow && !board[twoR * 8 + c]) {
      moves.push({ from, to: twoR * 8 + c, piece: board[from], captured: null, promo: null, castle: null, ep: false, double: true });
    }
  }

  for (const dc of [-1, 1]) {
    const rr = r + dir, cc = c + dc;
    if (!inside(rr, cc)) continue;
    const to = rr * 8 + cc;
    const target = board[to];
    if (target && colorOf(target) !== color) {
      pushPawn(moves, from, to, color, promoRow, target);
    } else if (!target && state.ep === to) {
      moves.push({ from, to, piece: board[from], captured: color === 'w' ? 'p' : 'P', promo: null, castle: null, ep: true, double: false });
    }
  }
}

function pushPawn(moves, from, to, color, promoRow, captured) {
  const piece = color === 'w' ? 'P' : 'p';
  if (Math.floor(to / 8) === promoRow) {
    for (const promo of ['q', 'r', 'b', 'n']) {
      moves.push({ from, to, piece, captured, promo: color === 'w' ? promo.toUpperCase() : promo, castle: null, ep: false, double: false });
    }
  } else {
    moves.push({ from, to, piece, captured, promo: null, castle: null, ep: false, double: false });
  }
}

export function generatePseudoMoves(state, color = state.turn) {
  const { board } = state;
  const moves = [];

  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || colorOf(piece) !== color) continue;
    const kind = piece.toLowerCase();
    const r = Math.floor(from / 8);
    const c = from % 8;

    if (kind === 'p') {
      addPawnMoves(state, moves, from, color);
      continue;
    }

    if (kind === 'n' || kind === 'k') {
      const deltas = kind === 'n' ? KNIGHT_DELTAS : KING_DIRS;
      for (const [dr, dc] of deltas) {
        const rr = r + dr, cc = c + dc;
        if (!inside(rr, cc)) continue;
        const to = rr * 8 + cc;
        const target = board[to];
        if (target && colorOf(target) === color) continue;
        moves.push({ from, to, piece, captured: target, promo: null, castle: null, ep: false, double: false });
      }
      continue;
    }

    const dirs = kind === 'b' ? BISHOP_DIRS : kind === 'r' ? ROOK_DIRS : KING_DIRS;
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (inside(rr, cc)) {
        const to = rr * 8 + cc;
        const target = board[to];
        if (target && colorOf(target) === color) break;
        moves.push({ from, to, piece, captured: target, promo: null, castle: null, ep: false, double: false });
        if (target) break;
        rr += dr;
        cc += dc;
      }
    }
  }

  addCastles(state, moves, color);
  return moves;
}

function addCastles(state, moves, color) {
  const { board, castling } = state;
  const kingSq = KING_START[color];
  if (board[kingSq] !== (color === 'w' ? 'K' : 'k')) return;
  const enemy = color === 'w' ? 'b' : 'w';
  if (isAttacked(board, kingSq, enemy)) return;

  const kingSide = color === 'w' ? castling.K : castling.k;
  const queenSide = color === 'w' ? castling.Q : castling.q;
  const base = color === 'w' ? 56 : 0;

  if (kingSide && !board[base + 5] && !board[base + 6]) {
    if (!isAttacked(board, base + 5, enemy) && !isAttacked(board, base + 6, enemy)) {
      moves.push({ from: kingSq, to: base + 6, piece: board[kingSq], captured: null, promo: null, castle: 'K', ep: false, double: false });
    }
  }
  if (queenSide && !board[base + 1] && !board[base + 2] && !board[base + 3]) {
    if (!isAttacked(board, base + 3, enemy) && !isAttacked(board, base + 2, enemy)) {
      moves.push({ from: kingSq, to: base + 2, piece: board[kingSq], captured: null, promo: null, castle: 'Q', ep: false, double: false });
    }
  }
}

export function makeMove(state, move) {
  const board = state.board.slice();
  const color = colorOf(move.piece);
  const castling = { ...state.castling };

  board[move.from] = null;

  if (move.ep) {
    const capturedSq = move.to + (color === 'w' ? 8 : -8);
    board[capturedSq] = null;
  }

  board[move.to] = move.promo || move.piece;

  if (move.castle) {
    const base = color === 'w' ? 56 : 0;
    if (move.castle === 'K') {
      board[base + 5] = board[base + 7];
      board[base + 7] = null;
    } else {
      board[base + 3] = board[base + 0];
      board[base + 0] = null;
    }
    castling[color === 'w' ? 'K' : 'k'] = false;
    castling[color === 'w' ? 'Q' : 'q'] = false;
  }

  const kind = move.piece.toLowerCase();
  if (kind === 'k') {
    castling[color === 'w' ? 'K' : 'k'] = false;
    castling[color === 'w' ? 'Q' : 'q'] = false;
  }
  if (ROOK_CORNERS[move.from]) castling[ROOK_CORNERS[move.from]] = false;
  if (move.captured && ROOK_CORNERS[move.to]) castling[ROOK_CORNERS[move.to]] = false;

  let ep = null;
  if (kind === 'p' && Math.abs(move.to - move.from) === 16) {
    ep = (move.from + move.to) / 2;
  }

  const isCapture = Boolean(move.captured);

  return {
    board,
    turn: color === 'w' ? 'b' : 'w',
    castling,
    ep,
    halfmove: kind === 'p' || isCapture ? 0 : state.halfmove + 1,
    fullmove: color === 'b' ? state.fullmove + 1 : state.fullmove,
    history: [...state.history, { move, state }],
  };
}

export function generateLegalMoves(state, color = state.turn) {
  const pseudo = generatePseudoMoves(state, color);
  const legal = [];
  for (const move of pseudo) {
    const next = makeMove(state, move);
    const king = findKing(next.board, color);
    if (king >= 0 && isAttacked(next.board, king, color === 'w' ? 'b' : 'w')) continue;
    legal.push(move);
  }
  return legal;
}

export function movesFrom(state, square) {
  return generateLegalMoves(state).filter((m) => m.from === square);
}

export function gameStatus(state) {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) {
    return isInCheck(state) ? { over: true, result: state.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate' } : { over: true, result: '1/2-1/2', reason: 'stalemate' };
  }
  if (state.halfmove >= 100) return { over: true, result: '1/2-1/2', reason: 'fifty-move rule' };
  return { over: false, moves };
}

export function perft(state, depth) {
  if (depth === 0) return 1;
  const moves = generateLegalMoves(state);
  if (depth === 1) return moves.length;
  let nodes = 0;
  for (const move of moves) nodes += perft(makeMove(state, move), depth - 1);
  return nodes;
}

export function moveToSan(state, move) {
  const piece = move.piece.toLowerCase();
  const legal = generateLegalMoves(state);
  const target = move.promo ? '=' + move.promo.toUpperCase() : '';

  if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O';

  let san = '';
  if (piece === 'p') {
    if (move.captured) san += FILES[move.from % 8] + 'x';
    san += squareName(move.to) + target;
  } else {
    san += piece.toUpperCase();
    const rivals = legal.filter((m) => m.to === move.to && m.piece === move.piece && m.from !== move.from);
    if (rivals.length) {
      const sameFile = rivals.some((m) => m.from % 8 === move.from % 8);
      const sameRank = rivals.some((m) => Math.floor(m.from / 8) === Math.floor(move.from / 8));
      if (!sameFile) san += FILES[move.from % 8];
      else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
      else san += squareName(move.from);
    }
    if (move.captured) san += 'x';
    san += squareName(move.to) + target;
  }

  const next = makeMove(state, move);
  const opponentMoves = generateLegalMoves(next);
  if (opponentMoves.length === 0) {
    san += isInCheck(next) ? '#' : '';
  } else if (isInCheck(next)) {
    san += '+';
  }
  return san;
}

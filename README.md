# ChessHub

A tiny, dependency-free chess app that runs straight from a static file. No build
step, no framework, no engine binary — just legal move generation, a small
alpha-beta search, and a board you can click.

**Play it:** https://mobiyous65.github.io/chesshub/

## Why

Most browser chess projects either pull in a huge engine or skip the fiddly parts
of the rules. ChessHub keeps the whole thing in ~600 lines of plain JavaScript and
proves the rules are right with [perft](https://www.chessprogramming.org/Perft):

| depth | expected nodes | status |
|-------|---------------:|--------|
| 1 | 20 | pass |
| 2 | 400 | pass |
| 3 | 8,902 | pass |
| 4 | 197,281 | pass |

If move generation drifts by a single square, the perft numbers break. That makes
the test suite a real correctness check instead of a smoke test.

## Features

- Full legal move generation: castling (with the "can't castle through check" rule),
  en passant, promotion, pins and checks
- Click-to-move board with legal-move highlights, last-move highlight and coordinates
- Alpha-beta engine with capture ordering and three strengths
- Undo, flip, new game, SAN move list
- Checkmate, stalemate and fifty-move detection
- Zero runtime dependencies, ~15 KB of source

## Run it

```bash
git clone https://github.com/mobiyous65/chesshub.git
cd chesshub
npx serve .        # or: python -m http.server
```

Then open http://localhost:3000. Opening `index.html` directly from disk will not
work, because ES modules need an HTTP origin.

## Test it

```bash
npm test           # node --test, no packages required
```

## Layout

```
index.html        board UI and interaction (no framework)
src/chess.js      board model, move generation, legality, SAN, perft
src/ai.js         evaluation and alpha-beta search
test/             perft and rules tests
```

Board indexing is `0 = a8` through `63 = h1`. Uppercase pieces are white.

## Roadmap

- PGN import/export
- Game review that flags blunders
- Opening book so the engine stops repeating itself
- FEN sharing for puzzle links

## License

MIT — see [LICENSE](LICENSE).

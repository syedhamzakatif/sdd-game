# Chess Game — Technical Plan

Implements `specs.md`. Spec is authoritative; this plan describes how.

## 1. Stack & Structure
- Vanilla HTML/CSS/JS, no packages, no build step.
- Files:
  - `index.html` — markup: board, status, controls (side/difficulty/new game/undo), move history, captured pieces, promotion modal.
  - `styles.css` — layout, board, highlights, responsive styles.
  - `script.js` — game state, rules engine, AI, rendering, input handling.
- Run by opening `sdd game/index.html` in a browser.

## 2. Data Model
```js
state = {
  board: [ [piece|null x8] x8 ], // board[rank][file], rank 0 = 8th rank, file 0 = 'a'
  turn: 'w' | 'b',
  castling: { wK, wQ, bK, bQ },  // booleans
  enPassant: { file, rank } | null, // target square
  halfmove: number,               // for future 50-move (tracked, not enforced v1)
  fullmove: number,
  history: [],                    // stack of move records for undo
  selected: { file, rank } | null,
  legalMoves: [],                 // legal moves for selected piece
  gameOver: { type: 'checkmate'|'stalemate', winner: 'w'|'b'|null } | null,
  config: { playerColor: 'w'|'b', difficulty: 'easy'|'medium'|'hard' },
  aiThinking: false,
  lastMove: { from, to } | null
}
```
Piece: `{ type: 'K'|'Q'|'R'|'B'|'N'|'P', color: 'w'|'b', moved: bool }` (`moved` optional; castling uses `castling` flags as source of truth).

Move record (for undo): `{ from, to, piece, captured, prevCastling, prevEnPassant, prevHalfmove, prevFullmove, promotion, wasEnPassant, wasCastle, notation }`.

## 3. Rules Engine
- **Coordinate helpers**: inside-board check, algebraic conversion.
- **Attack detection**: `isSquareAttacked(board, square, byColor)` used for check/castling.
- **Pseudo-move generation**: `getPseudoMoves(state, from)` by piece type (pawn pushes/captures/double/en-passant target; knight jumps; sliding pieces; king incl. castle candidates).
- **Legal filtering**: `getLegalMoves(state, from)` = pseudo moves that do not leave own king in check (make move on clone/apply-undo, test `isInCheck`).
- **Apply/undo**:
  - `applyMove(state, move)` mutates state, pushes history record, updates castling/en-passant/halfmove/fullmove/turn/lastMove; handles capture, en passant removal, castling rook move, promotion.
  - `undoMove(state)` pops history and restores exact prior state (including castling/en-passant/captured piece).
- **Game state**: `isInCheck(state, color)`, `getAllLegalMoves(state, color)`, `evaluateGameEnd(state)` => checkmate/stalemate/ongoing.
- **Notation**: generate basic SAN-like display on apply (handles O-O/O-O-O, captures, promotion, +/#).

## 4. AI
- **Move selection**: `pickAiMove(state, difficulty)`.
  - Easy: random from `getAllLegalMoves`.
  - Medium/Hard: minimax with alpha-beta.
- **Evaluation** (`score` from White's perspective):
  - Material: P=100, N=320, B=330, R=500, Q=900, K=20000.
  - Piece-square tables (small positional bonuses) for Hard (and optionally Medium).
  - Terminal: checkmate = +/- large, stalemate = 0.
- **Search**:
  - Medium: depth 2.
  - Hard: depth 4, alpha-beta pruning, move ordering (captures/promotions first) for pruning efficiency.
- **Execution**: run after player move via `setTimeout` (e.g. 250ms) to allow render; set `aiThinking` flag to lock input. (Synchronous search is acceptable at these depths; if slow, chunking can be added, but not required.)
- AI promotion choice: queen.

## 5. Rendering & UI
- `render()` derives full UI from `state` (board pieces, highlights, turn/status, captured, history, controls disabled states).
- Board orientation: player's color at bottom (flip ranks/files mapping when playing Black).
- Input handler: click square -> select / move / deselect; validate against `state.legalMoves`.
- Promotion: when human pawn reaches last rank, pause move completion and show modal; resume with chosen piece.
- Undo: calls `undoMove` twice (AI + player) when applicable; re-render.

## 6. Key Edge Cases
- Castling blocked by check, through-check, or into-check; rook/king moved.
- En passant only valid immediately; captured pawn is not on destination square.
- Promotion on capture.
- Pinned pieces cannot move illegally.
- No legal moves => mate or stalemate.
- Player as Black: AI moves first; undo behavior per spec.

## 7. Verification Strategy
- Manual playthrough against `tasks.md` checklist (covers all special moves and end states).
- Quick console sanity during dev: no errors, AI returns legal move.
- Optional debug helper (dev-only, not required): perft/count moves for initial position sanity (not shipped as feature).

# Chess Game — Technical Plan

Implements `specs.md`. Spec is authoritative; this plan describes how.

## 1. Stack & Structure
- Vanilla HTML/CSS/JS, no packages, no build step.
- Files:
  - `index.html` — markup: board, status, controls (mode/side/difficulty/new game/undo when applicable), move history, captured pieces, promotion modal, game-over modal.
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
  endingScreenDismissed: false,       // Change Settings dismisses modal without unlocking board
  config: {
    mode: 'ai' | 'two-player',
    playerColor: 'w'|'b',             // used only in Human vs AI
    difficulty: 'easy'|'medium'|'hard' // used only in Human vs AI
  },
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

## 4. AI (Human vs AI only)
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
- `render()` derives full UI from `state` (board pieces, highlights, turn/status, captured, history, controls disabled states, game-over screen).
- **Board orientation:**
  - Human vs AI: player's color at bottom (flip ranks/files mapping when playing Black).
  - 2 Player: `flipped = state.turn === 'b'`; rotate rendered view 180° after every committed move so side to move is at bottom.
  - Actual `f`, `r` passed to `handleSquareClick` remain board coordinates; view mapping only changes rendering.
- Input handler: click square -> select / move / deselect; validate against `state.legalMoves`.
  - Human vs AI: `if (mode==='ai' && state.turn !== playerColor) return;`
  - 2 Player: no `playerColor` restriction; side to move selects/moves own pieces.
- Promotion: when human pawn reaches last rank, pause move completion and show modal; resume with chosen piece; in 2 Player promo icons use moving piece color.
- **Undo:** Human vs AI uses currently implemented full-turn restore (plus pre-existing working-copy changes); called only in `mode==='ai'`; re-render. **`undo()` returns immediately in `mode==='two-player'`.**
- **Undo UI:** `undoBtn.hidden = mode==='two-player'`; `undoBtn.disabled` retains existing empty/history/AI checks in Human vs AI; no undo button on ending screen in 2 Player.
- **AI-only controls:** **Play as** + **Difficulty** hidden/disabled in 2 Player; **Game mode** always available. **Side** change starts new game with updated `playerColor`; **Difficulty** change starts new game with updated difficulty; **Game mode** change starts new game. Preserve pre-existing `difficultySelect` working-copy change calling `newGame()`.
- **Game mode markup:** `mode-select`, value `ai` = **Human vs AI**, `two-player` = **2 Player**; read into `config.mode`.
- **Status:** current turn/check; checkmate winner; stalemate draw; checkmate `youWin` only in Human vs AI; in 2 Player show winning color only; no AI wording in 2 Player; no personalized `playerColor` win test in 2 Player.
- **Fullscreen layout:** `body.board-fullscreen` applied for gameplay/start; `.page` no max-width/padding; `.header`, `.footer` hidden; `.layout` full viewport; `.board-panel` fixed inset full viewport, centered, no border radius; `.board-wrap` square `width:min(...)`; `.board` `aspect-ratio:1/1`, not stretched; `.side-panel` fixed scrollable overlay; responsive at 320px/mobile/desktop; no Fullscreen API.
- **Visuals:** vintage dark wood procedural background; warmer panels/borders; inset board shadow; accent/square/highlight preservation; contrast checks; no external assets.

## 6. Sound
- `playMoveSound()` synthesizes a short wooden knock with Web Audio: filtered noise + exponential decay; ~60–90 ms; modest gain; no external audio; no dependencies.
- Reusable lazy `AudioContext` (`window.AudioContext || window.webkitAudioContext`); no-op if unavailable.
- `ctx.resume()` on committed move and first `pointerdown`/`keydown`; `.catch(()=>{})`; never throw console noise.
- `source`, `filter`, `gain` created per move; `stop()`; disconnect `onended`; no accumulating nodes.
- `finalizeAfterMove()` calls `playMoveSound()` exactly once per committed ply before `evaluateGameEnd()`.
- **Do not call sound inside `applyMove`, `getPseudoMoves`, `getLegalMoves`, `getAllLegalMoves`, `minimax`, `pickAiMove`, `undoMove`, `render`, or `renderBoard`.**
- Trigger for legal normal/capture/castle/en-passant/promotion/check/checkmate/stalemate-triggering moves; Human vs AI player + AI; both human sides in 2 Player.
- No sound on illegal attempts, selection, render, undo, invalid state, or separate game-over; triggering move still sounds; Play Again doesn't replay.

## 7. Game-Over Ending Screen
- **Markup:** `game-over-modal` reusing `.modal-overlay.hidden`, `.modal`, `.modal-title`, `.modal-sub`, `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-row`; `role="dialog"`, `aria-modal="true"`, `aria-labelledby="game-over-title"`, `aria-describedby="game-over-result"`.
- **Show iff** `state.gameOver && !state.endingScreenDismissed`; trigger on checkmate + stalemate; not while ongoing; no repeated reopening after render.
- **Title:** `Game Over`.
- **Result:** checkmate `Checkmate — White wins` / `Checkmate — Black wins`; stalemate `Stalemate — Draw`; no checkmate winner for stalemate; no extra game-over type in scope.
- `renderGameOver()` called from `render()`; update result text; hidden class `.hidden`.
- **Focus:** on hidden→shown focus `play-again-btn`; no refocus on unrelated renders; operable keyboard/mouse/touch; no emojis.
- **`play-again-btn`:** `newGame()`; current mode/side/difficulty unchanged; standard initial board; White first; AI opens only Human vs AI + player Black; no prior history/captured/last-move; no sound replay.
- **`change-settings-btn`:** `state.endingScreenDismissed = true`; `render()`; `modeSelect.focus()`; no `undoMove`, no board reset, no game unlock; `Play Again` + `Change Settings` only in 2 Player.
- Settings event handlers call `newGame()` when values change; `modeSelect.change`, `sideSelect.change`, `difficultySelect.change`, `newGameBtn`, `playAgainBtn`; `changeSettingsBtn` uses above.
- `newGame()` clears AI timer; closes promotion; `endingScreenDismissed=false`; `gameOver=null`; resets all; `render()`; `maybeTriggerAi()` no-op in 2 Player.
- `undo()` in Human vs AI sets `gameOver=null`, `endingScreenDismissed=false`, clears selection, renders, closes modal; not available in 2 Player.
- Change Settings target can be `mode-select`; hidden/disabled AI-only fields don't hide **Game mode**.

## 8. Key Edge Cases
- Castling blocked by check, through-check, or into-check; rook/king moved.
- En passant only valid immediately; captured pawn is not on destination square.
- Promotion on capture.
- Pinned pieces cannot move illegally.
- No legal moves => mate or stalemate; ending screen.
- Player as Black: AI moves first; undo behavior per spec.
- Player as Black + Play Again / Change Settings preserves current side when restarting/opening.
- **2 Player + game-over + no-undo + per-turn flip + rendering mapping + promotion color + checkmate/stalemate winner text + fullscreen overlays + AI timer cancel + no accidental `undo()` calls.**
- Browser autoplay requires user gesture; no-op safely.
- CSS `100vh` mobile issues; test landscape; no requirement for separate panel toggle unless testing shows blocked moves; if added, scope update.
- **Pre-existing dirty working tree:** preserve uncommitted `script.js` changes; inspect `git diff`; no checkout/restore/reset; no unrelated cleanup; no commits.

## 9. Verification Strategy
- `node --check script.js` if Node available.
- `git diff --check`; `git diff`; `git status`; confirm intended files + preserved pre-existing changes.
- Browser console during normal play both modes all difficulties promotion undo in AI no undo in 2P fullscreen sound; no console errors.
- Manual playthrough `tasks.md`, including new ending-screen + 2-player + sound + fullscreen + responsive checks.
- Confirm deferred items unchanged; no online multiplayer/accounts/persistence/timers; no draws by repetition/50-move/insufficient; no AI in 2P.

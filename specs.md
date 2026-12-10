# Chess Game — Specs

Source of truth for behavior. Implementation must match this spec. Any behavior change updates this file first.

## 1. Overview
- Browser-based chess game (open `index.html`, no build/deps).
- Mode: Human vs AI.
- Stack: vanilla HTML, CSS, JavaScript; Unicode chess pieces.
- Location: `sdd game/` (`index.html`, `styles.css`, `script.js`).

## 2. Goals
- Play a complete, rules-correct local chess game against an AI opponent.
- Clear UI that shows legal moves, game state, and history.

## 3. User Stories / Acceptance Criteria

### 3.1 New Game
- On load, a new game is ready with pieces in standard initial positions.
- Controls: **New Game** button resets board/state.
- Controls: side selector (**Play as White / Black**) and difficulty selector (**Easy / Medium / Hard**). Changing either starts a new game (with confirmation not required).
- White moves first. If player chooses Black, AI makes the opening move.

### 3.2 Board & Turn Display
- 8x8 board with correct light/dark squares and file/rank coordinates (a-h, 1-8) oriented to the player's side.
- Status banner shows: current turn ("White to move" / "Black to move"), "AI thinking…" during AI turn, check warning ("White is in check"), and game result.
- Captured pieces displayed for both sides.
- Move history list in algebraic-style notation (minimum: piece + destination, e.g. `e4`, `Nf3`, `O-O`, `exd5`, `e8=Q`; include `+`/`#` when applicable).

### 3.3 Select & Move
- Player clicks/taps own piece to select it. Selected square is highlighted.
- Legal destination squares are highlighted (distinct style for empty vs capture). Only legal moves are shown.
- Clicking a legal destination moves the piece. Clicking another own piece switches selection. Clicking elsewhere/selected piece deselects.
- Illegal moves are impossible (no state change).
- Input is ignored while AI is thinking or when game is over (except New Game / settings).

### 3.4 AI Opponent
- AI plays the opposite color automatically after the player's move.
- AI move is applied after a short visible delay (<= 500ms) so the move is perceivable; UI remains responsive.
- Difficulty:
  - **Easy**: chooses uniformly at random from legal moves.
  - **Medium**: minimax search, depth 2 plies, material evaluation.
  - **Hard**: minimax search, depth 4 plies, alpha-beta pruning, material + piece-square table evaluation.
- AI must never make an illegal move. If no legal moves exist, game ends per rules.

### 3.5 Rules (Legal Move Generation)
- Standard piece movement: king (1 square any direction), queen, rook, bishop, knight (L-shape, may jump), pawn (forward 1; forward 2 from start; captures diagonally).
- A move is legal only if it does not leave the mover's own king in check.
- **Castling**: allowed only when neither king nor rook has moved, squares between are empty, king is not in check, and king does not pass through or end on an attacked square. Support both kingside (`O-O`) and queenside (`O-O-O`) for both colors.
- **En passant**: available only immediately on the move after an opponent pawn advances two squares and lands adjacent; capture removes the passed pawn. Right expires if not used immediately.
- **Promotion**: when a pawn reaches the last rank, it must promote. Human chooses Queen/Rook/Bishop/Knight via UI prompt/modal. AI auto-promotes (Queen unless clearly inferior; default Queen).
- **Check**: king under attack; status indicates check.
- **Checkmate**: side to move is in check and has no legal moves. Game ends; winner displayed.
- **Stalemate**: side to move is not in check and has no legal moves. Game ends as draw.

### 3.6 History & Undo
- Move history records each move in order.
- **Undo** reverts the last full turn (player move + AI response) when playing vs AI, restoring board, turn, castling/en-passant rights, captured pieces, and history. If only an AI opening move exists (player is Black, no player move yet), Undo is disabled/no-op. Undo is disabled when history is empty.

### 3.7 End Game
- On checkmate/stalemate, show result message and disable moves. New Game remains available.
- Draw by threefold repetition, 50-move rule, and insufficient material: **deferred** (not required in v1); engine may still end by stalemate/checkmate.

## 4. UI / UX Requirements
- Responsive layout usable on desktop and mobile widths (>= 320px).
- Visual states: selected piece, legal move, capture move, last move, king in check.
- Promotion chooser is keyboard/mouse/touch operable.
- No console errors during normal play.
- Accessible basics: buttons have labels, board squares are focusable/clickable with clear contrast, status updates visible.

## 5. Non-Goals (v1)
- Online multiplayer, accounts, persistence/cloud save.
- Timers/clocks, ratings.
- Opening book, endgame tablebases.
- 3-fold repetition / 50-move automatic draw / insufficient-material draw.

## 6. Definition of Done
- All acceptance criteria in sections 3-4 pass.
- Manual verification checklist in `tasks.md` passes.
- Known limitations limited to Non-Goals/Deferred items.

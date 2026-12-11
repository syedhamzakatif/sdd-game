# Chess Game — Specs

Source of truth for behavior. Implementation must match this spec. Any behavior change updates this file first.

## 1. Overview
- Browser-based chess game (open `index.html`, no build/deps).
- Modes: Human vs AI and local shared-screen **2 Player**.
- Stack: vanilla HTML, CSS, JavaScript; Unicode chess pieces.
- Location: `sdd game/` (`index.html`, `styles.css`, `script.js`).

## 2. Goals
- Play a complete, rules-correct local chess game against an AI opponent or another human.
- Clear UI that shows legal moves, game state, and history.
- Clear game-over ending screen for checkmate and stalemate.
- Synthesized sound on moves; vintage dark wood styling; full-viewport board.

## 3. User Stories / Acceptance Criteria

### 3.1 New Game
- On load, a new game is ready with pieces in standard initial positions.
- Controls: **New Game** button resets board/state.
- Controls: **Game mode** selector (**Human vs AI** / **2 Player**). Changing it starts a new game (with confirmation not required).
- **Human vs AI mode:** side selector (**Play as White / Black**) and difficulty selector (**Easy / Medium / Hard**). Changing either starts a new game (with confirmation not required).
- **Play as** and **Difficulty** are hidden/disabled in 2 Player mode.
- White moves first.
  - **Human vs AI:** if player chooses Black, AI makes the opening move.
  - **2 Player:** both sides are human on one shared screen; no AI moves; either side may make its legal moves on its turn; both human players use promotion choice; no undo.

### 3.2 Board & Turn Display
- 8x8 board with correct light/dark squares and file/rank coordinates (a-h, 1-8).
- **Human vs AI orientation:** player's color at bottom.
- **2 Player orientation:** flip board 180° after every committed move so the side to move is at the bottom.
- Status banner shows: current turn ("White to move" / "Black to move"), "AI thinking…" during AI turn in Human vs AI, check warning, and game result.
- Captured pieces displayed for both sides.
- Move history list in algebraic-style notation (minimum: piece + destination, e.g. `e4`, `Nf3`, `O-O`, `exd5`, `e8=Q`; include `+`/`#` when applicable).
- When a game starts, use a full-viewport board layout: board area covers full screen; square board sized to fit; header/footer hidden; side panels overlaid and scrollable; no browser Fullscreen API.

### 3.3 Select & Move
- Player clicks/taps own piece to select it. Selected square is highlighted.
- Legal destination squares are highlighted (distinct style for empty vs capture). Only legal moves are shown.
- Clicking a legal destination moves the piece. Clicking another own piece switches selection. Clicking elsewhere/selected piece deselects.
- Illegal moves are impossible (no state change).
- In 2 Player, the human controlling the side to move selects and moves pieces of that color; no `playerColor` restriction applies.
- Input is ignored while AI is thinking or when game is over (except New Game / settings).

### 3.4 AI Opponent
- **Human vs AI only.** AI plays the opposite color automatically after the player's move.
- In 2 Player mode, no AI move is triggered.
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
- Move history records each move in order for both players.
- **Undo exists only in Human vs AI.** It reverts the last full turn (player move + AI response), restoring board, turn, castling/en-passant rights, captured pieces, and history. If only an AI opening move exists (player is Black, no player move yet), Undo is disabled/no-op. Undo is disabled when history is empty.
- **No undo in 2 Player.** Undo control is hidden/removed in 2 Player; `undo()` is a no-op; no undo action is offered on the ending screen.

### 3.7 End Game
- On checkmate/stalemate, show **Game Over ending screen**, disable moves, preserve final board behind it.
- Ending screen style: modal overlay.
- Content: title `Game Over`; reason; checkmate winner (`Checkmate — White wins` / `Checkmate — Black wins`) or `Stalemate — Draw`.
- Result accuracy for both modes; checkmate winner shown; stalemate `winner=null`; no checkmate winner shown for stalemate; no personalized “you won” requirement in 2 Player.
- **Play Again** restarts immediately with unchanged current mode/side/difficulty.
- **Change Settings** closes only the ending screen and focuses **Game mode**; board remains locked until settings change or a new game starts.
- Changing **Game mode**, **Play as** (Human vs AI), or **Difficulty** as applicable starts a new game with updated settings; existing **New Game** also restarts.
- Board remains locked after **Change Settings** unless a setting change starts a new game or Play Again/New Game is chosen.
- **No Undo in 2 Player**; **Play Again** + **Change Settings** only on ending screen in 2 Player. Human vs AI undo rules remain unchanged; no undo action is added to ending-screen buttons.
- New Game remains available.
- Ending screen keyboard/mouse/touch operable; focus moves to **Play Again** on open; labelled dialog; no click-outside dismissal; **Change Settings** is explicit dismissal.
- Draw by threefold repetition, 50-move rule, and insufficient material: **deferred** (not required in v1); engine may still end by stalemate/checkmate.

## 4. UI / UX Requirements
- Responsive layout usable on desktop and mobile widths (>= 320px); no horizontal overflow; usable touch targets.
- Full-viewport board layout when playing; square board remains square, sized to fit, not stretched; final board remains visible dimmed behind ending screen.
- **Background:** vintage dark wood, procedural CSS/SVG, no external image/font/dependency; harmonize panels/borders; preserve contrast; board square colors unchanged.
- **Minor visual polish only:** inset board border/shadow, panel border contrast, accent preservation, scrollable side panel, clear focus; no piece replacement or unrelated redesign.
- **Sound:** synthesized knock/chime on every committed move; no external audio; no spoken voice; no recorded clip; no mute toggle in scope.
  - Trigger on normal, capture, castle, en passant, promotion, check, checkmate, stalemate-triggering moves; player + AI + both human sides; all moves in 2 Player.
  - Exactly one sound per committed ply; no sound on invalid clicks, selection, rendering, undo, page load; no sound from minimax; opening ending screen triggers nothing extra; **Play Again** doesn’t replay.
  - Triggering piece-move sound on mating/drawing move; no separate game-over sound.
  - Synthesized knock, roughly 60–90 ms, filtered noise + exponential decay, modest volume; no accumulating audio nodes.
  - Browser autoplay: audio unlocks after first user gesture; silently no-op if Web Audio unavailable or not yet unlocked; no console noise.
- Visual states: selected piece, legal move, capture move, last move, king in check.
- Promotion chooser is keyboard/mouse/touch operable.
- No console errors during normal play.
- Accessible basics: buttons have labels, board squares are focusable/clickable with clear contrast, status updates visible.

## 5. Non-Goals (v1)
- Online multiplayer, accounts, persistence/cloud save. **Local shared-screen 2 Player is in scope.**
- No player names, spectator features, online matchmaking, per-player accounts.
- Timers/clocks, ratings.
- Opening book, endgame tablebases.
- 3-fold repetition / 50-move automatic draw / insufficient-material draw.
- No undo in 2 Player.
- No extra game-over sound, mute toggle, screenshot/view-board toggle, or separate menu route in this change.

## 6. Definition of Done
- All acceptance criteria in sections 3-4 pass.
- Manual verification checklist in `tasks.md` passes.
- Known limitations limited to Non-Goals/Deferred items.

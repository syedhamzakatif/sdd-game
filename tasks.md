# Chess Game — Tasks

Execution checklist. Complete in order. Mark `[x]` when done with verification noted.
Spec: `specs.md` | Plan: `plan.md`

## Phase 0 — Spec & Setup
- [ ] **T0.1 Confirm specs** — `specs.md`, `plan.md`, `tasks.md`, `agents.md` reviewed and accepted.
  - Done when: user confirms "go/build" with defaults or specified changes.
  - Verify: defaults recorded (Human vs AI, side select, Easy/Medium/Hard, full rules; 3-fold/50-move deferred).

- [ ] **T0.2 Scaffold project** — create `index.html`, `styles.css`, `script.js`.
  - Done when: opening `index.html` shows board container, controls, status area, history panel.
  - Verify: page loads with no console errors.

## Phase 1 — Board & Rendering
- [ ] **T1.1 Initial state & board render** — model initial position and render 8x8 board with Unicode pieces.
  - Done when: all 32 pieces in correct starting squares; coordinates visible.
  - Verify: visual match to standard chess starting position (white bottom when playing White).

- [ ] **T1.2 Controls & layout** — side selector, difficulty selector, New Game, Undo, status banner, captured-pieces areas, move history panel.
  - Done when: controls visible and wired (state resets on New Game/side/difficulty change).
  - Verify: responsive at narrow width (>=320px) without overlap/broken layout.

## Phase 2 — Rules Engine
- [ ] **T2.1 Move generation (pseudo)** — generate moves per piece type (pawn, knight, bishop, rook, queen, king).
  - Done when: each piece produces correct movement/capture targets on empty/occupied board.
  - Verify: spot-check knight jumps, sliding blockers, pawn double-step/captures.

- [ ] **T2.2 Check detection & legal filtering** — detect attacked squares; filter out moves leaving own king in check.
  - Done when: `getLegalMoves` excludes pinned/illegal king moves.
  - Verify: pinned piece cannot move to expose king; king cannot move into check.

- [ ] **T2.3 Selection & move UI** — click to select own piece, highlight legal moves/captures, click to move, deselect/switch.
  - Done when: only legal moves are playable; turn alternates.
  - Verify: illegal destination click does nothing; capture removes piece.

- [ ] **T2.4 Special moves** — castling, en passant, promotion.
  - Done when: all three work per spec.
  - Verify: kingside+queenside castle both colors; castle blocked when in/through/into check or rook/king moved; en passant only immediately after double pawn push; promotion modal offers Q/R/B/N and applies choice (including promotion capture).

- [ ] **T2.5 Game end states** — check, checkmate, stalemate detection; status display; lock input.
  - Done when: correct result shown and no moves possible after end.
  - Verify: check shows warning; simple checkmate (e.g. scholar's/fool's or constructed) detected; stalemate position detected as draw.

## Phase 3 — History & Undo
- [ ] **T3.1 Move history** — record and display moves (SAN-like, incl. O-O, captures, promotion, +/#).
  - Done when: history list updates each move.
  - Verify: move list matches played sequence.

- [ ] **T3.2 Undo** — restore previous full turn (player+AI) including castling/en-passant/captured/history.
  - Done when: Undo returns to prior position accurately.
  - Verify: undo after capture restores captured piece; undo restores castling right; undo at game start / after AI-only opening move behaves per spec.

## Phase 4 — AI
- [ ] **T4.1 AI move integration** — AI selects and plays legal move for its color; "AI thinking…" state; input lock.
  - Done when: AI responds after every player move when game not over.
  - Verify: AI never plays illegal move; UI remains responsive.

- [ ] **T4.2 Difficulty levels** — Easy random; Medium minimax depth 2; Hard minimax depth 4 + alpha-beta + piece-square eval.
  - Done when: selector changes behavior.
  - Verify: Easy makes varied moves; Hard avoids obvious blunders (e.g. hanging queen) in common positions; Hard responds within ~2s on normal positions.

- [ ] **T4.3 Side selection** — player can play White or Black; AI opens when player is Black.
  - Done when: board orientation and first move match selection.
  - Verify: start as Black => AI moves White first automatically.

## Phase 5 — Polish & Verification
- [ ] **T5.1 UX polish** — last-move highlight, check highlight, clear end-game message, disabled states.
  - Done when: all visual states from spec present.
  - Verify: last move, selected, legal, capture, check states visually distinct.

- [ ] **T5.2 Manual spec verification** — run full checklist.
  - Done when: all items below pass.
  - Verify:
    - [ ] Start position correct
    - [ ] Legal moves only (pinned piece blocked)
    - [ ] Castling allowed when legal
    - [ ] Castling blocked in/through/into check
    - [ ] En passant works and expires
    - [ ] Promotion choice works (Q/R/B/N)
    - [ ] Checkmate detected
    - [ ] Stalemate detected
    - [ ] AI makes legal move at all difficulties
    - [ ] Undo restores state correctly
    - [ ] New game resets fully
    - [ ] No console errors in normal play

## Notes / Deferred
- 3-fold repetition, 50-move rule, insufficient-material draw: deferred (v2).
- No clocks/online persistence.
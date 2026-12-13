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

## Phase 6 — 2 Player + Presentation + Ending Screen

### 6.1 Spec-first updates
- [ ] **P0.1 Specify** 2 Player, no undo in 2 Player, fixed 2 Player orientation (White at bottom), synthesized move sound, vintage dark wood, fullscreen board, minor visuals, Game Over ending screen, Play Again + Change Settings; update `specs.md`, `plan.md`, `agents.md`; no contradictions. Verify deferred items unchanged.

### 6.2 Two-player mode
- [ ] **P1.1 Mode selector** add `mode-select`: Human vs AI (`ai`) / 2 Player (`two-player`); changing mode starts new game. Verify markup label, initial Human vs AI, no console errors.
- [ ] **P1.2 State/config** add `config.mode='ai'|'two-player'`; preserve `playerColor`, `difficulty`, `gameOver`, `endingScreenDismissed`; reset fully on `newGame`. Verify standard position + White first.
- [ ] **P1.3 Input** in 2 Player remove `playerColor` restriction; either color may move own pieces on `state.turn`; still enforce `gameOver`, `aiThinking`, `pendingPromotion`, `legalMoves`, correct side, no illegal moves. Verify White then Black then White; wrong-color/illegal clicks no-op.
- [ ] **P1.4 AI disabled** `maybeTriggerAi()` returns in 2 Player; no AI move/timer/`aiThinking`; Human vs AI unchanged. Verify no AI response in 2 Player; AI responds in Human vs AI after player move; AI opens when player Black.
- [ ] **P1.5 AI-only settings** hide/disable **Play as** + **Difficulty** in 2 Player; keep **Game mode** + **New Game**; **Play as** + **Difficulty** start new game in Human vs AI. Verify reachable controls; no accidental 2P reads.
- [ ] **P1.6 No undo in 2 Player** hide `undo-btn`; `undo()` returns immediately; no ending-screen undo; no hidden key path; no `undoMove` calls. Verify no undo for either player incl game over; Human vs AI undo regression passes incl captures/castling/en-passant/promotion/AI-opening.
- [ ] **P1.7 Fixed orientation** `flipped = false` in 2 Player; board stays fixed with White at the bottom and does not rotate between plies. Verify coordinates, selected, legal/capture, last-move, check, checkmate, promotion, click mapping, black/white orientation; Human vs AI orientation unchanged.
- [ ] **P1.8 Status** no AI wording in 2 Player; checkmate `Checkmate — White wins` / `Checkmate — Black wins`; stalemate `Stalemate — Draw`; check + turn correct; no `playerColor` checkmate test in 2 Player. Verify both winners + draw + check + game over lock.
- [ ] **P1.9 Full-rules 2 Player** castling kingside+queenside both colors; castle blocked; en passant available + expires; promotion Q/R/B/N incl capture for both; captures restore not relevant; checkmate; stalemate; history; captured pieces; notation. Verify no rules changes accidentally introduced.

### 6.3 Synthesized move sound
- [ ] **S1 Sound** `playMoveSound()` short synthesized knock ~60–90ms filtered noise + exponential decay; modest volume; no external audio; no dependency; graceful no-op if Web Audio unavailable.
- [ ] **S2 Trigger** `finalizeAfterMove()` calls `playMoveSound()` exactly once per committed ply. Verify legal normal/capture/castle/en-passant/promotion/check/checkmate/stalemate-triggering moves; Human vs AI player + AI; both human sides 2 Player.
- [ ] **S3 No minimax sound** no calls in `applyMove`, move generation, legal filtering, `minimax`, `pickAiMove`, render, `undoMove`. Verify Hard doesn't flood sounds; no sound on illegal/selection/invalid/undo/page load; no separate game-over; triggering move still sounds.
- [ ] **S4 Audio startup** lazy reusable `AudioContext`; `resume()` on move + first user gesture; `.catch(()=>{})`; no thrown console noise; source/filter/gain per move; `stop`; disconnect `onended`. Verify first move after click; AI after user trigger; browser autoplay limitations don't create console errors.
- [ ] **S5 Play Again** doesn't replay old sounds; only future committed plies trigger.

### 6.4 Vintage dark wood + fullscreen + visuals
- [ ] **V1 Background** procedural vintage dark wood replacing current body gradient; no external image; no new dependency; harmonized panels `--panel`, `--panel-2`, `--bg`, `--bg-warm`, `--line`, borders/shadows; preserve `--ink`, `--muted`, `--accent`, board square colors. Verify contrast + final screenshot if browser available.
- [ ] **V2 Fullscreen body** `board-fullscreen` applied on game start; no Fullscreen API.
- [ ] **V3 Fullscreen layout** `.page` no max-width/padding; `.header`, `.footer` hidden; `.layout` full viewport; `.board-panel` fixed inset 0, full width/height, centered, border-radius 0; `.board-wrap` square `width:min(...)`, `max-width` overridden; `.board` `aspect-ratio:1/1`, not stretched/cropped incorrectly; `.status-bar`, `.hint`, coordinates unaffected.
- [ ] **V4 Side panel** fixed scrollable overlay; New Game / Undo (Human vs AI) / mode / side / difficulty reachable; captured + history scroll; nothing blocks moves if testing; z-index ordering panel vs ending modal.
- [ ] **V5 Minor polish** inset board border/shadow, panel border contrast, accent preservation, focus outlines, touch targets; no piece replacement; no unrelated redesign.
- [ ] **V6 Responsive** desktop + mobile portrait + mobile landscape + 320px; no horizontal overflow; no clipped pieces/coordinates; board square sized to fit; promotion + ending modals constrained + scrollable; touch works. Verify if browser available.

### 6.5 Game Over ending screen
- [ ] **E1 Markup** `game-over-modal`, `game-over-title`, `game-over-result`, `play-again-btn`, `change-settings-btn`; reuse modal/button classes; `hidden`; `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`; initial hidden. Verify no console errors.
- [ ] **E2 Trigger** show on checkmate + stalemate in both modes; hidden while ongoing; no repeated reopening on render; preserve final board dimmed; disable moves; no promotion conflict; no separate game-over type.
- [ ] **E3 Checkmate result** title `Game Over`; `Checkmate — White wins` / `Checkmate — Black wins`; match `state.gameOver.winner`; no personalized win requirement in 2 Player.
- [ ] **E4 Stalemate result** title `Game Over`; `Stalemate — Draw`; `winner=null`; no checkmate winner.
- [ ] **E5 Play Again** `newGame()` current mode/side/difficulty; no history/captured/last-move; standard start; White first; AI opens only Human vs AI + player Black; no sound replay; fullscreen remains; no undo in 2 Player.
- [ ] **E6 Change Settings** `state.endingScreenDismissed=true`; render; `modeSelect.focus()`; close ending screen only; no `undoMove`; no board reset; no unlock; board remains locked. Verify no accidental `endingScreenDismissed` reopening.
- [ ] **E7 Settings changes** `mode-select`, `side-select`, `difficulty-select`, New Game, Play Again start/reset correctly; Game mode + Play as + Difficulty + New Game reachable; changing available setting starts new game with updated value. Verify 2P disabled AI-only fields don't block Game mode.
- [ ] **E8 Focus / keyboard / touch** initial focus **Play Again**; Tab reaches **Play Again** + **Change Settings**; Enter/Space; `aria`; no click-outside dismissal; no Escape requirement; focus after Change Settings = **Game mode**; mobile usable.
- [ ] **E9 Undo lifecycle** Human vs AI Undo closes/removes ending screen + restores game; `endingScreenDismissed` reset; **no undo in 2 Player**; Change Settings doesn't undo.
- [ ] **E10 Sound** triggering move sound once; ending-screen render no extra; Play Again no replay.

### 6.6 Final verification
- [ ] **VERIFY.1 Syntax** `node --check script.js` if Node available; `git diff --check`.
- [ ] **VERIFY.2 Preserve baseline** `git diff`; `git status`; confirm pre-existing uncommitted `script.js` changes (`undo()` rework + `difficultySelect` `newGame()`) remain; only intended files changed; no commits.
- [ ] **VERIFY.3 Regression + scope** run Phase 0–5 + Phase 6; no console errors; no external deps; no online multiplayer/accounts/persistence/timers; no AI in 2 Player; no undo in 2 Player; no extra sound; no extra ending type; deferred items unchanged.
- [ ] **VERIFY.4 Handoff** status; spec delta; verification evidence; not checked items; risks/open questions.

## Notes / Deferred
- 3-fold repetition, 50-move rule, insufficient-material draw: deferred (v2).
- No clocks/online persistence.
- No undo in 2 Player; local shared-screen 2 Player only; no online multiplayer; no player names.
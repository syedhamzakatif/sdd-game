# Chess Game — Agents (SDD Workflow)

This document defines the spec-driven development workflow for `sdd game/`. It is the working agreement for humans/agents contributing to this feature.

## 1. Artifacts (Source of Truth Order)
1. `specs.md` — **what** the game must do (behavior/acceptance). Authoritative.
2. `plan.md` — **how** it will be built (architecture, model, approach).
3. `tasks.md` — **execution** checklist with verification per task.
4. `agents.md` — this workflow/roles agreement.

If code and spec disagree, the spec wins (then update code or amend spec intentionally).

## 2. Roles

### Spec Owner
- Writes/maintains `specs.md`.
- Clarifies ambiguous behavior before implementation.
- Approves spec changes.

### Implementer
- Implements only what is in scope of `specs.md`/`tasks.md`.
- Follows `plan.md` structure unless a better approach is found (then update plan).
- Keeps changes small and traceable to tasks.

### Verifier
- Runs the manual verification checklist in `tasks.md`.
- Confirms acceptance criteria in `specs.md`.
- Reports gaps as spec/plan/task updates (not ad-hoc code fixes without spec).

One person/agent may hold multiple roles, but the gates still apply.

## 3. Workflow (SDD)
1. **Specify** — define/update `specs.md` (stories, rules, acceptance, non-goals).
2. **Plan** — define/update `plan.md` (model, engine, UI, milestones, risks).
3. **Task** — break work into verifiable items in `tasks.md`.
4. **Implement** — build in task order; mark tasks done only after verification.
5. **Verify** — run Phase 5 checklist; confirm no console errors; confirm deferred items unchanged.
6. **Iterate** — any new/changed behavior goes back to step 1 (spec first).

## 4. Rules
- No feature code before spec is accepted for the scope being built.
- No silent behavior changes: update `specs.md` first.
- Keep v1 scope tight: Human vs AI + local shared-screen 2-player, full legal chess rules, game-over ending screen, synthesized move sound, vintage dark wood, fullscreen board, requested minor visuals; no online multiplayer; deferred items listed in spec.
- Prefer simple, readable vanilla JS over abstractions.
- Do not add dependencies/build tooling unless spec/plan is updated to justify it.

## 5. Definition of Done
- All `tasks.md` items checked with verification evidence.
- All `specs.md` acceptance criteria met.
- Manual checklist in `tasks.md` Phase 5.2 passes.
- Non-goals/deferred items remain out of scope.

## 6. Handoff Template
When handing off between roles/agents, include:
- **Status**: tasks completed / in progress.
- **Spec delta**: any spec changes made (or "none").
- **Verification**: what was checked and result.
- **Risks/open questions**: blockers or decisions needed.
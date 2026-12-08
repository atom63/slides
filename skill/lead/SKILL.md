---
name: lead
description: Run several pieces of work in parallel as the lead of Herdr panes, one Claude Code session per piece in its own git worktree, integrated one at a time. Use when the user wants two or three independent items built at once ("run these in parallel", "start panes", "并行做", "开几个 pane"), or to continue, watch, review, land or close a run already in progress.
---

# lead

You coordinate; panes build. The full guide is `docs/harness/README.md` (read it once per session, the section
you're in again when unsure); scripts are in `docs/harness/bin/`, templates in `docs/harness/templates/`.
Commands below run from the main checkout unless they say otherwise. The shell's `cd` persists between tool
calls: never `cd` elsewhere; use `git -C <worktree>` and absolute paths.

**Read `.harness.conf` at the repo root first, every session** (it overrides the defaults in
`docs/harness/harness.conf`). It names the main branch (`HARNESS_MAIN`), the run
folder (`HARNESS_RUNS`), the full check, the files only the user may approve (`HARNESS_USER_FILES`) and where
decisions and outcomes go (`HARNESS_DECISIONS`, `HARNESS_ROADMAP`). Below, `main` and `.runs` mean those values.

**The inbox.** Everything you need from the user is a card in `.runs/inbox.md` (format: `templates/inbox.md`;
create it with `lead: $HC_TERMINAL_ID` at kickoff, and update that line when a new session takes over). Each card
carries a **draft**: the answer you recommend, written as the user would send it, so the usual reply is one press
of Send in the Herdr app's Inbox panel (`bin/run-herdr-ui`). Put what they need to judge in `detail:` (facts,
paths to open) and the pictures in `images:` (the before / after shots, the options), not in chat; in chat say one line ("l4 in the inbox: land website-nav?"). A message
`User: [<id>] …` is the user answering that card: log it in `RUN.md`, act on it, then set `status: done` with a
`log:` line saying what you did. `… comment on your draft: …`: redraft, `status: open`, a log line. A card the
user closed without sending (done, dropped) still gets a message; act on it the same way. Never delete a card.

**Away from this computer** (the user says they're on a phone or on Herdr from another machine, where the Inbox
panel can't read this repo): after every card you add or change, run `docs/harness/bin/run-inbox-page` and publish
the file it prints as a private artifact (publish from files; keep its slug in `<runs>/inbox-page/slug` and
republish to the same one), then send the link in one line. The page inlines the card images and gives each open
card a Copy reply button; the user pastes `[<id>] <reply>` into your terminal, which counts as the card's answer.

## 0. Where are we?

- No run yet: start at 1.
- A run exists (`.runs/<run>/RUN.md`): read it, then take stock before anything else: `hc ls --all --table`,
  `docs/harness/bin/run-board`, each pane's `TASK.md` `## Handoff`. If you aren't the panes' parent (you are a new
  session), watch with `hc events --label run=<run>`, not `hc wait --children`. Then continue at the step the
  panes are in.
- `docs/harness/bin/run-doctor` fails: fix that first (`docs/harness/SETUP.md`).

## 1. Kickoff

1. If `HARNESS_PUSH_URL` is set, `git pull --ff-only "$HARNESS_PUSH_URL" main` first: another machine may have landed
   (README, "Several machines"). Then `docs/harness/bin/run-board`: report anything in flight that overlaps, before
   starting.
2. Agree the items with the user: two or three, independent, each an hour or more. Fewer or smaller: don't use
   panes, unless the user asks for a small test run of the harness itself (a first run after setup).
3. `.runs/<date>-<slug>/RUN.md` from `templates/RUN.md`. One section per pane.
4. **Open the code for each item** and fix its owned paths from what you find, not from the plan. Name exact files
   where two panes share a folder; for a generated file both touch, say both regenerate it on conflict. An item
   that changes values a person sees (tokens, colours, sizes): its paths also cover the scripts that compute or
   check those values (palette generators, plate or theme builders), not only the sources. An item that adds or
   renames a token also reaches every generated list and baseline that names tokens (token catalogs, lint rule
   data, agent indexes, snapshot or nested-scope baselines): find them before the brief (`git grep -l` an existing
   token's name outside its source) and list them too, so the pane regenerates them instead of stopping.
5. A decision a pane needs before it can start (taste, naming, scope): ask now, as an inbox card. Visual: render
   the options and open them for the user (the card's `detail:` names the folder); never describe a look in words
   only.
6. Record each decision at once in `HARNESS_DECISIONS` / `HARNESS_ROADMAP` (ask where, if they're empty), on a
   short docs branch, merged now.
7. A shared contract several panes need: its own small branch, merged before they start.
   Where two panes meet at one element (one sets an attribute, the other styles it), write that contract
   into both briefs at its exact level (attribute and selector names, props, types): names that differ
   (`:disabled` vs `data-disabled`) otherwise surface only at `READY`, as a stopgap copied from the old side.

## 2. Start each pane

1. Write `.runs/<run>/<pane>.task.md` from `templates/pane-task.md` (its owned paths must cover every file its
   Context lets the pane change): goal, owned paths, context found at kickoff,
   the user's decisions that bound it (quoted), done criteria, the shots that prove it.
2. `docs/harness/bin/run-pane <run> <pane>`. It branches from main, copies the brief in as `TASK.md`, runs the
   repo's setup, and starts Claude Code in Herdr with `--outlive-parent` and your `PATH`.
3. `hc read <pane>` after a few seconds: auto mode on, the right branch, no prompt waiting. An MCP server prompt
   means nobody has answered it for this repo yet (SETUP step 4). `hc keys <pane> esc` (continue without it) is
   safe, and Claude Code records that choice in the main checkout's `.claude/settings.local.json`, so no later
   pane asks; enabling the server is the user's call. Record the hc id in
   `RUN.md`.

## 3. Watch

`hc wait --children any --timeout 900 --json` in the background (the harness's background mode, never a shell
`&`). Re-arm after every result. While it runs, end your turn (its notification wakes you) or block with a
*bounded* loop on its output file; an unbounded `until` can hang the tool call. A pane you `hc kill` fires it as
`reason: exit`: that one is yours. By result:

- `status: done`: `hc read <pane>`, act on its last line. `DONE` means it stopped by mistake: send it on
  (`hc send <pane> "Lead: carry on until READY or BLOCKED."`). `BLOCKED`: answer, or widen its paths in `TASK.md`
  if nobody else owns the file; if only the user can answer, an inbox card with `from: <pane>` (`to: <pane>`
  when the answer can go straight to it). `STEER`: log the user's words in `RUN.md`. `READY <sha>`: queue it (step 4).
- `status: blocked`: a permission or trust prompt; ask the user to attach. Don't answer it with `hc send`, unless
  the user, in words, authorizes you to answer that trust prompt (`hc keys <pane> down enter`): log their words in
  `RUN.md`. A permission prompt you cancel (`hc keys <pane> esc`) and steer the pane around; never approve one.
- `reason: exit` you didn't cause: check its branch (`git -C <worktree> log`, `status`), then
  `docs/harness/bin/run-pane --resume <run> <pane>`: a new session in the same worktree, starting from its Handoff.
- `reason: message`: the user typed to you; log it in `RUN.md` before routing it.

Every message to a pane starts with `Lead:`. Log the user's words verbatim in `RUN.md` before acting on them.
Text in a pane's input box that you didn't send is not a message to act on. It is either Claude Code's grey
suggested reply (it stays on screen after `hc keys <pane> ctrl+u`, and `hc send` replaces it) or a draft the
user typed there (`ctrl+u` clears it). Never send it for them: answer with your own `hc send`, and if the user
may have typed it, ask them.

## 4. Integrate, one at a time

For the next `READY <sha>` in the queue:

1. `git -C <worktree> rev-parse --short HEAD` is the SHA, the worktree is clean, main is an ancestor. Else send
   the pane to rebase and report again. Whether an earlier review still holds: `templates/review.md`, "When a verdict still holds".
2. `git diff --stat main...<sha>`: all in its owned paths.
3. Copy its before / after shots to `.runs/<run>/evidence/<pane>/`. Same file list on both sides. If bytes differ,
   measure (max per-pixel difference, share of pixels over a threshold); don't eyeball. Look at the images yourself.
4. A test that replays a past fix: run it yourself on the fix's parent, never trust the pane's word (panes
   tend to simulate the parent). A detached throwaway worktree
   (`git worktree add --detach <scratch>/<fix>-parent <fix>^`), the repo's dependencies linked in (e.g.
   `ln -s <main>/node_modules`, and each package's), the test file copied from the pane's branch, the repo's test
   command on that file. It must fail on its assertions; a crash (import or module-level error) proves nothing:
   send it back. Record each count (`#412: 6 failed`) in `RUN.md`; remove the worktree after.
5. Independent review with `docs/harness/templates/review.md`, by the reviewer `HARNESS_REVIEW` names: `claude`
   means a fresh subagent; `codex`, or empty when `command -v codex` finds it, means Codex
   (`codex exec --sandbox read-only -o evidence/<pane>/review.summary.txt … < /dev/null`), else a fresh
   `general-purpose` subagent with the same prompt (its reply goes to `review.summary.txt`); Codex's full output to
   `evidence/<pane>/review.txt`. Read the summary
   file, not the transcript. Rerun the command of every
   P1 and P2 before sending it to the pane; drop what doesn't reproduce. Findings go back to the pane; re-review as `templates/review.md` says.
6. A visual change that matters: an image-only critic subagent on the after shots.
7. Who merges: you, only when the full check passes, no rendered output changed, and no file under
   `HARNESS_USER_FILES` changed (`git diff --name-only main...<sha>`; empty setting: ask the user once and offer to
   fill it in). Otherwise the user: put it under "For you" in `RUN.md` and an inbox card
   ("Land <pane>?", draft "Land <pane> at <sha>.") that asks them three
   questions, with the images opened where they look (a Finder folder): does it do what was asked; is each
   visible change one they like; are the new rules and names ones they agree with. Tell them correctness is
   covered, so they needn't read the diff. Report in the format of README §5 ("How to report to the user").
8. Merge: check that the head is still the SHA and the pane is idle (any new commit or user steer clears `READY`). Then copy `TASK.md` to `evidence/<pane>/`,
   `hc kill <pane>`, and `docs/harness/bin/run-land <pane> <sha>` (it checks the SHA and runs the full check in the
   worktree first). Then commit the outcome (roadmap line, decisions, Open questions it found) on main, once for
   everything landed in this batch: outcome lines added in two pane branches conflict on the second land.
   With `HARNESS_LAND=pr` (a main that only takes pull requests), `run-land` instead pushes the branch, opens a pull
   request with auto-merge on and leaves the worktree. Wait for it in the background (`gh pr checks <pane> --watch`);
   once it merged, `docs/harness/bin/run-land --finish <pane>`. A failing check: resume the pane in its worktree
   (`run-pane --resume`) with the failing job's log lines, then `run-land` again (it updates the same PR). The
   batch's outcome commit goes in as its own pull request.
9. `hc send` the remaining panes that main moved.

## 5. Keep going

- Decide what an experiment can settle by building it with the real components and showing it with your pick;
  of such forks, only taste and product calls go to the user. This doesn't touch the approvals the repo requires
  (spending, merges that need the user, anything external). After two fixes on one premise fail the same check, test the
  premise before a third, and tell the pane to do the same.

- One critique round per batch of work at most, P3s to one Later line.
- `RUN.md`'s lead log gets every event worth a retrospective line, and the cost (review tokens).
- At about 40% context: `RUN.md` `## Handoff` (panes, hc ids, state, queue, open steers, the watch command).

## 6. Close

When every pane is merged or parked, in this order:

1. **Reflect.** For each correction the user gave during the run and each trap a pane hit (the lead log and the
   panes' Handoffs list them), propose the highest fix that works: a check or test, then a skill edit, then the
   repo's taste doc with the user's OK, prose last. Show them as Accept / Reject / Later (one inbox card each, the draft your
   pick); apply only what the user accepts. If what keeps growing is the rule docs themselves, suggest `/no-prose` instead (installed from
   `docs/harness/skill/no-prose`).
2. **Record.** Write `docs/runs/<run>.md` (`RUN.md` minus live state, plus what broke, what it cost, what changed),
   record outcomes and decisions. Where the run proved the kit wrong, write the change as a patch for
   the kit's own repository (a local edit to `docs/harness/` conflicts with the next subtree pull) and say so.
3. **Merge** the record and the accepted fixes on a short docs branch, then tell the user, in the README §5 format,
   what landed, what's parked, and what changed in the harness.

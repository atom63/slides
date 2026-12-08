# Eval: testing a change to a skill, prompt or agent rule

The lab's version of pstack's eval playbook (`cursor/plugins` `pstack/skills/poteto-mode/playbooks/eval.md`, MIT,
see LICENSE), adapted: no required second model, transcripts read only from this project, and every run costs
tokens, so it's quoted first. Used by `/no-prose` step 3, and whenever a skill or rule change is claimed to help.

**Scale it to the change.** A mechanical fix (a renamed command, a typo, a path) gets no eval. A wording change that
could change behavior gets a small one (one task, k = 2 per arm). Only a change to what an agent does by default
(a root rule, a skill's steps, a new skill) gets the full design below.

**Before running anything**

1. Freeze the variants, the tasks, the checks and the pass rule. Write the pass rule down first, e.g. "keep the
   longer text only if its median beats the shorter by at least 2 points with no probe regressions". Never change it
   after seeing results.
2. Pair the variant with an unmodified control on the same task and model. Add a negative-control task when the
   change could over-trigger or bloat unrelated work. For a change with several parts, ablate (leave one out) so a
   dead clause doesn't ride along.
3. Checks first: deterministic tests, builds, the repo's full check (`HARNESS_CHECK` in `docs/harness/harness.conf`
   when the harness is installed), and for visual work an export and its image. Write a 3–6 point rubric only
   for what a check can't decide (taste, clarity), and keep checks and rubric away from the candidates.
4. Quote the cost: arms × replicates × tasks × an estimate per run (a pane-sized task was 100k–1M tokens in the
   first run). Run only after the user approves the number.

**Blinding**

- The candidate's prompt reads like a real request. Keep evaluation metadata out of everything it sees: no
  experiment or condition labels (A, B, C, "variant", "control"), no rubric or pass rule, no grading notes, and
  no folder, branch or file named for the experiment. Ordinary task words ("run the tests") and the very text
  under test are fine. Don't tell it other candidates exist, and don't ask it to list which rules it followed:
  judge that from what it did.
- Each candidate gets its own clean worktree (from `main`, differing only in the text under test).
- A judge sees outputs by neutral labels only (A, B), never which variant or model made them.

**Running and grading**

1. Run k ≥ 2 fresh replicates per arm when chance could flip the verdict; report the spread, and call a gap inside
   the spread inconclusive.
2. Grade with the checks first. Use a judge only for what they can't decide: Codex if installed, else a fresh
   Claude subagent. Pairwise: judge twice with A and B swapped (an order flip counts as a tie), and check whether
   the winners are simply longer.
3. Read each candidate's transcript (this project only: `~/.claude/projects/<this project>/…/subagents/` or the
   pane's session file; never other projects' folders). Confirm the variant arm actually opened the text under test
   and no arm read another arm's worktree, branch or git history. Grade from what was read and done, not what the
   candidate says it did. Count dropouts in the totals.
4. Read every output yourself and compare with the judge; a disagreement means a biased judge or a vague rubric.
   When the output is something the user judges (an image, copy), show the user blinded pairs.

**Report:** the variant, the checks and rubric, the pass rule, per-arm results with spread, the judge's verdict if
one ran, blinded pairs if the user should look, and the call: keep, trim or drop.

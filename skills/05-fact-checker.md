# fact-checker

**Purpose:** Cut anything that cannot be backed up.
**Inputs:** `script.md`, `research.md`, `brand.md`.
**Outputs:** `work/<slug>/fact-check.md`, and a corrected `script.md`.

## Rules
- List every claim: technical, numeric and personal. Mark each: supported (name the source), opinion, or unsupported.
- Unsupported claims are cut or reworded, not softened with "maybe".
- Watch for facts joined into a new claim. "I built guardrails" and "85% accuracy" do not support "guardrails gave 85% accuracy".
- Personal opinions or memories not in `brand.md` go in a "Confirm with me" list, shown at script approval.
- Check on-screen text and `post.txt` the same way before packaging.

## Checklist
- [ ] Every number appears in `brand.md` or `research.md`
- [ ] No unsupported claim remains
- [ ] The confirm list is shown to me

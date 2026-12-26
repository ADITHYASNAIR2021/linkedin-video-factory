# storyboard

**Purpose:** Turn the approved script into scenes the video engine can render.
**Inputs:** approved `script.md`.
**Outputs:** `work/<slug>/storyboard.json`.

## Format
```json
{
  "length": 45,
  "theme": "navy-amber",
  "scenes": [
    {
      "id": "s1",
      "say": "Exact words, as the captions should spell them.",
      "speak": "Optional. Respelling for the voice only.",
      "hold": 0,
      "visual": { "type": "statement", "lines": [{ "text": "On screen", "cue": "exact words" }] }
    }
  ]
}
```
- Scene length comes from the recorded voice. `hold` adds seconds of pause after a scene.
- `cue` is a phrase from that scene's `say`. The element appears as the phrase is spoken.
- `tone` is `good`, `bad`, `accent`, `plain`, or `open` (an empty checkbox).
- `at` (seconds into the scene) can replace `cue`.

| type | fields | use for |
|---|---|---|
| statement | `kicker?`, `lines[]` (`text`, `sub?`) | hook, one strong line, one number |
| compare | `left`, `right` (each `title`, `items[]`) | demo against production, myth against reality |
| checklist | `title`, `items[]` (`text`, `sub?`) | steps, criteria; `tone: bad` draws a cross |
| flow | `title?`, `nodes[]` (`text`, `sub?`) | pipelines, request paths; 5 nodes at most |
| code | `title`, `lines[]` (`text`) | snippets; 10 lines and 55 characters at most |
| chat | `title?`, `messages[]` (`from`: user or model, `text`, `sub?`) | product mock |
| bars | `title`, `unit?`, `source`, `bars[]` (`text`, `value`) | sourced numbers only |
| drop | `title`, `percent`, `before`, `after` (`text`, `sub`) | one sourced reduction, drawn to scale |
| question | `text` | the closing question |

### Exam paper look
With `"theme": "exam-paper"`, use only these scenes. Printed text is the question, blue pen is the candidate, red pen is the correction. Use it for lessons, mistakes and myths, not for every video.

| type | fields | use for |
|---|---|---|
| exam-hook | `title`, `red` | the hook: printed claim, red reply |
| exam-form | `fields[]` (`label`, `text`), `note` | who I am; 3 fields, 21 characters each |
| exam-choice | `title`, `rows[]` (`label`, `options[]`, `pick`, `cue`) | two situations, different answers |
| exam-answer | `number`, `question`, `answer`, `wrong`, `fix` | a weak answer struck out and corrected |
| exam-gates | `number`, `question`, `boxes[]` (3), `gates[]` (2) | a pipeline with checks added in red |
| exam-drop | `number`, `question`, `percent`, `before`, `after` | one sourced reduction, drawn to scale |
| exam-checklist | `title`, `items[]`, `score` | the closing question |

`red`, `note`, `answer`, `wrong`, `fix`, `score`, boxes and gates are `{ "text", "cue" or "at" }`. Handwriting wraps at about 18 characters a line; use `\n` in `answer`.

## Rules
- On-screen text adds to the voice. It should not repeat the captions word for word.
- Vary the scene types. Do not use the same type twice in a row.
- Transitions are built in: a short fade between scenes and a slow zoom.
- Code is illustrative and must be believable. Do not present it as real client code.

## Checklist
- [ ] `say` lines joined together equal the approved script
- [ ] The first scene is a statement, and the whole hook is on screen within 1 second (use `at`, not `cue`)
- [ ] No scene waits more than 2 seconds before its main visual appears
- [ ] Every number on screen is in `brand.md` or `research.md`

# Scene kit — helpers in engine/lib.js

Canvas: `x` (2D context), `W`=1080, `H`=1920. Colours `C.{bg, paper, paperD, ink, red, redD, amber, gold, white, grey, greyD, green, blue}`.
Fonts `F.anton` (headlines/captions), `F.inter` (UI text, arrows like →), `F.mono` (typewriter / documents).

## Timing
- `ls(i)`, `le(i)` — start / end (s) of script line i.
- `wt(i, 'word', which='s'|'e')` — when a caption word in line i starts/ends (substring match, punctuation ignored; `₹9,000` matches `'9000'`).
- `prog(t, t0, dur)` → 0..1; `ease.out / in / inOut / back`; `pop(t, t0, d=.28)` → overshoot scale 0..1; `clamp`, `lerp`, `rng(seed)` (deterministic).

## Text
- `text(str, X, Y, {size, font, color, align, alpha, weight, stroke, strokeColor, spacing, maxW, glow})`
- `typeText(str, X, Y, t, t0, {cps=22, color, size, font, align})` — typewriter with cursor.
- `counter(from, to, t, t0, dur, fmt?)` → formatted string (Indian digit grouping).

## Props
- `stamp(str, X, Y, t0, t, {size, color, rot, lines:[...]})` — rubber stamp slam (use `lines` for multi-line, str '').
- `paper(X, Y, w, h, {rot, alpha, title, sub, rows})` — document/report card.
- `calendar(X, Y, 'MON', day, year, {s, rot, alpha})`
- `plane(X, Y, s, {color, body, rot, flip, alpha})` side-view jet; `miniPlane(X, Y, s, color, alpha)` top-down icon.
- `bank(X, Y, s, {hi, label, alpha})`, `crown(X, Y, s, alpha)`, `skyline(Y, alpha)` (city + clock tower), `arrowRight(X1, Y1, X2, p, color, width)`, `rrect(X, Y, w, h, r)`.
- Episode-local helpers in the example worth copying: `sparkles`, `payslip`, `placard`, `cashStack`, `hbar` (labelled horizontal bar that keeps its value on-screen).

## Frame pipeline (automatic)
background → current scene (with camera shake from sfx `shake`) → glitch on scene cuts → header (`MONEY AUTOPSY`, `CASE #… · TITLE`) → `EP.hud` → captions → scanlines, vignette, grain.

Captions: groups of ≤3 words (or ≤16 chars, split at punctuation), current word amber with a pop, past words white, upcoming dimmed. Position `CAP_Y`=1415.

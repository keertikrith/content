---
name: side-reel
description: Make a "Money Autopsy" faceless finance Reel/Short (1080x1920 MP4) from a topic - fact-checked script, HTML-canvas animation, word-by-word captions, ElevenLabs voice sync, sound design. Use when the user types /side-reel, gives a Money Autopsy topic, or sends an Edmund MP3 for an episode.
---

# /side-reel — Money Autopsy reel pipeline

Makes one true-crime-style finance reel for the faceless channel: an Indian money scandal or
collapse, told in ~60–85 seconds by one narrator (ElevenLabs voice **Edmund – Dark Mystery
Documentary**), with animated case-file visuals and word-by-word captions. Everything renders
in this workspace with headless Chrome + Playwright + ffmpeg + numpy. No paid tools except the
user's ElevenLabs plan.

Input is a topic ("Yes Bank", "Byju's") or nothing (then propose 3 cases from
`references/episode-log.md` ideas, avoiding ones already done). Output is two deliveries:
a **preview** (no voice) plus the voice script, then — after the user sends the MP3 — the **final MP4**.

## 0. Set up (every new chat)

The skill folder may be read-only. Copy it into the working directory first:

```bash
cp -r <this skill's folder> ./reelkit && cd reelkit
python3 engine/sfx.py            # builds the sound library once (engine/sfx/*.wav)
```
Check tools: `which ffmpeg google-chrome`, `python3 -c "import playwright, numpy, scipy"`.

## 1. Pick the case and check the log

Read `references/episode-log.md`. Use the next case number. Never repeat a case, and vary the
opening hook and scene structure from the last few episodes (YouTube demonetises
"mass-produced and repetitious" content).

Prefer cases with settled facts (court verdicts, regulator orders, official statements).
For anything still in court: use "accused", "allegedly", "says"; give both sides; never call
an unconvicted person a fraudster; leave out unproven allegations entirely.

## 2. Research first, with sources

Web-search every date, number and claim before writing. Keep a source URL for each one in
`script.json → sources`. If a claim can't be sourced, cut it. Check the person's current
status (still abroad? convicted? settled?) with a fresh search — it changes.

## 3. Write the episode

Create `episodes/ma<N>-<slug>/` with two files. Copy the structure of
`examples/ma4-kingfisher/` exactly.

**script.json** — `lines: [{say, cap}]`, plus `title`, `voice`, `sources`.
- 12–15 lines, ~130–150 words total. Line 1 is the hook (must work in the first 2 seconds);
  last line is `Cause of death: …` (the series' signature ending).
- `say` = what ElevenLabs reads: numbers written as words ("twenty sixteen", "nine thousand
  crore rupees", "S B I"), optional tags like `[serious]` `[whispers]`, `...` for a dramatic pause.
- `cap` = on-screen caption: same words, but numerals and ₹ ("2016", "₹9,000 crore").
  Keep the words the same as `say` apart from number formatting — timing is spread by word.

**episode.js** — `const EP = { caseNo, title, hud(t), scenes:[...], sfx() }`.
- One scene function per script line: `(t, i) => { ... }` (t = absolute seconds, i = line index).
- Time every visual beat to a spoken word with `wt(i, 'word')` (start) or `wt(i,'word','e')`
  (end); line start/end are `ls(i)` / `le(i)`. Never hard-code seconds — the same file must
  work for the estimated timing and the real voice.
- `hud(t)` normally: `ecg(t, 300, ls(LAST) + 0.4)` (heartbeat that flatlines on the last line).
- `sfx()` returns `[{n, t, v, shake?}]` with n from: impact, stamp, whoosh, key, pop, beep,
  flatline, jet, coin, riser, heart. `shake` adds camera shake. Copy the example's pattern
  (heartbeat every 1.1 s, whoosh at each scene cut, keys for typed text, stamp on reveals).
- Layout zones on the 1080×1920 canvas: header 140–240, ECG 300, scene art 380–1260,
  captions at y=1415 (keep art out of 1330–1500), nothing important below 1550 (app UI).
- The end of the last scene shows `FOLLOW FOR CASE #<next>` at `CAP_Y` after `le(LAST)+0.45`.
- Draw people only as silhouettes; no real logos or brand liveries; no photos.

Helpers available from `engine/lib.js` are listed in `references/scene-kit.md`.

## 4. Preview, check, fix

```bash
python3 reel.py preview episodes/ma<N>-<slug>     # estimated timing → *_PREVIEW_no-voice.mp4
python3 reel.py check   episodes/ma<N>-<slug>     # check.jpg: last moment of every line
```
Read `check.jpg` and fix overlaps, clipped text, text off-screen, empty scenes. For a closer
look at specific moments: `python3 engine/render.py <ep> <ep>/timing.json sheet.jpg --frames 4.5,12,30`.

## 5. Review (separate pass, before sending anything)

Re-read the script and every on-screen text/number as a sceptical fact-checker, against the
sources — not from memory:
- every number, date, name and "first/only/biggest" claim matches a source;
- disputed amounts show who says what (see the Kingfisher "WHO IS RIGHT?" bars);
- nothing defamatory about anyone not convicted;
- not too similar to the last episodes in the log.
Fix or cut anything that fails. If something can't be fixed, stop and tell the user.

## 6. Send the preview + voice script

Send the preview MP4. Then give the ElevenLabs script (`python3 reel.py vo <ep>`) in a code
block with these instructions: voice **Edmund**, paste as **one generation**, **each line on
its own row** (the sync needs the pauses between lines), send back the MP3.

## 7. Final

```bash
cp <uploaded mp3> episodes/ma<N>-<slug>/voice.mp3
python3 reel.py final episodes/ma<N>-<slug> episodes/ma<N>-<slug>/voice.mp3
```
`sync.py` finds the pauses and assigns them to lines. Verify before rendering: every line
should start after a real pause (≥ ~0.4 s) and the chunk count per line should match its
punctuation. If it says it found too few chunks, ask the user to regenerate with clearer
line breaks. If a line is in the wrong voice or missing, ask for a regeneration of that line.

Then run `reel.py check` (or targeted frames on key words) to confirm stamps land on their
words, and send `*_FINAL.mp4`.

Final file must be: 9:16, H.264 + AAC, under 90 s (Instagram Reels tab limit) and under
100 MB. If it runs over ~85 s, offer to tighten pauses rather than cut facts.

## 8. Post copy

With the final video, give:
- Instagram caption: 1-line hook, 2–3 lines of context, "Sources:" with 2–3 short source
  names, a question to drive comments, 5–8 hashtags.
- YouTube Shorts title (< 60 characters) and the same description.
- Reminder: the voice is AI-generated, so switch on Instagram's AI label and YouTube's
  altered/synthetic content disclosure when posting.

Then add the episode to `references/episode-log.md` in the working copy and tell the user to
update the saved skill's log if they want it remembered.

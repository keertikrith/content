#!/usr/bin/env python3
"""Make timing.json (line + word times) for an episode.

  Estimate (for the silent preview):   sync.py script.json timing.json
  From the real voiceover MP3:         sync.py script.json timing.json --audio vo.mp3

Captions come from each line's "cap". Line boundaries come from the pauses in the
voice (ffmpeg silencedetect); words inside a line are spread by spoken length.
The voice is placed LEAD seconds into the video by mix.py, so all times include LEAD.
"""
import argparse, json, re, subprocess

LEAD, TAIL = 0.35, 2.4


def weight(w):
    letters = len(re.sub(r'[^A-Za-z]', '', w))
    digits = len(re.sub(r'[^0-9]', '', w))
    return max(1.0, letters + digits * 3.2 + (3 if '₹' in w else 0)) + 1.2


def place_words(words, segs):
    """Spread words over the speech segments of one line (gaps are skipped)."""
    ws = [weight(w) for w in words]
    tot, speech = sum(ws), sum(e - s for s, e in segs)

    def at(frac):
        rest = frac * speech
        for s, e in segs:
            if rest <= (e - s) + 1e-9:
                return s + rest
            rest -= e - s
        return segs[-1][1]

    out, acc = [], 0.0
    for w, wg in zip(words, ws):
        s = at(acc / tot); acc += wg; e = at(acc / tot)
        out.append({'w': w, 's': round(s, 3), 'e': round(e, 3)})
    return out


def estimate(lines, rate=15.5):
    t, res = LEAD, []
    for L in lines:
        words = L['cap'].split()
        segs, cur = [], t
        chunk = []
        for k, w in enumerate(words):  # small pauses after punctuation
            chunk.append(w)
            if re.search(r'[.,…:;—]$', w) and k < len(words) - 1:
                d = sum(weight(c) for c in chunk) / rate
                segs.append((cur, cur + d)); cur += d + 0.22; chunk = []
        if chunk:
            d = sum(weight(c) for c in chunk) / rate
            segs.append((cur, cur + d)); cur += d
        res.append((segs, words)); t = cur + 0.55
    return res


def speech_segments(audio, noise='-34dB', mind=0.15):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', audio, '-af',
                        f'silencedetect=noise={noise}:d={mind}', '-f', 'null', '-'],
                       capture_output=True, text=True)
    log = r.stderr
    h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log).groups()
    dur = int(h) * 3600 + int(m) * 60 + float(s)
    starts = [float(v) for v in re.findall(r'silence_start: ([\d.]+)', log)]
    ends = [float(v) for v in re.findall(r'silence_end: ([\d.]+)', log)]
    segs, cur = [], 0.0
    for i, s0 in enumerate(starts):
        if s0 - cur > 0.06:
            segs.append((cur, s0))
        cur = ends[i] if i < len(ends) else dur
    if dur - cur > 0.06:
        segs.append((cur, dur))
    return [(a, b) for a, b in segs if b - a >= 0.1]  # drop clicks / encoder blips


def group(segs, lines):
    """Split speech segments into len(lines) contiguous groups (dynamic programming):
    each group's speech length should match the line's expected length, and line
    breaks should sit on long pauses."""
    n, m = len(lines), len(segs)
    lw = [sum(weight(w) for w in L['cap'].split()) for L in lines]
    total = sum(e - s for s, e in segs)
    exp = [total * w / sum(lw) for w in lw]
    sp = [0.0]
    for s, e in segs:
        sp.append(sp[-1] + e - s)
    gap = [segs[j + 1][0] - segs[j][1] for j in range(m - 1)] + [0]
    INF = float('inf')
    best = [[INF] * (m + 1) for _ in range(n + 1)]
    back = [[0] * (m + 1) for _ in range(n + 1)]
    best[0][0] = 0
    for k in range(1, n + 1):
        for j in range(k, m + 1):
            for i in range(k - 1, j):
                if best[k - 1][i] == INF:
                    continue
                d = sp[j] - sp[i]
                c = ((d - exp[k - 1]) / exp[k - 1]) ** 2 - (1.6 * gap[j - 1] if k < n else 0)
                if best[k - 1][i] + c < best[k][j]:
                    best[k][j], back[k][j] = best[k - 1][i] + c, i
    if best[n][m] == INF:
        raise SystemExit(f'Only {m} speech chunks found for {n} lines — '
                         'regenerate with each line on its own (clear pauses).')
    cuts, j = [], m
    for k in range(n, 0, -1):
        i = back[k][j]; cuts.append((i, j)); j = i
    return [segs[i:j] for i, j in reversed(cuts)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('script'); ap.add_argument('out'); ap.add_argument('--audio')
    a = ap.parse_args()
    lines = json.load(open(a.script))['lines']
    if a.audio:
        segs = [(s + LEAD, e + LEAD) for s, e in speech_segments(a.audio)]
        groups = group(segs, lines)
        per_line = [(g, L['cap'].split()) for g, L in zip(groups, lines)]
    else:
        per_line = estimate(lines)
    out = {'source': 'audio' if a.audio else 'estimate', 'lines': []}
    for (segs, words), L in zip(per_line, lines):
        ws = place_words(words, segs)
        out['lines'].append({'text': L['cap'], 'start': ws[0]['s'], 'end': ws[-1]['e'], 'words': ws})
    out['dur'] = round(out['lines'][-1]['end'] + TAIL, 3)
    json.dump(out, open(a.out, 'w'), indent=1)
    print(f"{out['source']}: {len(lines)} lines, {out['dur']:.1f}s")


if __name__ == '__main__':
    main()

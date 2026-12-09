#!/usr/bin/env python3
"""Mix voice + sound effects + a dark music bed, and put them on the silent video.

  mix.py silent.mp4 silent.sfx.json out.mp4 [--vo voice.mp3]

Without --vo you get a sound-design-only preview. Loudness is normalised to -14 LUFS
(Instagram/YouTube target). Music bed is synthesised here, so it is royalty-free.
"""
import argparse, json, pathlib, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
SFX = pathlib.Path(__file__).resolve().parent / 'sfx'
LEAD = 0.35


def load(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def bed(dur):
    t = np.arange(int(SR * dur)) / SR
    pad = sum(a * np.sin(2 * np.pi * f * t + p) for a, f, p in [(1, 55, 0), (.6, 82.4, 1), (.35, 110, 2), (.15, 164.8, .5)])
    pad *= 0.6 + 0.4 * np.sin(2 * np.pi * t / 7.5) ** 2
    rs = np.random.default_rng(3)
    air = sosfilt(butter(2, [200, 900], 'band', fs=SR, output='sos'), rs.uniform(-1, 1, len(t))) * 0.5
    pulse = np.zeros_like(t)
    hit = np.sin(2 * np.pi * np.cumsum(np.linspace(65, 40, int(SR * .4))) / SR) * np.exp(-np.arange(int(SR * .4)) / SR * 9)
    for s in np.arange(0.4, dur, 2.2):
        i = int(s * SR); pulse[i:i + len(hit)] += hit[:len(pulse) - i]
    sig = pad / 2.1 + air + pulse * 0.8
    fade = np.minimum(1, np.minimum(t / 1.0, (dur - t) / 1.5))
    return sig * fade


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video'); ap.add_argument('sfxjson'); ap.add_argument('out'); ap.add_argument('--vo')
    a = ap.parse_args()
    info = json.load(open(a.sfxjson)); dur = info['dur']
    mix = np.zeros(int(SR * dur) + SR)
    b = bed(dur); mix[:len(b)] += b * (0.10 if a.vo else 0.16)
    cache = {}
    for e in info['sfx']:
        if e['n'] not in cache:
            cache[e['n']] = load(SFX / f"{e['n']}.wav")
        s = cache[e['n']]; i = int(max(0, e['t']) * SR); j = min(len(mix), i + len(s))
        mix[i:j] += s[:j - i] * e.get('v', .5) * (0.55 if a.vo else 0.8)
    if a.vo:
        v = load(a.vo); i = int(LEAD * SR); j = min(len(mix), i + len(v)); mix[i:j] += v[:j - i] * 1.0
    mix = mix[:int(SR * dur)]
    mix /= max(1e-9, np.max(np.abs(mix))) / 0.95
    tmp = pathlib.Path(tempfile.mkdtemp()) / 'mix.wav'
    wavfile.write(tmp, SR, (mix * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', a.video, '-i', str(tmp), '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '44100', '-c:a', 'aac', '-b:a', '192k',
                    '-shortest', '-movflags', '+faststart', a.out], check=True)
    print('mixed', a.out)


if __name__ == '__main__':
    main()

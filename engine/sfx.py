#!/usr/bin/env python3
"""Synthesise the channel's own sound-effect library (no licences needed).
Writes engine/sfx/*.wav (44.1 kHz mono). Run once."""
import pathlib
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
OUT = pathlib.Path(__file__).resolve().parent / 'sfx'
rs = np.random.default_rng(7)


def t_(d): return np.arange(int(SR * d)) / SR
def noise(d): return rs.uniform(-1, 1, int(SR * d))
def lp(sig, f): return sosfilt(butter(4, f, 'low', fs=SR, output='sos'), sig)
def hp(sig, f): return sosfilt(butter(4, f, 'high', fs=SR, output='sos'), sig)
def bp(sig, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), sig)


def sweep(f0, f1, d, curve=3):
    t = t_(d); f = f1 + (f0 - f1) * np.exp(-curve * t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def save(name, sig):
    sig = sig / (np.max(np.abs(sig)) + 1e-9) * 0.9
    wavfile.write(OUT / f'{name}.wav', SR, (sig * 32767).astype(np.int16))


def main():
    OUT.mkdir(exist_ok=True)
    t = t_(0.9)
    boom = sweep(130, 38, 0.9) * np.exp(-t * 5)
    crack = np.pad(lp(noise(0.09), 2500) * np.exp(-t_(0.09) * 40), (0, len(t) - int(SR * .09)))
    save('impact', boom + 0.7 * crack)

    t = t_(0.35)
    thud = sweep(160, 70, 0.35) * np.exp(-t * 14)
    snap = np.pad(hp(noise(0.03), 1800) * np.exp(-t_(0.03) * 120), (0, len(t) - int(SR * .03)))
    save('stamp', thud + 0.8 * snap)

    d = 0.6; t = t_(d); n = noise(d); env = np.sin(np.pi * t / d) ** 2
    lo = lp(n, 900) * (1 - t / d) + hp(lp(n, 4000), 1200) * (t / d)
    save('whoosh', lo * env)

    t = t_(0.06)
    click = hp(noise(0.06), 2500) * np.exp(-t * 160) + 0.6 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 90)
    save('key', click)

    t = t_(0.12); save('pop', sweep(500, 950, 0.12, 2) * np.exp(-t * 22))
    t = t_(0.13); save('beep', np.sin(2 * np.pi * 1000 * t) * np.minimum(1, (0.13 - t) * 60) * np.minimum(1, t * 300))
    t = t_(2.6); save('flatline', np.sin(2 * np.pi * 1000 * t) * np.minimum(1, (2.6 - t) * 2) * np.minimum(1, t * 300))

    d = 1.8; t = t_(d); n = noise(d)
    jet = bp(n, 300, 2500) * 0.6 + 0.3 * np.sin(2 * np.pi * np.cumsum(900 + 500 * t / d) / SR)
    save('jet', jet * np.sin(np.pi * t / d) ** 1.5)

    t = t_(0.3)
    save('coin', (np.sin(2 * np.pi * 2093 * t) + 0.7 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 16))

    d = 1.3; t = t_(d)
    save('riser', (hp(noise(d), 800) * 0.5 + 0.5 * sweep(200, 900, d, -1)) * (t / d) ** 2)

    t = t_(0.5); save('heart', (sweep(70, 45, 0.5) * np.exp(-t * 18)) + np.roll(sweep(70, 45, 0.5) * np.exp(-t * 18), int(SR * .17)) * .7)
    print('sfx ->', OUT)


if __name__ == '__main__':
    main()

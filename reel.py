#!/usr/bin/env python3
"""One-command wrapper for the reel pipeline.

  reel.py preview episodes/<slug>             silent-voice preview (estimated timing, SFX + music bed)
  reel.py final   episodes/<slug> voice.mp3   sync to the real voice, render, mix -> FINAL mp4
  reel.py check   episodes/<slug>             contact sheet of each line's last moment
  reel.py vo      episodes/<slug>             print the ElevenLabs script (one line per row)

An episode folder holds script.json (lines: say / cap, sources) and episode.js (scenes + sfx).
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent
ENG = ROOT / 'engine'


def run(*a):
    subprocess.run([sys.executable, *map(str, a)], check=True)


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd, ep = sys.argv[1], pathlib.Path(sys.argv[2]).resolve()
    slug = ep.name
    if not (ENG / 'sfx' / 'impact.wav').exists():
        run(ENG / 'sfx.py')
    if cmd == 'vo':
        print('\n'.join(l['say'] for l in json.load(open(ep / 'script.json'))['lines']))
    elif cmd == 'preview':
        run(ENG / 'sync.py', ep / 'script.json', ep / 'timing.json')
        run(ENG / 'render.py', ep, ep / 'timing.json', ep / 'out_silent.mp4')
        run(ENG / 'mix.py', ep / 'out_silent.mp4', ep / 'out_silent.sfx.json', ep / f'{slug}_PREVIEW_no-voice.mp4')
    elif cmd == 'final':
        vo = pathlib.Path(sys.argv[3]).resolve()
        run(ENG / 'sync.py', ep / 'script.json', ep / 'timing.json', '--audio', vo)
        run(ENG / 'render.py', ep, ep / 'timing.json', ep / 'out_silent.mp4')
        run(ENG / 'mix.py', ep / 'out_silent.mp4', ep / 'out_silent.sfx.json', ep / f'{slug}_FINAL.mp4', '--vo', vo)
    elif cmd == 'check':
        tm = json.load(open(ep / 'timing.json'))
        ts = ','.join(f"{l['end'] - .2:.2f}" for l in tm['lines'])
        run(ENG / 'render.py', ep, ep / 'timing.json', ep / 'check.jpg', '--frames', ts)
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()

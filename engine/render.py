#!/usr/bin/env python3
"""Render an episode to a silent 1080x1920 H.264 MP4 (or a sheet of check frames).

  render.py EPISODE_DIR timing.json out.mp4 [--fps 30] [--workers 2]
  render.py EPISODE_DIR timing.json sheet.jpg --frames 1.5,8,20.2

Also writes out.sfx.json (sound cues + duration) for mix.py.
"""
import argparse, asyncio, base64, json, os, pathlib, subprocess, tempfile

ENGINE = pathlib.Path(__file__).resolve().parent
PAGE = """<!doctype html><html><head><meta charset="utf-8">
<style>html,body{{margin:0;background:#000}}canvas{{display:block}}</style></head>
<body><canvas id="c"></canvas>
<script src="file://{lib}"></script><script src="file://{ep}"></script></body></html>"""


async def open_page(pw, page_file):
    try:
        b = await pw.chromium.launch()
    except Exception:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    p = await b.new_page(viewport={'width': 1080, 'height': 1920})
    await p.goto(f'file://{page_file}')
    await p.evaluate("Promise.all(['100px Anton','bold 40px Inter','bold 40px Courier'].map(f=>document.fonts.load(f)))")
    return b, p


async def frame(p, t, fmt='jpeg'):
    data = await p.evaluate(f"(render({t:.4f}), cv.toDataURL('image/{fmt}', 0.9))")
    return base64.b64decode(data.split(',', 1)[1])


async def render_range(pw, page_file, timing, f0, f1, fps, out):
    b, p = await open_page(pw, page_file)
    await p.evaluate(f'initEpisode({json.dumps(timing)})')
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', str(fps),
                           '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                           '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for i in range(f0, f1):
        ff.stdin.write(await frame(p, i / fps))
    ff.stdin.close(); ff.wait(); await b.close()


async def main():
    from playwright.async_api import async_playwright
    ap = argparse.ArgumentParser()
    ap.add_argument('episode'); ap.add_argument('timing'); ap.add_argument('out')
    ap.add_argument('--fps', type=int, default=30); ap.add_argument('--workers', type=int, default=2)
    ap.add_argument('--frames')
    a = ap.parse_args()
    ep = pathlib.Path(a.episode).resolve()
    page_file = ep / '_page.html'
    page_file.write_text(PAGE.format(lib=ENGINE / 'lib.js', ep=ep / 'episode.js'))
    timing = json.load(open(a.timing))
    out = pathlib.Path(a.out).resolve()

    async with async_playwright() as pw:
        if a.frames:
            b, p = await open_page(pw, page_file)
            await p.evaluate(f'initEpisode({json.dumps(timing)})')
            tmp = pathlib.Path(tempfile.mkdtemp())
            ts = [float(v) for v in a.frames.split(',')]
            for k, t in enumerate(ts):
                (tmp / f'f{k:02d}.jpg').write_bytes(await frame(p, t))
            await b.close()
            cols = min(len(ts), 5); rows = -(-len(ts) // cols)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(tmp / 'f%02d.jpg'),
                            '-vf', f'scale=360:-1,tile={cols}x{rows}:padding=6', '-frames:v', '1', str(out)], check=True)
            print('sheet', out); return

        b, p = await open_page(pw, page_file)
        info = json.loads(await p.evaluate(f'initEpisode({json.dumps(timing)})'))
        await b.close()
        out.with_suffix('.sfx.json').write_text(json.dumps(info, indent=1))
        n = int(info['dur'] * a.fps)
        w = max(1, a.workers); step = -(-n // w)
        parts = [str(out.with_suffix(f'.part{k}.mp4')) for k in range(w)]
        await asyncio.gather(*[render_range(pw, page_file, timing, k * step, min(n, (k + 1) * step), a.fps, parts[k])
                               for k in range(w)])
        lst = out.with_suffix('.txt'); lst.write_text(''.join(f"file '{q}'\n" for q in parts))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst),
                        '-c', 'copy', '-movflags', '+faststart', str(out)], check=True)
        for q in parts: os.remove(q)
        os.remove(lst)
        print(f'video {out} ({n} frames, {info["dur"]:.1f}s)')


if __name__ == '__main__':
    asyncio.run(main())

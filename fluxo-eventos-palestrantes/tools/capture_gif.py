"""Gera o GIF a partir da animação. Requer: pip install playwright && playwright install chromium, e ffmpeg.
Uso (na raiz do projeto): python tools/capture_gif.py"""
import os, subprocess
from playwright.sync_api import sync_playwright
FPS = 10
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(f'{root}/frames', exist_ok=True)
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 900, 'height': 560})
    pg.goto(f'file://{root}/index.html?cap=1'); pg.wait_for_timeout(500)
    n = int(pg.evaluate('TOTAL') / 1000 * FPS)
    for i in range(n):
        pg.evaluate(f'render({i * 1000 / FPS})')
        pg.screenshot(path=f'{root}/frames/f{i:05d}.png')
    br.close()
subprocess.run(['ffmpeg', '-y', '-framerate', str(FPS), '-i', f'{root}/frames/f%05d.png', '-vf',
  'split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
  '-loop', '0', f'{root}/fluxo-eventos-palestrantes.gif'], check=True)

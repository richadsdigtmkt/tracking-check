"""Genera las imágenes para compartir (1200x630) de cada artículo y la imagen por defecto.
Uso: python3 scripts/og.py  (desde site/). Necesita playwright y Chrome."""
import re, glob, base64, os, html
from playwright.sync_api import sync_playwright

logo = open('public/logo.svg').read()
avatar = base64.b64encode(open('public/img/ricard-avatar.jpg','rb').read()).decode()

def page(title, kicker):
    t = html.escape(title)
    size = 64 if len(title) <= 55 else 56 if len(title) <= 75 else 50
    return f"""<html><head><style>
    body{{margin:0;width:1200px;height:630px;font-family:Inter,sans-serif;background:#f6f7f9;color:#14213d;}}
    .wrap{{box-sizing:border-box;width:1200px;height:630px;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between;border-top:14px solid #1f4fd8;}}
    .brand{{display:flex;align-items:center;gap:14px;font-weight:800;font-size:34px;letter-spacing:-0.02em}}
    .brand svg{{width:52px;height:52px}} .brand span{{color:#1f4fd8}}
    .kicker{{font-size:24px;font-weight:600;color:#1f4fd8;margin-bottom:14px;text-transform:uppercase;letter-spacing:.06em}}
    h1{{font-size:{size}px;line-height:1.12;margin:0;letter-spacing:-0.02em;font-weight:800;max-width:1040px}}
    .foot{{display:flex;align-items:center;gap:18px;font-size:26px;color:#5b6475}}
    .foot img{{width:64px;height:64px;border-radius:50%;object-fit:cover}} .foot b{{color:#14213d}}
    </style></head><body><div class="wrap">
    <div class="brand">{logo}<div>Tracking<span>-Check</span></div></div>
    <div><div class="kicker">{html.escape(kicker)}</div><h1>{t}</h1></div>
    <div class="foot"><img src="data:image/jpeg;base64,{avatar}"><div><b>Ricard Rodríguez</b> · Tracking &amp; Google Ads · tracking-check.de</div></div>
    </div></body></html>"""

jobs = [('public/og/default.jpg', 'Misst Ihr Tracking sauber, und erst nach der Einwilligung?', 'Kostenloser Consent Mode v2 Test')]
for f in sorted(glob.glob('src/content/blog/*.md')):
    fm = open(f).read().split('---\n')[1]
    title = re.search(r'^title: "(.*)"', fm, re.M).group(1)
    jobs.append((f"public/og/{os.path.basename(f)[:-3]}.jpg", title, 'Blog'))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'))
    pg = b.new_page(viewport={'width': 1200, 'height': 630})
    for out, title, kicker in jobs:
        pg.set_content(page(title, kicker)); pg.wait_for_timeout(150)
        pg.screenshot(path=out, type='jpeg', quality=82)
        print(out, os.path.getsize(out)//1024, 'KB')
    b.close()

#!/usr/bin/env python3
"""Packs the whole game into one HTML file for a computer: python3 build.py VENDOR_FOLDER OUTPUT.html
VENDOR_FOLDER holds three.min.js (r128), peerjs.min.js (1.5.5) and the font files listed in android/build.sh."""
import base64, pathlib, re, sys
site, vendor, out = pathlib.Path(__file__).resolve().parent.parent, pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
html = (site/'index.html').read_text()
js = lambda p: '<script>\n' + p.read_text().replace('</script', '<\\/script') + '\n</script>'
font = lambda name, file, w: f'@font-face{{font-family:"{name}";font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode((vendor/file).read_bytes()).decode()})}}'
fonts = '<style>' + font('Dela Gothic One', 'dela-400.woff2', 400) + ''.join(font('Zen Kaku Gothic New', f'zen-{w}.woff2', w) for w in (500, 700, 900)) + '</style>'
html = re.sub(r'<link[^>]*fonts\.googleapis[^>]*>', lambda m: fonts, html)
html = re.sub(r'<script src="https://cdnjs[^"]*three\.min\.js"></script>', lambda m: js(vendor/'three.min.js') + '\n' + js(vendor/'peerjs.min.js'), html)
html = re.sub(r'<script src="([\w]+\.js)"></script>', lambda m: js(site/m.group(1)), html)
left = [x for x in re.findall(r'(?:src|href)="[^"#]+"', html) if '${' not in x] # pictures drawn by the game itself are fine
assert not left, left
html = html.replace('<head>', '<head>\n<!-- Blunderbuss. Includes Three.js and PeerJS (MIT) and the fonts Dela Gothic One and Zen Kaku Gothic New (SIL Open Font License). Licenses: github.com/sidneygus275-cyber/blunderbuss/tree/main/android/licenses -->', 1)
out.write_text(html); print(out, round(len(html)/1e6, 2), 'MB')

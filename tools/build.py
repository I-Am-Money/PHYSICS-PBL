"""Rebuild index.html: generates the blueprint SVG and inlines it into src/index.template.html."""
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
svg = subprocess.run([sys.executable, '-I', str(root / 'tools' / 'blueprint.py')], capture_output=True, text=True, check=True).stdout
tpl = (root / 'src' / 'index.template.html').read_text()
assert '<!--BLUEPRINT-->' in tpl
(root / 'index.html').write_text(tpl.replace('<!--BLUEPRINT-->', svg))
print('index.html written,', len(tpl) + len(svg), 'bytes')

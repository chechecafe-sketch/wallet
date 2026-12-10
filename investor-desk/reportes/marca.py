"""Plantilla de reportes con la identidad de Che' Che' Café.

Basada en el "Estado de cuenta de proveedor · Palo de Rosa":
fondo crema, banda superior verde olivo con el logo, títulos en serif
(Cormorant Garamond) y texto en sans geométrica (Figtree).

Uso:
    from marca import documento, pagina
    html = documento([pagina(cabecera, cuerpo, pie, n, total), ...])
Este archivo NO contiene datos de inversionistas.
"""
import base64, pathlib

ASSETS = pathlib.Path(__file__).parent / "assets"

OLIVO = "#484830"
CREMA = "#f1eee5"
TINTA = "#23231a"
GRIS = "#6f6c60"
LINEA = "#d9d5c8"
ETIQUETA = "#6b6b48"
OXIDO = "#a5643a"


def _b64(name):
    return base64.b64encode((ASSETS / name).read_bytes()).decode()


def _font(family, file, weight):
    return (f"@font-face{{font-family:'{family}';font-weight:{weight};font-style:normal;"
            f"src:url(data:font/woff2;base64,{_b64(file)}) format('woff2')}}")


def css():
    fonts = "".join([
        _font("Serif", "cormorant-garamond-latin-400-normal.woff2", 400),
        _font("Serif", "cormorant-garamond-latin-500-normal.woff2", 500),
        _font("Serif", "cormorant-garamond-latin-600-normal.woff2", 600),
        _font("Sans", "figtree-latin-400-normal.woff2", 400),
        _font("Sans", "figtree-latin-500-normal.woff2", 500),
        _font("Sans", "figtree-latin-600-normal.woff2", 600),
        _font("Sans", "figtree-latin-700-normal.woff2", 700),
    ])
    return fonts + f"""
@page{{size:Letter;margin:0}}
*{{box-sizing:border-box}}
body{{margin:0;background:{CREMA};color:{TINTA};font-family:'Sans',sans-serif;font-size:10.5pt;line-height:1.45;
  -webkit-print-color-adjust:exact;print-color-adjust:exact}}
.page{{width:8.5in;height:11in;position:relative;overflow:hidden;background:{CREMA};page-break-after:always}}
.page:last-child{{page-break-after:auto}}
.band{{background:{OLIVO};color:{CREMA};display:flex;justify-content:space-between;align-items:center;padding:0 0.62in}}
.band.big{{height:1.25in}} .band.small{{height:0.82in}}
.band img{{height:0.62in}} .band.small img{{height:0.4in}}
.band .meta{{text-align:right;font-size:9.5pt;opacity:.82}}
.band .kicker{{font-weight:700;letter-spacing:.2em;text-transform:uppercase;font-size:8.6pt;opacity:1;margin-bottom:3px}}
.content{{padding:0.32in 0.62in 0}}
.foot{{position:absolute;left:0.62in;right:0.62in;bottom:0.38in;display:flex;justify-content:space-between;font-size:8.4pt;color:{GRIS}}}
.label{{font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-size:8pt;color:{ETIQUETA};margin-bottom:3px}}
.parties{{display:grid;grid-template-columns:1fr 1fr;gap:0.4in;margin-bottom:0.24in}}
.parties b{{display:block;font-weight:600;font-size:11pt}}
.parties div div{{font-size:9.8pt}}
.card{{background:#fff;border:1px solid {LINEA};border-radius:7px;padding:0.2in 0.34in}}
.hero{{display:flex;justify-content:space-between;align-items:center;gap:0.3in;margin-bottom:0.26in}}
.hero h3{{font-family:'Serif';font-weight:500;font-size:22pt;margin:0 0 4px;line-height:1.1}}
.hero p{{margin:0;font-size:9.6pt;color:#3d3b31;max-width:4in}}
.hero .amount{{font-family:'Serif';font-weight:500;font-size:34pt;color:{OLIVO};white-space:nowrap}}
h2{{font-family:'Serif';font-weight:500;font-size:19pt;margin:0.2in 0 0.06in;line-height:1.1}}
.intro{{font-size:9.5pt;color:#3d3b31;margin:0 0 0.08in}}
table{{width:100%;border-collapse:collapse;font-size:9.6pt}}
th{{font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:7.6pt;color:#3d3b31;text-align:left;
  padding:6px 8px;border-bottom:1.5px solid #3a3a2c;vertical-align:bottom}}
td{{padding:5.5px 8px;border-bottom:1px solid {LINEA}}}
.r{{text-align:right}} th.r{{text-align:right}}
tr.total td{{font-weight:700;border-top:1.5px solid #3a3a2c;border-bottom:none}}
.neg{{color:{OXIDO}}} .ok{{color:#4f6b3a;font-weight:600}} .pend{{color:{OXIDO};font-weight:600}}
.kpis{{display:grid;gap:0.16in;margin:0.1in 0}}
.kpi .label{{margin-bottom:6px}} .kpi .v{{font-family:'Serif';font-weight:500;font-size:22pt;color:{OLIVO};line-height:1}}
.findings{{margin:0;padding:0;list-style:none}}
.findings li{{display:flex;gap:12px;margin-bottom:8px;font-size:9.6pt}}
.findings li span{{color:{OXIDO};font-weight:700;min-width:18px}}
.callout{{border:1.5px solid {OXIDO};background:#fbf3ec;border-radius:7px;padding:0.1in 0.18in;font-size:9.2pt;margin-bottom:0.16in}}
.callout b{{color:{OXIDO};letter-spacing:.1em;text-transform:uppercase;font-size:8pt}}
.muted{{color:{GRIS};font-size:8.8pt}}
"""


def logo():
    return f'<img src="data:image/png;base64,{_b64("logo-cream.png")}" alt="che che café">'


def banda(kicker, lineas=(), grande=True):
    meta = f'<div class="kicker">{kicker}</div>' + "".join(f"<div>{l}</div>" for l in lineas)
    return f'<div class="band {"big" if grande else "small"}">{logo()}<div class="meta">{meta}</div></div>'


def pagina(cabecera, cuerpo, pie_izq, n, total):
    return (f'<section class="page">{cabecera}<div class="content">{cuerpo}</div>'
            f'<div class="foot"><span>{pie_izq}</span><span>{n} / {total}</span></div></section>')


def documento(paginas, titulo="Che' Che' Café"):
    return (f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>{titulo}</title>'
            f'<style>{css()}</style></head><body>{"".join(paginas)}</body></html>')


def money(x, signo=False):
    s = f"${abs(x):,.2f}"
    return ("−" + s) if (signo and x < 0) else s

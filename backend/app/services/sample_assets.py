"""Generates rich, luxury-themed local editorial SVG artwork for sample categories and vendor portfolios.
Ensures 100% offline/local reliability without broken external URLs."""

from pathlib import Path
from app.core.config import settings


def _svg_card(title: str, subtitle: str, primary: str, accent: str, bg: str, motif: str) -> str:
    safe_title = title.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    safe_sub = subtitle.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{bg}"/>
      <stop offset="55%" stop-color="{primary}"/>
      <stop offset="100%" stop-color="#1E1818"/>
    </linearGradient>
    <linearGradient id="goldLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="{accent}" stop-opacity="0.1"/>
      <stop offset="50%" stop-color="{accent}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="{accent}" stop-opacity="0.1"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="48%">
      <stop offset="0%" stop-color="{accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="{accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#bgGrad)"/>
  <rect width="1200" height="800" fill="url(#glow)"/>
  <rect x="38" y="38" width="1124" height="724" fill="none" stroke="{accent}" stroke-opacity="0.45" stroke-width="1.5"/>
  <rect x="52" y="52" width="1096" height="696" fill="none" stroke="{accent}" stroke-opacity="0.2" stroke-width="1"/>
  {motif}
  <rect x="260" y="520" width="680" height="1.5" fill="url(#goldLine)"/>
  <text x="600" y="585" text-anchor="middle" fill="#FFFDF9" font-family="Georgia, 'Times New Roman', serif" font-size="44" font-weight="600" letter-spacing="1.5">{safe_title}</text>
  <text x="600" y="632" text-anchor="middle" fill="{accent}" font-family="Arial, Helvetica, sans-serif" font-size="20" letter-spacing="4">{safe_sub.upper()}</text>
  <text x="600" y="705" text-anchor="middle" fill="#F7F1E8" fill-opacity="0.55" font-family="Georgia, serif" font-size="14" letter-spacing="3">EVENTSPHERE EDITORIAL SHOWCASE</text>
</svg>'''


MOTIFS = [
    # Arch & botanical rings
    '<path d="M470 460 V280 A130 130 0 0 1 730 280 V460" fill="none" stroke="#C9A66B" stroke-width="2.5" stroke-opacity="0.75"/><circle cx="600" cy="270" r="78" fill="none" stroke="#F7F1E8" stroke-opacity="0.35" stroke-width="1.5"/><circle cx="600" cy="270" r="14" fill="#C9A66B" fill-opacity="0.8"/>',
    # Diamond chandelier
    '<polygon points="600,150 710,300 600,450 490,300" fill="none" stroke="#C9A66B" stroke-width="2" stroke-opacity="0.75"/><polygon points="600,195 675,300 600,405 525,300" fill="none" stroke="#F7F1E8" stroke-width="1.2" stroke-opacity="0.4"/><circle cx="600" cy="300" r="10" fill="#C9A66B"/>',
    # Lens / aperture rings
    '<circle cx="600" cy="300" r="135" fill="none" stroke="#C9A66B" stroke-width="2" stroke-opacity="0.65"/><circle cx="600" cy="300" r="95" fill="none" stroke="#F7F1E8" stroke-width="1.5" stroke-opacity="0.45"/><circle cx="600" cy="300" r="46" fill="none" stroke="#C9A66B" stroke-width="2"/><line x1="420" y1="300" x2="780" y2="300" stroke="#C9A66B" stroke-opacity="0.3" stroke-width="1"/>',
    # Floral mandala petals
    '<circle cx="600" cy="295" r="110" fill="none" stroke="#C9A66B" stroke-opacity="0.6" stroke-width="1.5"/><ellipse cx="600" cy="295" rx="45" ry="120" fill="none" stroke="#F7F1E8" stroke-opacity="0.4" stroke-width="1.5"/><ellipse cx="600" cy="295" rx="120" ry="45" fill="none" stroke="#F7F1E8" stroke-opacity="0.4" stroke-width="1.5"/><circle cx="600" cy="295" r="18" fill="#C9A66B" fill-opacity="0.75"/>',
]


def ensure_sample_asset(filename: str, title: str, subtitle: str, primary: str = "#641E35", accent: str = "#C9A66B", bg: str = "#381220", motif_idx: int = 0) -> str:
    samples_dir: Path = settings.UPLOAD_DIR / "samples"
    samples_dir.mkdir(parents=True, exist_ok=True)
    target = samples_dir / filename
    if not target.exists():
        motif = MOTIFS[motif_idx % len(MOTIFS)]
        svg = _svg_card(title, subtitle, primary, accent, bg, motif)
        target.write_text(svg, encoding="utf-8")
    return f"/uploads/samples/{filename}"

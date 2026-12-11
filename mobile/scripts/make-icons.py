"""Génère les icônes KINORA à partir de la direction « sombre chaud » (décision 5).

Motif : un grand « K » en serif italique (Instrument Serif, la police des titres
de l'app), ivoire, sous lequel s'allume une courte pellicule de rythme ambre,
le signe distinctif de KINORA. Fond brun-noir avec un halo ambre en haut.

Fichiers produits (dans mobile/assets/) :
  icon.png                       1024², icône complète (iOS, Expo Go, store)
  android-icon-background.png    1024², fond de l'icône adaptative Android
  android-icon-foreground.png    1024², K + pellicule sur transparent (zone sûre)
  android-icon-monochrome.png    1024², silhouette blanche (icônes thémées Android 13+)
  splash-icon.png                1024², motif sur transparent pour l'écran de démarrage
  favicon.png                    48²

Relancer après une modification :  python mobile/scripts/make-icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
FONT = ROOT / "node_modules/@expo-google-fonts/instrument-serif/400Regular_Italic/InstrumentSerif_400Regular_Italic.ttf"

S = 1024
BG_TOP = (43, 29, 18)  # #2B1D12, halo chaud
BG = (19, 17, 15)  # #13110F
IVORY = (241, 234, 223)  # #F1EADF
AMBER = (227, 154, 76)  # #E39A4C
DIM = (90, 72, 54)  # pellicule « éteinte »
RHYTHM = [1, 1, 0, 1, 1, 1, 0]  # 7 jours : allumé / éteint


def background():
    """Dégradé vertical brun-noir + halo ambre diffus en haut."""
    img = Image.new("RGB", (S, S), BG)
    px = img.load()
    for y in range(S):
        t = min(1.0, y / (S * 0.75))
        c = tuple(round(BG_TOP[i] * (1 - t) + BG[i] * t) for i in range(3))
        for x in range(S):
            px[x, y] = c
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((S * 0.15, -S * 0.35, S * 0.85, S * 0.45), fill=AMBER + (70,))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.12))
    img.paste(glow, (0, 0), glow)
    return img


def motif(scale, color_k=IVORY, color_on=AMBER, color_off=DIM):
    """Le « K » et la pellicule, centrés, sur transparent. `scale` = taille relative (1 = icône pleine)."""
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    font = ImageFont.truetype(str(FONT), round(760 * scale))
    # Boîte réelle du glyphe pour un centrage optique exact.
    x0, y0, x1, y1 = d.textbbox((0, 0), "K", font=font)
    gw, gh = x1 - x0, y1 - y0
    strip_h = round(46 * scale)
    gap = round(70 * scale)
    total_h = gh + gap + strip_h
    top = (S - total_h) / 2
    left = (S - gw) / 2 - x0 - round(14 * scale)  # léger retrait : l'italique penche à droite
    d.text((left, top - y0), "K", font=font, fill=color_k)

    # Pellicule de rythme : 7 images arrondies.
    n, w, space = len(RHYTHM), round(52 * scale), round(20 * scale)
    width = n * w + (n - 1) * space
    sx, sy = (S - width) / 2, top + gh + gap
    for i, on in enumerate(RHYTHM):
        x = sx + i * (w + space)
        d.rounded_rectangle((x, sy, x + w, sy + strip_h), radius=round(10 * scale), fill=color_on if on else color_off)
    return layer


def main():
    bg = background()

    icon = bg.copy().convert("RGBA")
    m = motif(0.78)
    icon.alpha_composite(m)
    icon.convert("RGB").save(ASSETS / "icon.png")

    bg.save(ASSETS / "android-icon-background.png")
    # Icône adaptative : Android ne garantit que le cercle central (~66 %) : motif plus petit.
    motif(0.56).save(ASSETS / "android-icon-foreground.png")
    # Monochrome : tout en blanc, la pellicule « éteinte » devient transparente.
    motif(0.56, color_k=(255, 255, 255), color_on=(255, 255, 255), color_off=(0, 0, 0, 0)).save(ASSETS / "android-icon-monochrome.png")
    motif(0.6).save(ASSETS / "splash-icon.png")
    icon.convert("RGB").resize((48, 48), Image.LANCZOS).save(ASSETS / "favicon.png")
    print("Icônes générées dans", ASSETS)


if __name__ == "__main__":
    main()

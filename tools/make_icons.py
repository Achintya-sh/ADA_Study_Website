#!/usr/bin/env python3
"""
Generates the GOD OF ADA app icons into src/assets_static/ (build_site.py copies that folder to dist/assets/).

    python3 tools/make_icons.py

Run it only when the design changes; the PNG/SVG files are committed. Standard library only (zlib, struct):
the letters are drawn from stroked line segments, so the output does not depend on installed fonts or on
Pillow and is byte-identical on every machine.

Design: the 'ADA' badge (teal #1b6c80, white letters) on the dark site ground #0c0e12.
  icon.svg                     vector favicon (rounded dark tile, badge)
  icon-192.png, icon-512.png   purpose "any" (rounded tile on transparent corners)
  icon-maskable-192/512.png    purpose "maskable": full-bleed dark ground, badge kept inside the 80% safe circle
  apple-touch-icon.png         180x180, full-bleed (iOS rounds the corners itself)
"""
import math, os, struct, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'assets_static')

TEAL = (0x1b, 0x6c, 0x80)
GROUND = (0x0c, 0x0e, 0x12)
WHITE = (0xff, 0xff, 0xff)


def layout(n, maskable):
    """Geometry in pixels for an n x n canvas: tile rounding, badge rectangle, stroke width, letter polylines."""
    bw, bh = (0.60, 0.36) if maskable else (0.70, 0.42)  # badge size as a fraction of the canvas
    bx0, by0 = n * (1 - bw) / 2, n * (1 - bh) / 2
    badge = (bx0, by0, bx0 + n * bw, by0 + n * bh, n * 0.07)  # x0, y0, x1, y1, corner radius
    stroke = n * (0.036 if maskable else 0.040)
    # letters live in the middle of the badge
    lx0, lx1 = bx0 + n * bw * 0.13, bx0 + n * bw * 0.87
    ty, by = by0 + n * bh * 0.24, by0 + n * bh * 0.76
    gap = (lx1 - lx0) * 0.07
    lw = ((lx1 - lx0) - 2 * gap) / 3
    mid = (ty + by) / 2

    def letter_a(x0):
        xm, x1 = x0 + lw / 2, x0 + lw
        yb = by - (by - ty) * 0.36  # crossbar height
        # point on the left/right diagonal at height yb
        t = (by - yb) / (by - ty)
        xl, xr = x0 + (xm - x0) * t, x1 - (x1 - xm) * t
        return [[(x0, by), (xm, ty), (x1, by)], [(xl, yb), (xr, yb)]]

    def letter_d(x0):
        x1 = x0 + lw
        xs = x0 + stroke / 2  # stem x
        r = (by - ty) / 2
        rx = max(x1 - xs, r)
        cx = x1 - rx
        pts = [(xs, ty), (cx, ty)]
        for i in range(1, 16):
            a = -math.pi / 2 + math.pi * i / 16
            pts.append((cx + rx * math.cos(a), mid + r * math.sin(a)))
        pts += [(cx, by), (xs, by), (xs, ty)]
        return [pts]

    letters = letter_a(lx0) + letter_d(lx0 + lw + gap) + letter_a(lx0 + 2 * (lw + gap))
    return badge, stroke, letters


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    d2 = dx * dx + dy * dy
    t = 0.0 if d2 == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / d2))
    qx, qy = ax + t * dx - px, ay + t * dy - py
    return math.sqrt(qx * qx + qy * qy)


def rrect_sd(px, py, x0, y0, x1, y1, r):
    """Signed distance (negative inside) to a rounded rectangle."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    qx, qy = abs(px - cx) - hx, abs(py - cy) - hy
    return math.sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2) + min(max(qx, qy), 0) - r


def cover(sd):
    """Anti-aliased coverage from a signed distance in pixels."""
    return max(0.0, min(1.0, 0.5 - sd))


def render(n, maskable, rounded_tile):
    badge, stroke, letters = layout(n, maskable)
    segs = [(a, b) for poly in letters for a, b in zip(poly, poly[1:])]
    lt = [min(p[0] for poly in letters for p in poly) - stroke, min(p[1] for poly in letters for p in poly) - stroke,
          max(p[0] for poly in letters for p in poly) + stroke, max(p[1] for poly in letters for p in poly) + stroke]
    tile_r = n * 0.22
    rows = []
    for y in range(n):
        row = bytearray([0])  # PNG filter type 0
        py = y + 0.5
        for x in range(n):
            px = x + 0.5
            a_tile = cover(rrect_sd(px, py, 0, 0, n, n, tile_r)) if rounded_tile else 1.0
            r, g, b = GROUND
            a = a_tile
            a_badge = cover(rrect_sd(px, py, *badge))
            if a_badge > 0:
                r, g, b = [g0 * (1 - a_badge) + t * a_badge for g0, t in zip(GROUND, TEAL)]
                if lt[0] <= px <= lt[2] and lt[1] <= py <= lt[3]:
                    d = min(seg_dist(px, py, ax, ay, bx, by) for (ax, ay), (bx, by) in segs) - stroke / 2
                    c = cover(d)
                    if c > 0:
                        r, g, b = r * (1 - c) + 255 * c, g * (1 - c) + 255 * c, b * (1 - c) + 255 * c
            row += bytes((int(round(r)), int(round(g)), int(round(b)), int(round(a * 255))))
        rows.append(bytes(row))
    return b''.join(rows)


def png(n, raw):
    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 6, 0, 0, 0)) +
            chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def svg():
    n = 512
    (x0, y0, x1, y1, br), stroke, letters = layout(n, False)
    f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
    paths = ''.join('<polyline points="%s"/>' % ' '.join('%s,%s' % (f(px), f(py)) for px, py in poly) for poly in letters)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="GOD OF ADA">\n'
            '<rect width="512" height="512" rx="%s" fill="#0c0e12"/>\n'
            '<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="#1b6c80"/>\n'
            '<g fill="none" stroke="#fff" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round">%s</g>\n'
            '</svg>\n') % (f(n * 0.22), f(x0), f(y0), f(x1 - x0), f(y1 - y0), f(br), f(stroke), paths)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [('icon-192.png', 192, False, True), ('icon-512.png', 512, False, True),
            ('icon-maskable-192.png', 192, True, False), ('icon-maskable-512.png', 512, True, False),
            ('apple-touch-icon.png', 180, True, False)]
    for name, n, maskable, rounded in jobs:
        data = png(n, render(n, maskable, rounded))
        with open(os.path.join(OUT, name), 'wb') as fh:
            fh.write(data)
        print('wrote src/assets_static/%s (%d bytes)' % (name, len(data)))
    with open(os.path.join(OUT, 'icon.svg'), 'w', encoding='utf-8') as fh:
        fh.write(svg())
    print('wrote src/assets_static/icon.svg')


if __name__ == '__main__':
    main()

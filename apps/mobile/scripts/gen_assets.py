"""Generate KADI mobile icons/splash from the same brand mark as the PWA.

Pure standard library: builds PNGs byte-by-byte with zlib.
Run from apps/mobile:  python scripts/gen_assets.py
"""
import math
import os
import struct
import zlib

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")

CREAM = (243, 239, 231)
LIME = (215, 243, 90)
INK = (25, 24, 19)
WHITE = (255, 255, 255)


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(
        ">I", zlib.crc32(tag + data) & 0xFFFFFFFF
    )


def write_png(path, size, pixel_fn):
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            rows += bytes(pixel_fn(x, y))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(
            b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(bytes(rows), 9))
            + chunk(b"IEND", b"")
        )
    print("wrote", os.path.relpath(path))


def clamp(v):
    return 0.0 if v < 0 else (1.0 if v > 1 else v)


def seg_dist(px, py, x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1
    l2 = dx * dx + dy * dy
    t = clamp(((px - x1) * dx + (py - y1) * dy) / l2)
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))


def blend(dst, src, cov):
    return tuple(int(dst[i] + (src[i] - dst[i]) * cov) for i in range(3))


def mark_rgba(nx, ny, size, left=0.08, right=0.92, top=0.08, bottom=0.92,
              bg=(0, 0, 0, 0), square=LIME, check=INK, check_w=0.075):
    """Lime rounded square + dark check inside a normalized box."""
    feather = 1.6 / size
    w = right - left
    h = bottom - top
    # rounded-square distance field
    radius = 0.22 * min(w, h)
    cx = left + radius
    cy = top + radius
    qx = min(max(nx, cx), right - radius)
    qy = min(max(ny, cy), bottom - radius)
    d_out = radius - math.hypot(nx - qx, ny - qy)
    inside = nx >= left and nx <= right and ny >= top and ny <= bottom
    alpha = clamp(d_out / feather + 0.5) if inside else 0.0
    out = bg
    if alpha > 0:
        out = (square[0], square[1], square[2], int(alpha * 255))
        # check mark scaled into the box
        sx = left + 0.24 * w
        sy = top + 0.53 * h
        mx = left + 0.44 * w
        my = top + 0.69 * h
        ex = left + 0.77 * w
        ey = top + 0.35 * h
        d = min(
            seg_dist(nx, ny, sx, sy, mx, my),
            seg_dist(nx, ny, mx, my, ex, ey),
        )
        cover = clamp((check_w / 2 - d) / feather + 0.5)
        rgb = blend((square[0], square[1], square[2]), check, cover)
        out = (rgb[0], rgb[1], rgb[2], int(alpha * 255))
    return out


def opaque_icon(size):
    def px(x, y):
        nx, ny = (x + 0.5) / size, (y + 0.5) / size
        bg = (CREAM[0], CREAM[1], CREAM[2], 255)
        inner = mark_rgba(nx, ny, size, left=0.08, right=0.92, top=0.08, bottom=0.92)
        if inner[3] == 0:
            return bg
        a = inner[3] / 255
        rgb = blend(CREAM, (inner[0], inner[1], inner[2]), a)
        return (rgb[0], rgb[1], rgb[2], 255)
    return px


def transparent_mark(size, box=0.08):
    return lambda x, y: mark_rgba(
        (x + 0.5) / size, (y + 0.5) / size, size,
        left=box, right=1 - box, top=box, bottom=1 - box,
    )


def adaptive_foreground(size):
    # Android masks the outer 25%; keep the mark inside the safe zone.
    return lambda x, y: mark_rgba(
        (x + 0.5) / size, (y + 0.5) / size, size,
        left=0.23, right=0.77, top=0.23, bottom=0.77,
    )


def white_check(size):
    def px(x, y):
        nx, ny = (x + 0.5) / size, (y + 0.5) / size
        feather = 1.6 / size
        d = min(
            seg_dist(nx, ny, 0.26, 0.52, 0.44, 0.69),
            seg_dist(nx, ny, 0.44, 0.69, 0.76, 0.34),
        )
        cover = clamp((0.075 / 2 - d) / feather + 0.5)
        return (WHITE[0], WHITE[1], WHITE[2], int(cover * 255))
    return px


def monochrome(size):
    return lambda x, y: mark_rgba(
        (x + 0.5) / size, (y + 0.5) / size, size,
        left=0.22, right=0.78, top=0.22, bottom=0.78,
        square=WHITE, check=(0, 0, 0),
    )


def main():
    write_png(os.path.join(OUT, "icon.png"), 1024, opaque_icon(1024))
    write_png(os.path.join(OUT, "splash-icon.png"), 512, transparent_mark(512))
    write_png(os.path.join(OUT, "android-icon-foreground.png"), 1024, adaptive_foreground(1024))
    write_png(os.path.join(OUT, "android-icon-monochrome.png"), 1024, monochrome(1024))
    write_png(os.path.join(OUT, "notification-icon.png"), 96, white_check(96))


if __name__ == "__main__":
    main()

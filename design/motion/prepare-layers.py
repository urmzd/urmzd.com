# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "opencv-python-headless", "scipy"]
# ///
"""Split the wave and MountainCar prints into the layers that move on the site.

Run from the repository root:
    uv run design/motion/prepare-layers.py [sections.png] [output directory]

sections.png is the 1024 x 1536 original described in design/artwork-sources.md.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator

SPLASH = Path("design/splash/source")
SECTIONS = Path(sys.argv[1] if len(sys.argv) > 1 else "design/originals/covers/sections.png")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "src/assets/motion")
OUT.mkdir(parents=True, exist_ok=True)


def save(name, image, quality):
    cv2.imwrite(str(OUT / f"{name}.webp"), image, [cv2.IMWRITE_WEBP_QUALITY, quality])


def lightness(image):
    return cv2.cvtColor(image, cv2.COLOR_BGR2LAB).astype(float)


def blur(image, sigma):
    return cv2.GaussianBlur(image.astype(np.float32), (0, 0), sigma)


def surroundings(image, valid, sigma):
    """The color around a hole, using only the pixels marked valid."""
    weight = valid.astype(np.float32)[..., None]
    shape = (*image.shape[:2], -1)
    total = blur(image * weight, sigma).reshape(shape)
    return total / np.maximum(blur(weight, sigma).reshape(shape), 1e-5)


def wave(suffix, clear_sky, paper_sample):
    """Lift the spray off the print and record how far each area may move."""
    dark = cv2.imread(str(SPLASH / f"wave-charcoal{suffix}.png"))
    light = cv2.imread(str(SPLASH / f"wave-paper{suffix}.png"))
    height, width = dark.shape[:2]
    lab = lightness(dark)
    # Foam is light and water is blue. Both themes share one composition.
    found = ((lab[..., 0] > 105) | (lab[..., 2] < 122)).astype(np.uint8)
    clear_sky(found)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(found, connectivity=8)
    large = [i for i in range(1, count) if stats[i, 4] > 2500]
    sea = cv2.morphologyEx(np.isin(labels, large).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5)))
    solid = cv2.morphologyEx(sea, cv2.MORPH_CLOSE, np.ones((15, 15)))
    air = cv2.morphologyEx(sea, cv2.MORPH_CLOSE, np.ones((9, 9)))
    cv2.floodFill(air, np.zeros((height + 2, width + 2), np.uint8), (5, 5), 2)
    air = cv2.erode((air == 2).astype(np.uint8), np.ones((3, 3)))
    near = cv2.dilate(sea, np.ones((7, 7)))
    crowded = cv2.blur(solid.astype(np.float32), (41, 41))

    drops = []
    for i in range(1, count):
        x, y, w, h, area = (int(v) for v in stats[i])
        round_enough = w / h < 2.4 and h / w < 2.4 and area / (w * h) > 0.42
        if not (5 < area < 520 and w < 34 and h < 34 and round_enough):
            continue
        around = air[max(0, y - 6) : y + h + 6, max(0, x - 6) : x + w + 6].mean()
        # Keep drops that touch the water in the print. Lifting them would leave a gap.
        if near[labels == i].mean() < 0.35 and crowded[y + h // 2, x + w // 2] < 0.36 and around > 0.5:
            drops.append((x, y, w, h))

    hole = np.zeros((height, width), np.uint8)
    shape = hole.copy()
    for x, y, w, h in drops:
        middle = (int(x + w / 2), int(y + h / 2))
        cv2.ellipse(hole, middle, (w // 2 + 4, h // 2 + 4), 0, 0, 360, 255, -1)
        cv2.ellipse(shape, middle, (w // 2 + 1, h // 2 + 1), 0, 0, 360, 255, -1)
    hole = cv2.bitwise_and(hole, (1 - cv2.dilate(sea, np.ones((3, 3)))) * 255)

    # Pack the drops into one strip, so the page downloads only the drops.
    pad, strip_width = 3, 512
    left = top = row = 0
    packed = []
    for x, y, w, h in sorted(drops, key=lambda drop: -drop[3]):
        if left + w + 2 * pad > strip_width:
            left, top, row = 0, top + row, 0
        packed.append((x, y, w, h, left, top))
        left += w + 2 * pad
        row = max(row, h + 2 * pad)

    y0, y1, x0, x1 = paper_sample
    for theme, print_ in (("charcoal", dark), ("paper", light)):
        tone = lightness(print_)[..., 0]
        marked = np.abs(tone - np.median(tone[y0:y1, x0:x1])) > 14
        sky = (hole == 0) & (cv2.dilate(sea, np.ones((9, 9))) == 0)
        sky &= cv2.dilate(marked.astype(np.uint8), np.ones((3, 3))) == 0
        grain = print_[y0:y1, x0:x1].astype(float)
        grain -= cv2.GaussianBlur(grain, (0, 0), 4)
        repeats = (height // grain.shape[0] + 1, width // grain.shape[1] + 1, 1)
        fill = surroundings(print_, sky, 22) + np.tile(grain, repeats)[:height, :width]
        mix = cv2.GaussianBlur(hole, (0, 0), 1.0)[..., None] / 255
        save(f"sea-{theme}{suffix}", np.clip(print_ * (1 - mix) + fill * mix, 0, 255).astype(np.uint8), 86)
        source = np.dstack([print_, cv2.GaussianBlur(shape, (0, 0), 0.7)])
        strip = np.zeros((top + row, strip_width, 4), np.uint8)
        for x, y, w, h, u, v in packed:
            top_, left_ = max(0, y - pad), max(0, x - pad)
            bottom, right = min(height, y + h + pad), min(width, x + w + pad)
            dy, dx = v - (y - pad), u - (x - pad)
            strip[top_ + dy : bottom + dy, left_ + dx : right + dx] = source[top_:bottom, left_:right]
        save(f"spray-{theme}{suffix}", strip, 90)

    # The edge of the reach map is soft, so the print bends and never tears.
    reach = blur(cv2.dilate(solid, np.ones((21, 21))), 22)
    small = cv2.resize(reach * 255, (width // 8, height // 8), interpolation=cv2.INTER_AREA)
    save(f"swell{suffix}", cv2.merge([small] * 3).astype(np.uint8), 90)
    return packed


def mountain():
    """Cut out the car and the flag, then repair the sky and grass behind them."""
    print_ = cv2.imread(str(SECTIONS))[1026:1534]
    height, width = print_.shape[:2]

    def traced(points):
        # Traced on a 4x enlargement that starts at (600, 200).
        return [(600 + x / 4, 200 + y / 4) for x, y in points]

    slope = [(100, 514), (160, 506), (200, 498), (240, 491), (300, 480), (380, 463), (440, 455)]
    slope += [(480, 444), (520, 430), (560, 414)]
    slope += traced([(0, 780), (240, 660), (460, 595), (620, 545), (800, 475), (980, 395)])
    slope += traced([(1150, 310), (1300, 240), (1420, 212), (1560, 188), (1690, 200)])
    ridge = PchipInterpolator(*zip(*slope))
    # fmt: off
    outline = traced([
        (338, 580), (334, 552), (345, 532), (338, 508), (352, 492), (362, 466), (376, 425), (392, 375),
        (412, 350), (440, 318), (480, 292), (530, 268), (580, 249), (640, 236), (688, 234), (718, 250),
        (748, 272), (768, 283), (830, 266), (892, 262), (928, 272), (942, 290), (941, 312), (950, 322),
        (964, 332), (968, 350), (952, 362), (932, 366), (930, 395), (918, 422), (898, 440), (870, 446),
        (842, 462), (806, 462), (786, 446), (782, 430), (700, 458), (588, 504), (582, 535), (566, 565),
        (540, 582), (500, 590), (450, 590), (430, 574), (426, 556), (380, 577),
    ])
    cloth = traced([(1432, -100), (1470, -92), (1560, -60), (1665, -14), (1560, -2), (1480, 10), (1432, 30)])
    # fmt: on
    large = np.zeros((height * 8, width * 8), np.uint8)
    cv2.fillPoly(large, [np.int32(np.array(outline) * 8)], 255)
    car = blur(cv2.resize(large, (width, height), interpolation=cv2.INTER_AREA), 0.5).round().astype(np.uint8)
    flag = np.zeros((height, width), np.uint8)
    cv2.fillPoly(flag, [np.int32(cloth)], 255)

    def cut(mask, y0, y1, x0, x1):
        layer = np.dstack([print_, mask])[y0:y1, x0:x1]
        return cv2.resize(layer, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)

    save("mountain-car", cut(car, 245, 360, 670, 852), 93)
    save("mountain-flag", cut(cv2.GaussianBlur(flag, (0, 0), 0.6), 168, 216, 956, 1022), 93)

    rows, columns = np.mgrid[:height, :width]
    edge = ridge(np.clip(columns[0], 100, 1022))
    hole = cv2.dilate(((car > 4) * 255).astype(np.uint8), np.ones((7, 7)))
    hill = print_.copy()
    # Copy grass along the slope from beside the car.
    for y, x in zip(*np.where((hole > 0) & (rows >= edge - 7))):
        step = -62 if x < 765 else 48
        hill[y, x] = print_[min(height - 1, round(y - edge[x] + edge[x + step])), x + step]

    def mend(image, mask, shift, valid):
        moved = np.roll(image, shift, (0, 1)).astype(np.float32)
        fill = surroundings(image, (mask == 0) & valid, 16) + moved - blur(moved, 9)
        mix = cv2.GaussianBlur(mask, (0, 0), 1.2)[..., None] / 255
        return np.clip(image * (1 - mix) + fill * mix, 0, 255).astype(np.uint8)

    sky = cv2.bitwise_and(hole, ((rows < edge - 7) * 255).astype(np.uint8))
    hill = mend(hill, sky, (30, 190), (rows < edge - 9) & (rows < 335))
    cloth_hole = cv2.dilate(flag, np.ones((9, 9))) * (columns > 958).astype(np.uint8)
    hill = mend(hill, cloth_hole, (0, -230), (rows > 150) & (rows < edge - 9) & (columns > 962))
    save("mountain-hill", hill, 93)
    return [round(float(ridge(x)), 2) for x in range(100, 1021, 8)]


def wide_sky(found):
    found[:560, :700] = 0
    found[:140] = 0


def tall_sky(found):
    found[:720] = 0
    found[:1060, :530] = 0


spray = {
    "wide": wave("", wide_sky, (60, 130, 300, 1100)),
    "tall": wave("-portrait", tall_sky, (60, 600, 60, 960)),
}
(OUT / "spray.json").write_text(json.dumps(spray, separators=(",", ":")) + "\n")
(OUT / "ridge.json").write_text(json.dumps(mountain(), separators=(",", ":")) + "\n")
print({name: len(drops) for name, drops in spray.items()}, "drops")

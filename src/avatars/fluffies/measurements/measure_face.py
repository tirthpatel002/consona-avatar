"""Face measurements off a reference render (pixels -> ratios of head height).

STATUS: draft, numbers not yet valid. The iris mask still catches the ginger fur
(r-b > 55 is true of the coat too) and the pupil split finds nothing below
mx < 60 on the calf, so the eye, blush and muzzle boxes come out wrong. Do not
tune from this output until the pupil anchor is verified against a crop of the
face; the body ratios in `fluffies.measurements.md` are the validated ones.

Splits the face by hue/value: iris (warm, saturated), pupil (near-black inside
the iris box), blush (pink, light), muzzle (light, low chroma, below the eyes).
Run: python3 src/avatars/fluffies/measurements/measure_face.py <render.png>
"""
import sys
import numpy as np
from PIL import Image


def blobs(mask, min_px=200):
    """Split a mask into x-clusters (left / right of its centroid)."""
    ys, xs = np.where(mask)
    if len(xs) < min_px:
        return []
    mid = (xs.min() + xs.max()) / 2
    out = []
    for side in (xs < mid, xs >= mid):
        if side.sum() < min_px:
            continue
        out.append((xs[side].min(), xs[side].max(), ys[side].min(), ys[side].max()))
    return sorted(out)


def main(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mx, mn = a.max(axis=2), a.min(axis=2)
    fig = ((mx - mn) > 16) | (mx < 90)
    ys, xs = np.where(fig)
    top, bottom, left, right = ys.min(), ys.max(), xs.min(), xs.max()
    H = bottom - top + 1
    # head band: the widest row in the top 42% of the figure
    widths = []
    for y in range(top, top + int(0.42 * H)):
        row = np.where(fig[y])[0]
        widths.append(row.max() - row.min() + 1 if len(row) else 0)
    head_w = max(widths)
    # the pupil is the unambiguous anchor: near-black, round, in the top half
    dark = np.zeros_like(fig)
    dark[top:top + int(0.5 * H)] = True
    pupil = (mx < 60) & fig & dark
    eyes = [bb for bb in blobs(pupil, 300) if (bb[1] - bb[0]) < 0.25 * head_w and (bb[3] - bb[2]) < 0.3 * H]
    iris = (r - b > 55) & (r > 110) & (g > 50) & (g < 190) & fig
    res = {'H': int(H), 'head_w': int(head_w), 'eyes': []}
    if len(eyes) == 2:
        # eye box = the iris ring around each pupil
        boxes = []
        for (x0, x1, y0, y1) in eyes:
            cw, ch = x1 - x0 + 1, y1 - y0 + 1
            rw, rh = int(cw * 2.4), int(ch * 2.4)
            cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
            boxes.append((max(0, cx - rw // 2), min(a.shape[1] - 1, cx + rw // 2), max(0, cy - rh // 2), min(a.shape[0] - 1, cy + rh // 2)))
        eyes = boxes
        gap = eyes[1][0] - eyes[0][1]
        for (x0, x1, y0, y1) in eyes:
            box = np.zeros_like(iris)
            box[y0:y1 + 1, x0:x1 + 1] = True
            pup = box & (mx < 60)
            res['eyes'].append({
                'iris_w': int(x1 - x0 + 1), 'iris_h': int(y1 - y0 + 1),
                'iris_w_over_head': round((x1 - x0 + 1) / head_w, 3),
                'pupil_w': int(np.where(pup)[1].max() - np.where(pup)[1].min() + 1) if pup.any() else 0,
                'cy_over_head_h': round(((y0 + y1) / 2 - top) / H, 3),
            })
        res['gap_over_head'] = round(gap / head_w, 3)
        res['eye_span_over_head'] = round((eyes[1][1] - eyes[0][0] + 1) / head_w, 3)
    blush = (r - g > 30) & (r - b > 40) & (r > 185) & (mx - mn < 95) & fig
    bl = blobs(blush, 400)
    res['blush'] = [{'w': int(x1 - x0 + 1), 'h': int(y1 - y0 + 1), 'w_over_head': round((x1 - x0 + 1) / head_w, 3),
                     'cy_over_head_h': round(((y0 + y1) / 2 - top) / H, 3)} for (x0, x1, y0, y1) in bl]
    # muzzle: light, low-chroma, below the eye line
    if len(eyes) == 2:
        eye_y = (eyes[0][2] + eyes[0][3]) / 2
        low = np.zeros_like(fig)
        low[int(eye_y):int(eye_y + 0.22 * H)] = True
        muz = fig & low & (mn > 150) & ((mx - mn) < 55)
        ys2, xs2 = np.where(muz)
        if len(xs2) > 300:
            res['muzzle'] = {'w': int(xs2.max() - xs2.min() + 1), 'h': int(ys2.max() - ys2.min() + 1),
                             'w_over_head': round((xs2.max() - xs2.min() + 1) / head_w, 3),
                             'h_over_head_h': round((ys2.max() - ys2.min() + 1) / H, 3)}
    print(res)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/downloads/Gemini_Generated_Image_faea30bf5c9bdca0-0e55e0b2.png')

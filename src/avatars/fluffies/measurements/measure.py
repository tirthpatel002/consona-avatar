import json, sys
from PIL import Image
import numpy as np

FILES = {
 'penguin': '/downloads/Gemini_Generated_Image_b8e2f2d777114ab2-2e5ab882.png',
 'bird':    '/downloads/Gemini_Generated_Image_aaa291ea2e9086ab-2d918b52.png',
 'horse':   '/downloads/Gemini_Generated_Image_8d7028ed854bd18b-ef13af14.png',
 'duck':    '/downloads/Gemini_Generated_Image_50a196d7fb55cc01-a5f1b08b.png',
 'calf':    '/downloads/Gemini_Generated_Image_faea30bf5c9bdca0-0e55e0b2.png',
}

def analyse(path):
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(int)
    h, w, _ = a.shape
    mx = a.max(axis=2); mn = a.min(axis=2)
    # figure = coloured (not neutral white/grey shadow)
    fig = (mx - mn) > 16
    # fill holes: include very dark neutral pixels (pupils, black fur)
    fig |= (mx < 90)
    ys, xs = np.where(fig)
    if len(ys) == 0: return None
    top, bottom = ys.min(), ys.max(); left, right = xs.min(), xs.max()
    H = bottom - top + 1; W = right - left + 1
    rows = fig.sum(axis=1)
    widths = np.array([ (np.where(fig[r])[0].max() - np.where(fig[r])[0].min() + 1) if rows[r] else 0 for r in range(top, bottom+1) ])
    headband = widths[: int(0.42*H)]
    head_w = int(headband.max()); head_row = int(headband.argmax())
    # amber iris: warm, mid-light
    r, g, b = a[:,:,0], a[:,:,1], a[:,:,2]
    iris = (r > 110) & (r - b > 45) & (g > 60) & (g < 200) & fig
    # restrict to the top half of the figure
    mask = np.zeros_like(iris); mask[top:top+int(0.55*H)] = True
    iris = iris & mask
    iy, ix = np.where(iris)
    eye = None
    if len(ix) > 50:
        mid = (ix.min() + ix.max()) / 2
        L = ix < mid; R = ~L
        lw = ix[L].max() - ix[L].min() + 1 if L.any() else 0
        rw = ix[R].max() - ix[R].min() + 1 if R.any() else 0
        sep = (ix[R].min() - ix[L].max()) if (L.any() and R.any()) else 0
        eye = {'w': int((lw+rw)/2), 'sep': int(sep), 'y': int(iy.mean()-top), 'h': int(iy.max()-iy.min()+1)}
    # belly: light cream, low chroma, inside figure, below the head band
    cream = fig & (mn > 170) & ((mx - mn) < 60)
    cm = np.zeros_like(cream); cm[top+int(0.42*H):bottom+1] = True
    cream = cream & cm
    cy, cx = np.where(cream)
    belly = None
    if len(cx) > 200:
        belly = {'w': int(cx.max()-cx.min()+1), 'h': int(cy.max()-cy.min()+1), 'cy': int(cy.mean()-top)}
    # palette: dominant colours of the figure (head band and belly band)
    def dom(band_mask, k=1):
        px = a[band_mask]
        if len(px) == 0: return None
        q = (px // 24 * 24)
        uniq, counts = np.unique(q.reshape(-1,3), axis=0, return_counts=True)
        i = counts.argmax()
        return '#%02x%02x%02x' % tuple(int(v) for v in uniq[i])
    headmask = np.zeros_like(fig); headmask[top:top+int(0.35*H)] = True
    bodymask = np.zeros_like(fig); bodymask[top+int(0.55*H):bottom+1] = True
    return {
      'H': int(H), 'W': int(W), 'aspect': round(W/H, 3),
      'head_w': head_w, 'head_w_over_H': round(head_w/H, 3), 'head_row': head_row,
      'max_body_w': int(widths[int(0.42*H):].max()),
      'body_w_over_H': round(int(widths[int(0.42*H):].max())/H, 3),
      'eye': eye, 'eye_w_over_H': round(eye['w']/H, 4) if eye else None,
      'eye_sep_over_headw': round(eye['sep']/head_w, 3) if eye else None,
      'eye_y_over_H': round(eye['y']/H, 3) if eye else None,
      'belly': belly,
      'belly_w_over_bodyw': round(belly['w']/max(1,int(widths[int(0.42*H):].max())), 3) if belly else None,
      'fur_head': dom(fig & headmask), 'fur_body': dom(fig & bodymask),
    }

out = {}
for k, p in FILES.items():
    try: out[k] = analyse(p)
    except Exception as e: out[k] = {'error': str(e)}
print(json.dumps(out, indent=1))

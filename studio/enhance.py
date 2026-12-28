"""Makes a shop photo clear without changing the dress: colours stay, patterns stay, faces stay."""
import os, cv2, numpy as np, onnxruntime as ort
HERE = os.path.dirname(os.path.abspath(__file__)); S = {}
def _net(name):
    if name not in S: S[name] = ort.InferenceSession(os.path.join(HERE, name), providers=['CPUExecutionProvider'])
    return S[name]
def grow(im, name, k, t=224, p=16):
    s = _net(name); i = s.get_inputs()[0].name; h, w = im.shape[:2]; P = cv2.copyMakeBorder(im, p, p, p, p, cv2.BORDER_REFLECT_101); o = np.zeros((h * k, w * k, 3), np.uint8)
    for y in range(0, h, t):
        for x in range(0, w, t):
            H, W = min(t, h - y), min(t, w - x); a = np.ascontiguousarray(P[y:y + H + 2 * p, x:x + W + 2 * p, ::-1]).astype(np.float32).transpose(2, 0, 1)[None] / 255
            r = s.run(None, {i: a})[0][0].transpose(1, 2, 0)[:, :, ::-1]; o[y * k:(y + H) * k, x * k:(x + W) * k] = np.clip(r * 255 + .5, 0, 255).astype(np.uint8)[p * k:(p + H) * k, p * k:(p + W) * k]
    return o
def blur(i, s): return cv2.GaussianBlur(i, (0, 0), s)
def busy(y): return np.clip((cv2.sqrt(blur((y - blur(y, 1.6)) ** 2, 6)) - 7) / 10, 0, 1)  # sequins, lace, dense print
def merge(F, G, w=.7):
    """Crisp detail is let in only where it agrees with the real photo, and hardly at all on sequins and lace."""
    d = cv2.absdiff(cv2.cvtColor(blur(F, 2.2), cv2.COLOR_BGR2GRAY), cv2.cvtColor(blur(G, 2.2), cv2.COLOR_BGR2GRAY)).astype(np.float32); m = np.clip(1 - blur(d, 3) / 14, 0, 1)
    f = cv2.cvtColor(F, cv2.COLOR_BGR2YCrCb); a = f[:, :, 0].astype(np.float32); b = cv2.cvtColor(G, cv2.COLOR_BGR2YCrCb)[:, :, 0].astype(np.float32)
    f[:, :, 0] = np.clip(a + (b - a) * w * m * (1 - .85 * busy(a)) + .5, 0, 255); return cv2.cvtColor(f, cv2.COLOR_YCrCb2BGR)
def light(im):
    """Lifts a dark or flat photo a little. Only brightness moves, so the dress keeps its colour."""
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB); l = lab[:, :, 0]; lo, mid, hi = np.percentile(l[::4, ::4], [1, 50, 99])
    x = np.arange(256, dtype=np.float32); a = min(lo, 12) * .7; z = max(hi, 232) if hi > 200 else hi * 1.1; y = np.clip((x - a) / max(z - a, 1), 0, 1); g = float(np.clip(np.log(.47) / np.log(max(mid, 20) / 255), .82, 1)) if mid < 120 else 1.
    lab[:, :, 0] = cv2.LUT(l, np.clip(y ** g * 255 + .5, 0, 255).astype(np.uint8)); return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
def sharpen(im, k=.5):
    f = cv2.cvtColor(im, cv2.COLOR_BGR2YCrCb); y = f[:, :, 0].astype(np.float32); d = y - blur(y, 1.1); d = np.sign(d) * np.maximum(np.abs(d) - 1.2, 0)  # leaves plain skin and walls alone
    f[:, :, 0] = np.clip(y + k * d + .5, 0, 255); return cv2.cvtColor(f, cv2.COLOR_YCrCb2BGR)
def dhash(im):
    g = cv2.resize(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (9, 8), interpolation=cv2.INTER_AREA).astype(int); return '%016x' % int(''.join('1' if v else '0' for v in (g[:, 1:] > g[:, :-1]).ravel()), 2)
def crispness(im):
    """How much real detail a photo holds, at one common size."""
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); s = 720 / min(g.shape); g = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); v = cv2.Laplacian(g, cv2.CV_32F) ** 2
    h, w = v.shape; b = cv2.resize(v[:h // 60 * 60, :w // 60 * 60], (w // 60, h // 60), interpolation=cv2.INTER_AREA); return float(np.percentile(b, 85))
def enhance(im):
    h, w = im.shape[:2]
    if w < 1350:
        F = grow(im, 'faithful-x2.onnx', 2); G = cv2.resize(grow(im, 'crisp-x4.onnx', 4), F.shape[1::-1], interpolation=cv2.INTER_AREA); im = merge(F, G); k = .45
    else: k = .55
    if im.shape[1] > 1600: im = cv2.resize(im, (1600, round(im.shape[0] * 1600 / im.shape[1])), interpolation=cv2.INTER_AREA)
    return sharpen(light(im), k)
def sizes(im):
    """One large JPEG for zoom, two small WebP files for fast pages."""
    out = {'': cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1, cv2.IMWRITE_JPEG_OPTIMIZE, 1])[1].tobytes()}
    for s, q in ((960, 82), (480, 80)):
        r = cv2.resize(im, (s, round(im.shape[0] * s / im.shape[1])), interpolation=cv2.INTER_AREA) if im.shape[1] > s else im
        out['-%d' % s] = cv2.imencode('.webp', sharpen(r, .3) if s == 480 else r, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tobytes()
    return out

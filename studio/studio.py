"""Runs on GitHub every few minutes: takes waiting photos from the website, makes them clear, stores them, reports back."""
import json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request
import cv2, numpy as np
from enhance import enhance, sizes, dhash, crispness
SITE = os.environ.get('SITE', 'https://luxurytouchdress.pages.dev'); REPO = os.environ.get('GITHUB_REPOSITORY', ''); STOP = time.time() + float(os.environ.get('MINUTES', 300)) * 60
OK_HOST = ('.fbcdn.net', '.cdninstagram.com')
def http(url, data=None, head={}, limit=26e6):
    for n in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, {'user-agent': 'LuxuryTouchStudio/1.0', **head}), timeout=60) as r:
                b = r.read(int(limit) + 1)
                if len(b) > limit: raise ValueError('too large')
                return b
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404, 410): raise
            time.sleep(4 * (n + 1))
        except (OSError, TimeoutError): time.sleep(4 * (n + 1))
    raise RuntimeError('no answer from ' + urllib.parse.urlparse(url).hostname)
def pass_():
    if os.environ.get('STUDIO_PASS'): return os.environ['STUDIO_PASS']
    return json.loads(http(os.environ['ACTIONS_ID_TOKEN_REQUEST_URL'] + '&audience=' + urllib.parse.quote(SITE, ''), head={'authorization': 'bearer ' + os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']}))['value']
def api(act, body): return json.loads(http(f'{SITE}/api/studio/{act}', json.dumps(body).encode(), {'authorization': 'Bearer ' + pass_(), 'content-type': 'application/json'}))
def git(*a, inp=None, env={}): return subprocess.run(['git', *a], input=inp, capture_output=True, check=True, env={**os.environ, **env}).stdout.strip().decode()
def push(branch, files):
    """Adds files to a branch without downloading what is already in it."""
    blobs = {p: git('hash-object', '-w', '--stdin', inp=b) for p, b in files.items()}
    for n in range(6):
        have = git('ls-remote', 'origin', 'refs/heads/' + branch).split('\t')[0]
        with tempfile.TemporaryDirectory() as d:
            e = {'GIT_INDEX_FILE': d + '/i'}
            if have: git('fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', have); git('read-tree', have, env=e)
            git('update-index', '--add', '--index-info', inp=''.join(f'100644 {h}\t{p}\n' for p, h in blobs.items()).encode(), env=e); tree = git('write-tree', '--missing-ok', env=e)
        c = git('commit-tree', tree, *(['-p', have] if have else []), '-m', f'{len(files)} photo files')
        try: git('push', '-q', 'origin', f'{c}:refs/heads/{branch}'); return
        except subprocess.CalledProcessError as x:
            if n == 5: raise RuntimeError(x.stderr.decode()[-300:])
            time.sleep(3 + 4 * n)
def build():
    if not os.environ.get('GH_TOKEN'): return
    try: http(f'https://api.github.com/repos/{REPO}/pages/builds', b'{}', {'authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'accept': 'application/vnd.github+json'}); print('pages build asked for')
    except Exception as x: print('pages build:', x)
def one(p):
    h = urllib.parse.urlparse(p['url'])
    if h.scheme != 'https' and not os.environ.get('STUDIO_TEST') or not (p['url'].startswith(SITE + '/media/') or (h.hostname or '').endswith(OK_HOST) or os.environ.get('STUDIO_TEST')): raise ValueError('address not allowed')
    im = cv2.imdecode(np.frombuffer(http(p['url']), np.uint8), cv2.IMREAD_COLOR)
    if im is None: raise ValueError('not a photo')
    h, w = im.shape[:2]; c = crispness(im)
    if min(h, w) < 380 or max(h, w) > 3.2 * min(h, w): raise ValueError(f'too small or narrow {w}x{h}')
    if c < 20: raise ValueError(f'too blurred {c:.0f}')
    return dhash(im), sizes(enhance(im)), (w, h, round(c))
def main():
    n = bad = 0; last = time.time()
    while time.time() < STOP:
        todo = api('next', {})['photos']
        if not todo: break
        big, small, rep = {}, {}, []
        for p in todo:
            t = time.time(); d = p['name'][4:6]
            try: k, s, i = one(p); big[f'{d}/{p["name"]}.jpg'] = s['']; small.update({f'p/{d}/{p["name"]}{x}.webp': s[x] for x in ('-960', '-480')}); rep.append({'name': p['name'], 'ok': True, 'hash': k}); n += 1; print(p['name'], i, f'{time.time() - t:.0f}s', flush=True)
            except (ValueError, cv2.error, urllib.error.HTTPError) as x: rep.append({'name': p['name'], 'ok': False}); bad += 1; print(p['name'], 'left out:', x, flush=True)
        if big: push('photos', big); push('gh-pages', small)
        print('live:', api('done', {'items': rep}).get('live'), flush=True)
        if n and time.time() - last > 900: build(); last = time.time()
    if n: build()
    print(f'{n} photos made clear, {bad} left out')
if __name__ == '__main__': main()

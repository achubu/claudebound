#!/usr/bin/env python3
"""Rounds 598, 603: add a look (worn gear drawn on the hero).

Round 603 (owner: "roll back all of our gear implementation and start back from our base sprite sheet and start adding armor 1
frame at a time with gemini"): the hero is the original sheet again, `assets/characters/protagonist-walk9.png`, 2304 x 1024:
rows down, left, right, up; columns idle and an 8-step walk (256px cells). A look is ONE overlay on that grid, drawn over the
hero as he is: no clear patches, default layers or hidden body. Looks stack in slot order: pants, boots, shirt, belt, gloves,
helmet. (Rounds 598-602's four-step hero is in `unused assets/characters/hero-four-step/`.)

  python3 tools/hero_look_add.py FOLDER [--name LOOK]   add a hand-off folder (overlay.png + manifest.json {slot, items})
  python3 tools/hero_look_add.py --rebuild              regenerate assets/hero-wear-looks.js from the look folders
  python3 tools/hero_look_add.py --check                check every look and that the registry is up to date
  python3 tools/hero_look_add.py --stamp LOOK...        mark looks as fitted to today's hero sheet (after checking them by eye)

Round 779 (owner: boots, pants, chest, gloves and belts cut for an earlier hero were still drawn on the redrawn one): every look
carries the hero sheet it was built for (look.json "hero", a fingerprint of protagonist-walk9.png). A look whose fingerprint is
not today's sheet is left out of the game's registry and fails --check, so redrawing the hero can never leave old gear drawn on
him: rebuild the look on the new frames (or send them to ChatGPT) and stamp it again. A look may have only some rows drawn
(look.json "rows"); the rest stay empty.

Round 863 (owner: fixing two walk frames shouldn't unstamp every piece of gear): the fingerprint covers only the hero's pixels
the look sits on (its overlay and erase.png, grown by AREA_PAD px), look.json "heroArea". Redrawing frames a look doesn't touch
keeps it fitted; redrawing anything under it, or growing a limb out from under it, unfits it. (Looks stamped before Round 863
carry "hero", the whole sheet's fingerprint, until stamped again.) Erase pixels more than ERASE_NEAR px from the piece are
keying fringe along the hero's outline and don't count.

Looks live in assets/characters/looks/<look>/ (overlay.png, look.json).
"""
import hashlib, json, os, re, shutil, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERO = os.path.join(ROOT, 'assets/characters/protagonist-walk9.png')
LOOKS = os.path.join(ROOT, 'assets/characters/looks')
REGISTRY = os.path.join(ROOT, 'assets/hero-wear-looks.js')
SLOTS = ['pants', 'boots', 'shirt', 'belt', 'gloves', 'helmet']
W, H, CELL, COLS, ROWS = 2304, 1024, 256, 9, 4
MIN_SOLID = 40  # solid pixels every pose must have (a look missing from a pose would blink)


def hero_stamp():
    """fingerprint of today's hero sheet (its pixels, so re-saving the file doesn't change it)"""
    im = Image.open(HERO).convert('RGBA')
    return hashlib.sha1(im.tobytes()).hexdigest()[:16]


AREA_PAD = 12  # px round a look's own pixels that its fingerprint also covers (a limb redrawn larger shows past the piece)


def _grow(mask, r):
    out = mask.copy()
    for d in range(1, r + 1):
        out[d:, :] |= mask[:-d, :]; out[:-d, :] |= mask[d:, :]
    m2 = out.copy()
    for d in range(1, r + 1):
        out[:, d:] |= m2[:, :-d]; out[:, :-d] |= m2[:, d:]
    return out


ERASE_NEAR = 24  # px: erase pixels farther than this from the piece's own pixels are keying fringe along the hero's outline, not covered


def look_area(look_dir):
    """the part of the hero sheet a look sits on: its overlay and what it erases near it, grown by AREA_PAD"""
    def alpha(f):
        fp = os.path.join(look_dir, f)
        if not os.path.isfile(fp): return None
        a = np.asarray(Image.open(fp).convert('RGBA'))[:, :, 3]
        return a > 0 if a.shape == (H, W) else None
    m = alpha('overlay.png')
    if m is None: m = np.zeros((H, W), bool)
    e = alpha('erase.png')
    if e is not None: m = m | (e & _grow(m, ERASE_NEAR))
    return _grow(m, AREA_PAD)


def area_stamp(look_dir):
    """fingerprint of today's hero sheet within the look's area (Round 863)"""
    hero = np.asarray(Image.open(HERO).convert('RGBA'))
    if hero.shape[:2] != (H, W): return 'wrong-size'
    m = look_area(look_dir)
    return hashlib.sha1(np.where(m[:, :, None], hero, 0).tobytes() + np.packbits(m).tobytes()).hexdigest()[:16]


def fitted(meta, name=None):
    if name and 'heroArea' in meta: return meta['heroArea'] == area_stamp(os.path.join(LOOKS, name))
    return meta.get('hero') == hero_stamp()


def stamp(names):
    for name in names:
        mp = os.path.join(LOOKS, name, 'look.json')
        if not os.path.isfile(mp): sys.exit(f'{name}: no such look')
        meta = json.load(open(mp)); meta.pop('hero', None); meta['heroArea'] = area_stamp(os.path.join(LOOKS, name))
        json.dump(meta, open(mp, 'w'), indent=1); open(mp, 'a').write('\n')
        print(f'{name}: stamped as fitted to the hero where it sits ({meta["heroArea"]})')
    rebuild()


def gear_items():
    src = open(os.path.join(ROOT, 'assets/gear.js')).read()
    src += open(os.path.join(ROOT, 'assets/voidsteel.js')).read()  # Round 891: the Voidsteel set's pieces (assets/voidsteel.js)
    return {m.group(1): m.group(2) for m in re.finditer(r"^\s*(\w+):\s*\{[^}]*slot:\s*'(\w+)'", src, re.M)}


def problems(overlay_path, meta, others=()):
    """what is wrong with a look (an empty list when it is fine)"""
    out = []
    im = Image.open(overlay_path)
    if im.size != (W, H): return [f'{im.size[0]} x {im.size[1]}, must be {W} x {H} (the hero sheet)']
    if im.mode != 'RGBA': out.append(f'mode {im.mode}, must be RGBA')
    a = np.asarray(im.convert('RGBA'))[:, :, 3]
    for r in meta.get('rows', range(ROWS)):
        for c in range(COLS):
            if (a[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] >= 128).sum() < MIN_SOLID:
                out.append(f'pose {r},{c} has under {MIN_SOLID} solid pixels')
    slot, items, gi = meta.get('slot'), meta.get('items'), gear_items()
    if slot not in SLOTS: out.append(f'slot {slot!r} is not one of {SLOTS}')
    if not isinstance(items, list) or not items: out.append('no item ids (items must be a list)')
    else:
        for i in items:
            if i not in gi: out.append(f'{i} is not a gear item')
            elif gi[i] != slot: out.append(f'{i} is not a {slot} item ({gi[i]})')
        taken = {i for o in others for i in o}
        for i in items:
            if i in taken: out.append(f'{i} already has a look')
    return out


def read_looks():
    looks = {}
    for name in sorted(os.listdir(LOOKS)) if os.path.isdir(LOOKS) else []:
        f = os.path.join(LOOKS, name, 'look.json')
        if os.path.isfile(f): looks[name] = json.load(open(f))
    return looks


def registry_text():
    data = {}
    for name, m in read_looks().items():
        if not fitted(m, name): continue  # Round 779: built for another hero sheet; never drawn
        data[name] = {'slot': m['slot'], 'items': m['items'], 'overlay': f'assets/characters/looks/{name}/overlay.png', 'v': m.get('v', 1)}
        for k in ('for', 'with', 'clash'):  # Round 784: a piece drawn over another piece, and pieces that can't be drawn together yet
            if k in m: data[name][k] = m[k]
        if os.path.isfile(os.path.join(LOOKS, name, 'erase.png')): data[name]['erase'] = f'assets/characters/looks/{name}/erase.png'  # Round 752: what the piece hides
    return ('// Generated by tools/hero_look_add.py from assets/characters/looks/<look>/look.json: do not edit by hand.\n'
            '// Round 603: the original hero (9 columns x 4 rows of 256px) and the looks worn on it, one overlay each.\n'
            f'const HERO_WEAR_SLOTS = {json.dumps(SLOTS)};\n'
            "const HERO_WEAR_BASE = 'assets/characters/protagonist-walk9.png';\n"
            f'const HERO_WEAR_GRID = [{W}, {H}];\n'
            f'const HERO_WEAR_DATA = {json.dumps(data, indent=1)};\n')


def rebuild():
    open(REGISTRY, 'w').write(registry_text()); print(f'wrote {os.path.relpath(REGISTRY, ROOT)}: {len(read_looks())} look(s)')


def check():
    bad, looks = 0, read_looks()
    for name, m in looks.items():
        p = problems(os.path.join(LOOKS, name, 'overlay.png'), m, [o['items'] for n, o in looks.items() if n != name and 'for' not in o and 'for' not in m])
        if 'for' in m and (m['for'] not in looks or m.get('with') not in looks): p.append(f'"for" and "with" must name looks ({m.get("for")}, {m.get("with")})')
        if not fitted(m, name): p.append('the hero was redrawn where it sits (look.json "heroArea"): check or rebuild it on today\'s frames and stamp it, or remove it')
        print(f'{name}: ' + ('ok' if not p else '; '.join(p))); bad += bool(p)
    im = Image.open(HERO)
    if im.size != (W, H): print(f'{os.path.relpath(HERO, ROOT)}: {im.size}, must be {W} x {H}'); bad += 1
    if (open(REGISTRY).read() if os.path.isfile(REGISTRY) else '') != registry_text():
        print('assets/hero-wear-looks.js is out of date: run tools/hero_look_add.py --rebuild'); bad += 1
    return bad


def add(folder, name=None):
    man = json.load(open(os.path.join(folder, 'manifest.json')))
    name = name or man.get('look') or os.path.basename(os.path.normpath(folder))
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', name): sys.exit(f'{name!r}: a look name is lower-case letters, digits and dashes')
    meta = {'slot': man.get('slot'), 'items': man.get('items')}
    looks = read_looks(); old = looks.get(name)
    p = problems(os.path.join(folder, 'overlay.png'), meta, [o['items'] for n, o in looks.items() if n != name])
    if p: sys.exit(f'{name}: NOT ADDED\n  ' + '\n  '.join(p))
    d = os.path.join(LOOKS, name); os.makedirs(d, exist_ok=True)
    shutil.copyfile(os.path.join(folder, 'overlay.png'), os.path.join(d, 'overlay.png'))
    meta['v'] = (old or {}).get('v', 0) + 1  # (the art version: browsers fetch the new picture)
    meta['heroArea'] = area_stamp(d)  # Rounds 779, 863: a hand-off is fitted to the hero where it sits, as it was checked
    json.dump(meta, open(os.path.join(d, 'look.json'), 'w'), indent=1); open(os.path.join(d, 'look.json'), 'a').write('\n')
    print(f'{name}: added ({meta["slot"]}: {", ".join(meta["items"])}, v{meta["v"]})'); rebuild()


if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['--rebuild']: rebuild()
    elif a == ['--check']: sys.exit(1 if check() else 0)
    elif a and a[0] == '--stamp' and len(a) > 1: stamp(a[1:])
    elif a and not a[0].startswith('-'): add(a[0], a[a.index('--name') + 1] if '--name' in a else None)
    else: sys.exit(__doc__)

"""6.1 public documentation checks. Reads six root files and emits only counts and rule names."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json
import posixpath
import re

LANG = (('zh-CN', ''), ('en', '.en'), ('ja', '.ja'))
FAMILIES = ('README', 'CHANGELOG')
LINK = re.compile(r'\]\(([^)]+)\)|(?:src|href)="([^"]+)"')
VERSION = re.compile(r'\d{4}-\d\d-\d\d|\d+\.\d+(?:\.\d+)?|[VvM]\d+')
SCREEN = ('street.webp', 'garage.webp', 'tasks.webp', 'archive.webp', 'settings.svg')


def load(root):
    result = {}
    for kind in FAMILIES:
        for _, suffix in LANG:
            p = root / (kind + suffix + '.md')
            if not p.is_file() or p.is_symlink():
                raise ValueError('missing or indirect document')
            result[p.name] = p.read_text(encoding='utf-8')
    return result


def inspect(docs, paths=None):
    errors, tables, headings, totals = set(), [], [], Counter()
    signatures = {}
    local = set()

    def check(ok, rule):
        if not ok:
            errors.add(rule)

    for lang, suffix in LANG:
        home = docs['README' + suffix + '.md']
        log = docs['CHANGELOG' + suffix + '.md']
        intro = next((line for line in home.splitlines() if line.startswith('**')), '')
        check(VERSION.findall(intro) == ['6.1', 'V29', 'V26', 'V28', '6.0'], 'edition-map')
        check('Takeru Monogatari' in home and '猛物語' in home, 'brand')
        ticks = re.findall(r'^- \[([ xX])\] (.+)$', home, re.M)
        check([a.lower() for a, _ in ticks] == ['x','x','x',' ',' '], 'roadmap-state')
        sections = re.split(r'^## ', log, flags=re.M)[1:]
        ids = [VERSION.findall(s.split('\n')[0].split('](')[0]) for s in sections]
        check(len(ids) == 12 and ids[:3] == [
            ['6.1', 'V29', '2026-12-22'], ['6.0', 'V28', '2026-12-21'],
            ['2026-12-21', '6.0', 'V26']], 'release-history')
        check(ids == signatures.setdefault('versions', ids), 'history-parity')
        first = sections[0] if sections else ''
        items = re.findall(r'^- (.+)$', first, re.M)
        check(len(items) == 4 and items[:3] == [t for _, t in ticks[:3]], 'shipped-items')
        test_note = items[-1] if items else ''
        check(re.search(r'(?<!\d)174/174(?!\d)', test_note) and 'ESLint' in test_note, 'test-reference')
        zero = {'zh-CN': r'0 错误、0 警告', 'en': r'zero errors and zero warnings',
                'ja': r'エラー、警告ともに 0 件'}
        pending = {'zh-CN':'真机和读屏验收待完成', 'en':'screen reader checks are pending',
                   'ja':'スクリーンリーダーでの確認は未完了'}
        check(re.search(zero[lang], test_note) and pending[lang] in test_note, 'verification-status')
        check(len(re.findall(r'<img\b', home)) == 6 and
              len(re.findall(r'<img\b[^>]*\balt="[^"]+"', home)) == 6, 'image-labels')
        headings.append(len(re.findall(r'^## ', home, re.M)))
        rows = re.findall(r'^\|.*\|$', home, re.M)
        tables.append(max(0, len(rows)-2))
        for kind, source in zip(FAMILIES, (home,log)):
            targets = Counter()
            for a,b in LINK.findall(source):
                dest = a or b
                if dest.startswith('https://'):
                    totals['external'] += 1
                    targets[dest] += 1
                else:
                    dest = posixpath.normpath(dest.split('#',1)[0])
                    local.add(dest)
                    totals['local'] += 1
                    targets[dest] += 1
                    if paths is not None:
                        check(dest in paths, 'missing-target')
            for _, lang_suffix in LANG:
                name = kind + lang_suffix + '.md'
                check(targets[name] == int(lang_suffix != suffix), 'language-switch')
                targets.pop(name, None)
            cross = 'CHANGELOG' if kind == 'README' else 'README'
            check(targets[cross+suffix+'.md'] == (2 if kind == 'README' else 1), 'locale-link')
            targets['cross'] = targets.pop(cross+suffix+'.md', 0)
            if kind == 'README':
                check(all(targets['assets/screens/'+s] == 2 for s in SCREEN), 'gallery')
                check(targets['COPYRIGHT.md'] >= 1 and targets['SECURITY.md'] >= 1, 'rights-security')
            for key in (['ORIGINS','V26'] if kind == 'README' else ['V26']):
                ref = 'docs/'+lang+'/'+key+'.md'
                check(targets[ref] == 1, 'localized-doc')
                targets[key] = targets.pop(ref, 0)
            check(targets == signatures.setdefault(kind, targets), 'link-parity')
    check(len(set(tables)) == 1 and len(set(headings)) == 1, 'home-structure')
    return dict(rules=sorted(errors), home_sections=headings, table_rows=tables,
                local_refs=totals['local'], local_targets=len(local),
                targets_verified=paths is not None, external_refs=totals['external'])


if __name__ == '__main__':
    args = ArgumentParser(description=__doc__)
    args.add_argument('root', type=Path)
    args.add_argument('--paths', type=Path, help='Optional LF-separated tree paths including directories')
    args.add_argument('--replay-61', action='store_true', help='Require the known 6.1 structural difference')
    opt = args.parse_args()
    try:
        names = set(opt.paths.read_text(encoding='utf-8').splitlines()) if opt.paths else None
        result = inspect(load(opt.root), names)
    except (OSError, ValueError, KeyError):
        raise SystemExit('Cannot read the documentation set')
    print(json.dumps(result))
    if opt.replay_61:
        ok = (result['rules'] == ['home-structure'] and result['table_rows'] == [5,0,0]
              and result['home_sections'] == [6,5,5])
    else:
        ok = not result['rules']
    raise SystemExit(0 if ok else 1)

"""Extend an offline QA03 overlay using the pinned #96 source delta only."""
from pathlib import Path
from hashlib import sha256
import argparse
import json
import tempfile

from assemble import checked, replace, one


def extend(base, donor, output):
    pins = json.loads(Path(__file__).with_name('delta96.json').read_text())
    key = 'sites-v23/app/page.tsx'
    page = checked(base, pins['base'])[key]
    extra = checked(donor, pins['delta'])
    lines = extra[key].splitlines()

    def line(prefix):
        return one(x for x in lines if x.startswith(prefix))

    adapter = one(x for x in page.splitlines() if x.startswith('import {moduleData,'))
    names = ('MemoirOutlook', 'HistoryOutlook', 'MusicPlayer')
    imports = [line('import {moduleData,')] + [line('import {' + n + '}') for n in names]
    page = replace(page, adapter, '\n'.join(imports))
    after = line('const achievementOutlookData=useMemo(')
    page = replace(page, after, '\n'.join([after, line('const memoirOutlookData=useMemo('),
                                           line('const historyOutlookData=useMemo(')]))
    for old, new in [
        ('<Memoir {...props}/>', '<MemoirOutlook ja={ja} today={today} data={memoirOutlookData}/><Memoir {...props}/>'),
        ('view===8?history()', 'view===8?<><HistoryOutlook ja={ja} today={today} data={historyOutlookData}/>{history()}</>'),
        ('{toast&&', '<MusicPlayer ja={ja}/>{toast&&'),
    ]:
        if extra[key].count(new) != 1:
            raise ValueError('Unexpected donor wiring')
        page = replace(page, old, new)
    if any(page.count('<' + n + ' ') != 1 for n in names):
        raise ValueError('Duplicate panel')
    if sha256(page.encode()).hexdigest() != pins['result']:
        raise ValueError('Unexpected result')
    extra[key] = page
    if output.exists() or output.is_symlink() or any(
            output.resolve().is_relative_to(p.resolve()) for p in (base, donor)):
        raise ValueError('Use a fresh external output')
    with tempfile.TemporaryDirectory(dir=output.parent) as folder:
        stage = Path(folder) / 'overlay'
        for path, data in extra.items():
            dest = stage / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data.encode())
        stage.rename(output)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    for name in ('base', 'donor', 'output'):
        args.add_argument(name, type=Path)
    extend(**vars(args.parse_args()))

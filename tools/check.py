"""Offline checks. No extraction, network, hooks or package installation."""
import base64, os
import hashlib, json, posixpath, re, stat, subprocess, sys, unicodedata, zipfile
from html.parser import HTMLParser
from pathlib import Path

blocked = re.compile(r'(^|/)(\.git|\.env[^/]*|\.npmrc|\.netrc|\.ssh|\.aws|upload|intake|node_modules|[^/]*(?:credential|secret|session|cookie|savegame|save[-_ ]?slot|backup|存档|私钥)[^/]*|saves?|id_rsa|id_ed25519)(/|$)|\.(?:pem|key|p12|pfx|sqlite[^/]*|db|dump|sql|log|bak|sav|zip|tar|gz|xz|bz2|7z|rar|tgz|exe|dll|bin|jar|class|csv|jsonl|map)$',re.I)
secret = re.compile(rb'-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-)[A-Za-z0-9_-]{18,}|AKIA[A-Z0-9]{16}|(?:api[_-]?key|password|token|secret)["\x27]?\s*[:=]\s*["\x27][^"\x27\n]{8,}["\x27]',re.I)
def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def namecheck(name, archive=False):
    key = unicodedata.normalize('NFKC', name).casefold()
    require(not re.search(r'[\\:\x00-\x1f]',key) and all(x and not x.endswith((' ','.')) for x in key.split('/')), 'unsafe path')
    require(len(key)<=1024 and key.count('/')<=64, 'path limit')
    candidate = key
    if archive:
        parent, _, leaf = key.rpartition('/')
        if leaf in ('.env.example', '.env.sample', '.env.template') or leaf.endswith('.sql'):
            candidate = (parent + '/' if parent else '') + (leaf[:-4] if leaf.endswith('.sql') else 'template')
        require(not re.search(r'(^|/)(uploads|databases?|save[-_ ]?\d+|save\.json|users\.json|records\.json|[^/]*\.env)(/|$)', key), 'restricted data')
    require(not blocked.search(candidate),'restricted file category')
    return key

def classify(key, data):
    require(not secret.search(data) and not re.search(
        rb'(?im)^[ \t]*(?:export[ \t]+)?\w*(?:token|password|secret|api_?key)[ \t]*=[ \t]*(?!["\x27]{2}\s*$)\S+|(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?)://|["\x27](?:save_?slot|savegame|session_?id)["\x27]\s*:', data),
        'possible sensitive content')
    require(not data.startswith((b'SQLite format 3', b'PK\x03\x04', b'MZ', b'\x7fELF', b'\x1f\x8b')), 'unexpected format')
    suffix = Path(key).suffix
    if suffix in ('.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif',
                  '.woff', '.woff2', '.ttf', '.otf'):
        return 'REVIEW'
    require(b'\0' not in data, 'binary')
    body = data.decode('utf-8-sig')
    if suffix == '.sql':
        require(bool(re.search(r'\bcreate\s+(?:table|index|view)\b', body, re.I))
                and not re.search(r'\b(insert|copy|replace|update|delete|merge|values|load|attach)\b', body, re.I),
                'possible dump')
        return 'REVIEW'
    if key.split('/')[-1].startswith('.env.'):
        require(all(re.fullmatch(r'\s*(?:#.*|[A-Za-z_]\w*\s*=\s*(?:""|\x27\x27)?)?\s*', line)
                    for line in body.splitlines()), 'nonempty template')
        return 'REVIEW'
    if key.split('/')[-1]=='.npmrc':
        require(not re.search(r'(?i)auth|token|password|secret', body),
                'credential config')
        return 'REVIEW'
    if re.search(r'(?:example|sample|template|config)', key):
        return 'REVIEW'
    return 'SOURCE' if suffix in ('.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.css', '.html', '.py', '.md') else 'REVIEW'


def intake(path):
    size=Path(path).stat().st_size
    require(size<=256*1024**2,'archive size')
    with zipfile.ZipFile(path) as z:
        entries=z.infolist()
        require(0<len(entries)<=5000,'entry count')
        seen=set()
        files=set()
        total=0
        for e in entries:
            key=namecheck(e.orig_filename.removesuffix('/'), archive=True)
            require(key not in seen,'duplicate name')
            seen.add(key)
            if not e.is_dir():
                files.add(key)
            require(e.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED), 'compression')
            mode=stat.S_IFMT(e.external_attr>>16)
            require(mode in (0,stat.S_IFDIR if e.is_dir() else stat.S_IFREG) and not e.flag_bits&1,'special or encrypted entry')
            total+=e.file_size
            require(e.file_size<=16*1024**2 and total<=128*1024**2 and e.file_size<=max(1,e.compress_size)*200,'size or compression limit')
        require(files, 'no files')
        for key in seen:
            require(not any(str(parent) in files for parent in Path(key).parents), 'path collision')
        counts = {'SOURCE': 0, 'REVIEW': 0}
        for e in entries:
            if not e.is_dir():
                key = namecheck(e.orig_filename, archive=True)
                counts[classify(key, z.read(e))] += 1
    with open(path,'rb') as f:
        print('Manual review required.', counts, 'Entries:',len(entries),'Bytes:',total,'SHA256:',hashlib.file_digest(f,'sha256').hexdigest())
    return counts


# Private release check, separate from the public-repository gate. The caller
# supplies an untracked locally-held inventory; this function never prints its
# values, the filenames of matched files, or their digests.
def client_files(root):
    # Recursive globbing can silently skip unreadable subdirectories.
    pending = [root]
    while pending:
        with os.scandir(pending.pop()) as entries:
            for entry in entries:
                path = Path(entry.path)
                require(not entry.is_symlink(), 'unexpected link')
                if entry.is_dir(follow_symlinks=False):
                    pending.append(path)
                else:
                    yield path


# Common contiguous data URLs generated by bundlers. Never fetch external
# references or recursively unpack payloads. Allow an empty string prefix
# in code such as "data:image/png;base64," + value.
INLINE_DATA = re.compile(
    rb'data:[a-z0-9.+/;=_-]{0,256};base64,([a-z0-9+/]+={0,2})'
    rb'''(?=$|[>"')\s])''', re.I)


def inline_payloads(content):
    for match in INLINE_DATA.finditer(content):
        encoded = match[1]
        yield base64.b64decode(encoded + b'=' * (-len(encoded) % 4), validate=True)


def decode_percent(value):
    if b'%' not in value:
        return value
    # Avoid a large list of fragments for densely encoded files.
    output = bytearray()
    start = 0
    for match in re.finditer(rb'%([0-9a-fA-F]{2})', value):
        output.extend(value[start:match.start()])
        output.append(int(match[1], 16))
        start = match.end()
    if not start:
        return value
    output.extend(value[start:])
    return output


def client_audit(root, inventory):
    root, inventory = Path(root), Path(inventory)
    require(root.is_dir() and not root.is_symlink(), 'missing client output')
    require(inventory.is_file() and not inventory.is_symlink() and
            not inventory.resolve().is_relative_to(root.resolve()), 'invalid inventory location')
    require(inventory.stat().st_size <= 4*1024**2, 'inventory limit')
    def unique_keys(pairs):
        obj={}
        for key, value in pairs:
            require(key not in obj, 'duplicate inventory key')
            obj[key]=value
        return obj
    data = json.loads(inventory.read_text(encoding='utf-8'), object_pairs_hook=unique_keys)
    require(type(data) is dict and set(data)=={'version','text','sha256'} and
            type(data['version']) is int and data['version']==1, 'inventory format')
    texts, digests = data['text'], data['sha256']
    require(type(texts) is list and type(digests) is list and
            0 < len(texts)+len(digests) <= 2000, 'empty or invalid inventory')
    require(all(type(t) is str and t.strip() and len(t)<=4096 for t in texts), 'text inventory')
    require(all(type(d) is str and re.fullmatch(r'[0-9a-fA-F]{64}',d) for d in digests), 'hash inventory')
    # Match literal UTF-8 plus JS/JSON Unicode escapes. No generic promise of
    # detecting transformed, segmented, encrypted or re-encoded content.
    variants = set()
    for t in texts:
        variants.add(t.encode('utf-8'))
        escaped=json.dumps(t, ensure_ascii=True)[1:-1]
        variants.add(escaped.encode('ascii'))

    # Decode only valid surrogate pairs together: two consecutive ordinary
    # Unicode escapes must each be retained. JS \xNN denotes a Unicode
    # codepoint, not an arbitrary UTF-8 byte. Invalid escapes stay untouched.
    escape_re=re.compile(
        rb'\\u([dD][89aAbB][0-9a-fA-F]{2})\\u([dD][c-fC-F][0-9a-fA-F]{2})'
        rb'|\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})')
    def decode_escapes(content):
        if b'\\u' not in content and b'\\x' not in content:
            return content
        def decode(m):
            high, low, brace, word, byte = m.groups()
            try:
                code=(0x10000+(int(high,16)-0xD800)*0x400+int(low,16)-0xDC00
                      if high is not None else int(brace or word or byte,16))
                return chr(code).encode('utf-8')
            except (ValueError, UnicodeEncodeError):
                return m.group(0)
        return escape_re.sub(decode,content)

    digests={d.lower() for d in digests}
    counts={'files':0,'text_matches':0,'asset_matches':0,'unsupported':0}
    total=0
    for path in client_files(root):
        require(path.is_file() and path.resolve().is_relative_to(root.resolve()), 'unexpected file')
        size=path.stat().st_size
        total+=size
        require(size<=64*1024**2 and total<=512*1024**2, 'client output limit')
        content=path.read_bytes()
        counts['files']+=1
        relative_name=path.relative_to(root).as_posix().encode('utf-8')
        normalized=re.sub(rb'\\u([0-9a-fA-F]{4})',lambda m:b'\\u'+m[1].lower(),content) if b'\\u' in content else content
        decoded=decode_escapes(content)
        url_content = decode_percent(content)
        url_name = decode_percent(relative_name)
        text_hit = any(marker in content or marker in normalized or marker in decoded or
                       marker in relative_name or
                       (url_content is not content and marker in url_content) or
                       (url_name is not relative_name and marker in url_name)
                       for marker in variants)
        asset_hit = hashlib.sha256(content).hexdigest() in digests
        for payload in inline_payloads(content):
            text_hit = text_hit or any(marker in payload for marker in variants)
            asset_hit = asset_hit or hashlib.sha256(payload).hexdigest() in digests
        counts['text_matches'] += int(text_hit)
        counts['asset_matches'] += int(asset_hit)
        if (path.suffix.lower() in ('.map','.gz','.br','.zip','.xz','.bz2','.zst',
                                    '.tgz','.tar','.7z','.rar') or
                content.startswith((b'\x1f\x8b',b'PK\x03\x04',b'PK\x05\x06',b'PK\x07\x08',
                                    b'\xfd7zXZ\x00',b'\x28\xb5\x2f\xfd',b'7z\xbc\xaf\x27\x1c',
                                    b'Rar!\x1a\x07\x00',b'Rar!\x1a\x07\x01\x00')) or
                re.match(rb'BZh[1-9]',content) or content[257:262]==b'ustar' or
                re.search(rb'(?m)(?://[#@]|/\*[#@])\s*sourceMappingURL\s*=',content)):
            counts['unsupported']+=1
    require(counts['files']>0, 'empty client output')
    return counts


# Exact tracked paths whose names trip the archive-oriented blocked
# patterns (backup/session/.npmrc/.sql) but are reviewed docs, code,
# config and schema-only migrations. This allowlist applies only to the
# repo() name check: contents still get the secret scan below plus the
# classify() guards, and archive intake() keeps blocking these names.
REPO_NAME_ALLOWLIST={
    'docs/development/PANEL_BACKUP.md',
    'sites-v23/.npmrc',
    'sites-v23/drizzle/0000_sparkling_amphibian.sql',
    'sites-v23/drizzle/0001_thick_sumo.sql',
    'sites-v23/scripts/connector-preview/connector-preview-session.mjs',
}


# Ratchet budgets (#95): the two largest source files may only shrink.
# Growing one fails CI; split code into a new module instead, and lower
# the budget here after a split so the gain cannot silently rebound.
# page.tsx 70053 B (ratchet tightened from 70617 B: record-card icons
# table and onDemand panel definitions split to page-widgets, paying
# for restoring the icons table card() reads and the window. prefixes
# typecheck requires; 70617 B: Escape also
# leaves the Narita map, paid for by moving ageOf to page-widgets
# unchanged; 70636 B: closing global
# search / quick entry returns focus to its trigger via
# useReturnFocus, paid for by moving agendaOf to page-widgets
# unchanged; 70650 B: leaving the
# Narita map returns focus to the map button via useReturnFocus,
# paid for by moving fetchLog to page-widgets unchanged;
# 71174 B: leaving the
# wide viewer returns focus to the eye button via useReturnFocus
# in page-widgets, paid for by dropping redundant window. prefixes;
# 71179 B: wide viewer back button autoFocus on entry; 71183 B: Escape also
# leaves the wide scenery viewer, paid for by dropping redundant
# window. prefixes; 71188 B: Ctrl+K
# useSearchShortcut() split to page-widgets, disabled under the
# open room; 71394 B: one layered
# useEscapeClose() for quick entry + global search, search closes
# first; 71406 B: useEscapeClose() split to page-widgets;
# 71588 B: toast/reward
# useNotice() split to page-widgets paid for the repeat-notice timer
# and re-announce counter; 71659 B: maintenance list
# and low-fuel flag computed once per render paid for the corrupted
# garage-cost guard; 71664 B after reminder count
# length++(...) crash fix drops a byte; 71665 B after kmJump() split
# to page-widgets paid for the odometer-jump guard, annual-review
# date check deduped to validDay(); 71727 B after validDay()
# split to page-widgets paid for the agenda garbage-due guard and
# deduped the calendar regex; 71750 B after subEquipped()
# split to page-widgets paid for the blank sub-title guard; 71751 B
# after textJoin() split
# to page-widgets paid for the quest-search guard; 71752 B after
# partChoice() split
# to page-widgets paid for the garage part-code guard; 71771 B after
# calDates() split
# to page-widgets paid for the month-calendar date guard; 71783 B
# after dayMath() split
# to page-widgets paid for the saved date/due guard; 71850 B after
# albumCount()
# call site is shorter than the inline note parse it replaces;
# 71874 B after stc() call site
# is shorter than raw status concat, paying for the badge guard;
# 71876 B after act() call sites paid for the saved-action guard;
# 71878 B after ord() call sites paid for the saved-section guard,
# #95; 71914 B after merging the duplicate ./data import paid for
# the saved-arch guard, #95;
# 71933 B after the saved full/priority checkbox guard, #95; 71952 B after the sectAt
# section lookup paid for itself, #95; 71955 B after motion/sound
# destructuring and unary-plus simplifications paid for saved-label
# normalization, #95; 71990 B after stampDay
# paid for annual/hall stamp guards, #95; 71990 B after unary-plus
# simplifications paid for grades-note normalization, #95; 72000 B
# after the back-target
# check simplification paid for saved-id/day normalization, #95;
# 72008 B after the save-error
# notice split to page-widgets paid for saved-number normalization,
# #95; 72652 B after the batch bar
# split to page-widgets paid for list/history saved-text normalization,
# #95; 72692 B after the useOffline
# hook split to page-widgets paid for remaining raw saved-text render
# normalization, #95; 73013 B after the Tokyo stamp
# formatter split to page-widgets paid for raw saved-text render
# normalization, #95; 73014 B after the calendar
# item builder dedup paid for saved-date normalization, #95; 73017 B
# after the dead menu-icons table and its unused lucide imports were
# removed, paying for saved-text normalization, #95; 73150 B after sub-title
# ids split to page-widgets paid for saved-toggle normalization,
# #95; 73157 B after study
# glossary split to page-widgets paid for saved-volume
# normalization, #95; 73255 B after study
# menu short names split to page-widgets paid for saved theme/
# weather normalization, #95; 73269 B after scene
# theme/weather name tables split to page-widgets paid for saved-
# language normalization, #95; 73477 B after language
# names table split to page-widgets, #95; 73535 B after achievement
# rank table/helpers split to page-widgets, #95; 73772 B after growth-focus
# label tables split to page-widgets and the duplicated inline zh copy
# removed, #95; 74141 B after menu/filter
# label tables split to page-widgets and the duplicated inline sect
# lookup in global search removed, #95; 74582 B after jaCats/jaState/
# jaAction split to page-widgets paid for task/record dialog-trigger
# labels, #14/#95; 74598 B after subs/sect lookup tables split to
# page-widgets paid for batch dialog-trigger label, #14/#95;
# 74634 B after jaKinds split
# to page-widgets paid for search/quick dialog-trigger labels, #14/#95;
# 74656 B after default-options
# split to page-widgets paid for select labels naming what they change,
# #14/#95; 74701 B after readings split
# to page-widgets paid for localized scene-time/rank select labels,
# #14/#95; 74871 B after fieldLabel split
# to page-widgets paid for quest-filter aria-expanded/controls, #14/#95;
# 75755 B after album track
# aria-hidden beside its count heading, #14/#95;
# 75759 B after decorative
# title image alt emptied inside named brand button, #14/#95;
# 75768 B after batch-bar cancel label localized, #95; 75974 B after volume sliders moved
# to shared Vol with aria-valuetext percent, #14/#95;
# 75974 B after collision/
# discard/review alerts and the Warn split, #14/#95; 76011 B after reward/
# save-error live regions and identical-label inlining, #14/#95;
# 76024 B after language chips reused Pick and toast/saving gained
# live regions;
# earlier 76053 B after the Pick split, 76088 B, 76296 B
# after the BottomNav split, 76553 B
# before the useModalFocus split),
# globals.css 74414 B + map-wall.css 13426 B after the #95 tail split
# (vinyl wall / map / emote / weather sections, cascade order kept by
# layout.tsx importing map-wall.css right after globals.css).
SOURCE_SIZE_BUDGET={
    'sites-v23/app/page.tsx':70053,
    'sites-v23/app/globals.css':74414,
    'sites-v23/app/map-wall.css':13426,
}

# Public asset budget (#257, 6.8): total tracked bytes under
# sites-v23/public may only shrink. Measured on main 99e305dc
# (v6.7.0): 224 files, 63529427 B. Adding assets must first reclaim
# at least as many bytes (compress or retire replaced assets), or
# consciously raise this budget in the same PR with the reason.
PUBLIC_ASSET_BUDGET=63529427

def public_asset_budget(total):
    require(total<=PUBLIC_ASSET_BUDGET,
            f'public asset budget exceeded: {total} B, budget '
            f'{PUBLIC_ASSET_BUDGET} B; compress or retire replaced '
            'assets before expanding (#257)')
    return total

def size_budget(name, data):
    budget=SOURCE_SIZE_BUDGET.get(name)
    if budget is not None:
        require(len(data)<=budget,
                f'source size budget exceeded: {name} is {len(data)} B, '
                f'budget {budget} B; split instead of growing (#95)')

# Version pointers (#95): CHANGELOG's newest entry is the single
# source for the current release; the baselines index must name that
# same version/build as its only current-release row, so publishing
# cannot leave the index pointing at the previous build.
def version_pointers(changelog, baselines):
    match=re.search(r'^## (\d+\.\d+\.\d+) · Sites (V\d+) ·',changelog,re.M)
    require(match,'changelog current version')
    current=[line for line in baselines.splitlines()
             if line.startswith('| ') and '当前正式 Release' in line]
    require(len(current)==1,'baselines exactly one current release')
    require(current[0].startswith(f'| {match.group(1)} | {match.group(2)} |'),
            'baselines current release matches changelog')
    return {'version':match.group(1),'build':match.group(2)}

# PWA asset integrity (#95): the web app manifest and the service worker
# precache list are hand-maintained, so a renamed icon or a stale precache
# entry would only fail on a real device at install/offline time. Guard
# them in the repo gate: manifest icons must be tracked same-origin PNGs
# whose IHDR dimensions match the declared sizes, with distinct square
# 192x192 and 512x512 installability icons and no duplicate src. Note
# the PNG check reads only the signature and IHDR dimensions; it does
# not prove the image decodes. Every precache entry must be a tracked
# public file with no duplicates, the offline reader paths must be a
# subset of the precache list, and manifest icons must be precached so
# the installed app keeps its icon offline.
PWA_PUBLIC='sites-v23/public'

def _png_dimensions(data):
    require(len(data)>=24 and data[:8]==b'\x89PNG\r\n\x1a\n' and
            data[12:16]==b'IHDR','manifest icon is not a PNG')
    return int.from_bytes(data[16:20],'big'), int.from_bytes(data[20:24],'big')

def _sw_string_list(sw, variable):
    # Parse one `variable=[...]` array literal without executing JS.
    # Every element must be a plain single/double-quoted string literal:
    # external URLs are returned for the caller to reject, while
    # identifiers, template literals, concatenation or any other
    # expression are rejected here instead of silently skipped.
    found=re.findall(r'(?<![A-Za-z0-9_$])'+variable+r'\s*=\s*\[([^\]]*)\]',sw)
    require(len(found)==1,'service worker '+variable+' list')
    body=found[0].strip()
    require(body,'service worker '+variable+' empty')
    values=[]
    pos=0
    while pos<len(body):
        match=re.match(r'"([^"\\]*)"|\'([^\'\\]*)\'',body[pos:])
        require(match,'service worker '+variable+' non-literal entry')
        values.append(match[1] if match[1] is not None else match[2])
        pos+=match.end()
        rest=body[pos:].lstrip()
        pos=len(body)-len(rest)
        if pos<len(body):
            require(body[pos]==',','service worker '+variable+' separator')
            pos+=1
            rest=body[pos:].lstrip()
            pos=len(body)-len(rest)
            require(pos<len(body),'service worker '+variable+' trailing comma')
    require(len(values)==len(set(values)),
            'service worker '+variable+' duplicates')
    return values

def pwa_assets(root, names):
    root=Path(root)
    manifest_name=PWA_PUBLIC+'/manifest.webmanifest'
    sw_name=PWA_PUBLIC+'/mou-sw.js'
    require(manifest_name in names and sw_name in names,'missing PWA manifest or service worker')
    def unique_keys(pairs):
        obj={}
        for key, value in pairs:
            require(key not in obj,'duplicate manifest key')
            obj[key]=value
        return obj
    manifest=json.loads((root/manifest_name).read_text(encoding='utf-8'),
                        object_pairs_hook=unique_keys)
    require(type(manifest) is dict,'manifest format')
    require(manifest.get('id')=='/' and manifest.get('start_url')=='/','manifest id/start_url')
    require(manifest.get('display') in ('standalone','fullscreen','minimal-ui'),'manifest display')
    require(all(type(manifest.get(k)) is str and manifest[k].strip()
                for k in ('name','short_name')),'manifest name')
    for key in ('theme_color','background_color'):
        if key in manifest:
            require(type(manifest[key]) is str and
                    re.fullmatch(r'#[0-9a-fA-F]{6}',manifest[key]),'manifest '+key)
    icons=manifest.get('icons')
    require(type(icons) is list and icons,'manifest icons')
    icon_srcs=[]
    icon_sizes=set()
    for icon in icons:
        require(type(icon) is dict,'manifest icon format')
        src=icon.get('src')
        require(type(src) is str and re.fullmatch(r'/[A-Za-z0-9._/-]+',src) and
                '..' not in src.split('/'),'manifest icon src')
        require(icon.get('type','image/png')=='image/png','manifest icon type')
        tracked=PWA_PUBLIC+src
        require(tracked in names,'manifest icon not tracked: '+src)
        width,height=_png_dimensions((root/tracked).read_bytes())
        require(icon.get('sizes')==f'{width}x{height}',
                f'manifest icon sizes mismatch: {src} declares '
                f'{icon.get("sizes")}, actual {width}x{height}')
        require(width==height,'manifest icon not square: '+src)
        require(src not in icon_srcs,'duplicate manifest icon: '+src)
        icon_sizes.add(width)
        icon_srcs.append(src)
    require({192,512}<=icon_sizes,
            'manifest needs distinct square 192 and 512 installability icons')
    sw=(root/sw_name).read_text(encoding='utf-8')
    cache=re.search(r'name="(mou-art-[A-Za-z0-9-]+-v\d+-\d+)"',sw)
    require(cache,'service worker cache name')
    files=_sw_string_list(sw,'files')
    for path in files:
        require(re.fullmatch(r'/[A-Za-z0-9._/-]+',path) and
                '..' not in path.split('/'),'service worker precache path')
        require(PWA_PUBLIC+path in names,'service worker precache not tracked: '+path)
    reader_paths=_sw_string_list(sw,'readerPaths')
    for path in reader_paths:
        require(re.fullmatch(r'/[A-Za-z0-9._/-]+',path) and
                '..' not in path.split('/'),'service worker reader path')
    require(set(reader_paths)<=set(files),
            'offline reader must be precached')
    require(set(icon_srcs)<=set(files),'manifest icons must be precached')
    return {'icons':len(icon_srcs),'precache':len(files),'cache':cache[1]}

# Literal public-asset references (#95): app source names public files
# as plain strings ("/art.webp?v=2", CSS url(/art.webp)), so renaming a
# public file would not fail the build and would only break on a real
# device. Guard every literal root-relative asset path in app
# source/data files against the tracked public tree. Dynamic selections
# (template literals, concatenation, artUrl-style builders) are covered
# by tools/test_retired_assets.mjs instead; a quoted suffix glued onto
# a variable (owner + "/vehicle/current.jpg", an object-storage key,
# with any spacing or line break around the +) is not a root path and
# is skipped. A match must end at a complete token boundary, so a
# regex literal (/foo.png/.test(...)) and a longer suffix
# ("/missing.png.backup") are not truncated into asset paths, and
# comments are blanked before scanning (string contents such as an
# https:// URL are kept, so blanking cannot hide a real reference
# after them). Extensions match case-insensibly so a mistyped
# "/ART.WEBP" is checked (and rejected) instead of silently
# passing, since public paths are case-sensitive.
# html/js/wav are public files too (reader.html, reader.js,
# portable-inspector.html, mou-sw.js, step-*.wav on main): a
# renamed offline reader or service worker must block, not pass
# because only image/audio-mp3 extensions were listed (#257).
# Video (mp4/webm) is a public asset class too: a renamed clip
# must block the same way, not slip past an image/audio list.
# Root-relative CSS (/style.css) is a public file too, not only
# the relative ./globals.css imports app code uses today.
# Shipped HTML is parsed, not text-scanned: only actual resource
# attributes (src/href/poster/srcset, quoted or unquoted) and
# inline <script>/<style> content name loaded files. data-*
# attributes, other attributes and ordinary example text are
# not loaded resources and must not block. Relative values
# (src="reader.js", href="./style.css", srcset candidates)
# resolve against the HTML file's own directory inside public/;
# external/data/mailto/anchor values are not local files. HTML
# comments and inline <script>/<style> comments are blanked
# before parsing so examples in comments cannot block, without
# hiding a real reference after the comment (#257).
ASSET_REFERENCE=re.compile(
    r"(?<=[\"'`(=:\s])"
    r"(/(?![/])[A-Za-z0-9._~%+/-]+"
    r"\.(?i:webp|png|jpe?g|svg|gif|avif|ico|mp3|wav|m4a|ogg|mp4|webm|html|js|css|woff2|woff|webmanifest))"
    r"(?:\?[A-Za-z0-9._=&-]*)?"
    r"(?![A-Za-z0-9._~%+\-/])")
HTML_RESOURCE_ATTRIBUTES={'src','href','poster','srcset'}
HTML_RESOURCE_EXTENSIONS={'.webp','.png','.jpg','.jpeg','.svg','.gif',
    '.avif','.ico','.mp3','.wav','.m4a','.ogg','.mp4','.webm','.html',
    '.js','.css','.woff2','.woff','.webmanifest'}
HTML_TAG_CONTENT=re.compile(r'<(script|style)\b[^>]*>',re.I)

def blank_comments(source, line_comments):
    # Replace comment text with spaces (newlines and length kept)
    # while copying string literals verbatim, so "//" inside a
    # quoted URL does not blank the rest of the line. CSS has no
    # line comments, only /* */.
    out=list(source)
    quote=None
    i=0
    while i<len(source):
        char=source[i]
        if quote:
            if char=='\\':
                i+=2
                continue
            if char==quote:
                quote=None
            i+=1
            continue
        if char in ('"',"'",'`'):
            quote=char
            i+=1
            continue
        if source.startswith('/*',i):
            end=source.find('*/',i+2)
            end=len(source) if end<0 else end+2
        elif line_comments and source.startswith('//',i):
            end=source.find('\n',i+2)
            end=len(source) if end<0 else end
        else:
            i+=1
            continue
        for j in range(i,end):
            if out[j]!='\n':
                out[j]=' '
        i=end
    return ''.join(out)

def blank_html_comments(source):
    # Blank HTML comments plus JS/CSS comments inside inline
    # <script>/<style> content, whichever starts first, so a
    # commented-out tag or an example path in a script comment
    # is not scanned, while attribute values on the tags
    # themselves and string literals inside scripts stay intact.
    out=list(source)
    i=0
    while i<len(source):
        comment=source.find('<!--',i)
        tag=HTML_TAG_CONTENT.search(source,i)
        if tag and (comment<0 or tag.start()<comment):
            close=source.lower().find('</'+tag[1].lower(),tag.end())
            end=len(source) if close<0 else close
            out[tag.end():end]=blank_comments(
                source[tag.end():end],tag[1].lower()=='script')
            i=end
        elif comment>=0:
            end=source.find('-->',comment+4)
            end=len(source) if end<0 else end+3
            for j in range(comment,end):
                if out[j]!='\n':
                    out[j]=' '
            i=end
        else:
            break
    return ''.join(out)

def root_references(name, source, names, references):
    for match in ASSET_REFERENCE.finditer(source):
        # Skip a quoted suffix concatenated onto a variable,
        # however the + is spaced: owner+"/x.jpg", owner + "/x.jpg"
        # and a line-broken owner +\n  "/x.jpg" are the same key.
        prefix=source[:match.start()].rstrip()
        while prefix[-1:] in ('"',"'",'`','('):
            prefix=prefix[:-1].rstrip()
        if prefix[-1:]=='+':
            continue
        reference=match[1]
        require('..' not in reference.split('/'),
                'asset reference escapes public tree: '+reference)
        require(PWA_PUBLIC+reference in names,
                'app references untracked public asset: '
                +reference+' (in '+name+')')
        references.add(reference)

class _HtmlResources(HTMLParser):
    # Collect actual resource attributes (quoted or unquoted;
    # data-* and other attributes are distinct names and never
    # collected) and inline <script>/<style> content. Ordinary
    # text is not collected, so example paths in prose cannot
    # block like a loaded resource (#257).
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.attributes=[]
        self.inline=[]
        self._inline_tag=None
    def handle_starttag(self, tag, attrs):
        for attr, value in attrs:
            if attr in HTML_RESOURCE_ATTRIBUTES and value is not None:
                self.attributes.append((attr, value))
        if tag in ('script','style'):
            self._inline_tag=tag
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag in ('script','style'):
            self._inline_tag=None
    def handle_endtag(self, tag):
        if tag==self._inline_tag:
            self._inline_tag=None
    def handle_data(self, data):
        if self._inline_tag:
            self.inline.append(data)

def html_references(name, source, names, references):
    # Resource attribute values resolve like root-relative ones:
    # /style.css against public/, relative values against the
    # HTML file's directory; a missing or public-escaping target
    # blocks. External, protocol-relative, data, mailto and
    # anchor-only values are not local files and are skipped.
    parser=_HtmlResources()
    parser.feed(source)
    parser.close()
    for attr, value in parser.attributes:
        candidates=([part.strip().split()[0] for part in value.split(',')
                     if part.strip()]
                    if attr=='srcset' else [value.strip()])
        for candidate in candidates:
            if (not candidate or candidate.startswith('#') or
                    candidate.startswith('//') or
                    re.match(r'[A-Za-z][A-Za-z0-9+.-]*:',candidate)):
                continue
            path=candidate.split('#')[0].split('?')[0]
            if Path(path).suffix.lower() not in HTML_RESOURCE_EXTENSIONS:
                continue
            if path.startswith('/'):
                require('..' not in path.split('/'),
                        'asset reference escapes public tree: '
                        +candidate+' (in '+name+')')
                resolved=PWA_PUBLIC+path
                reference=path
            else:
                resolved=posixpath.normpath(
                    posixpath.join(posixpath.dirname(name),path))
                require(resolved.startswith(PWA_PUBLIC+'/'),
                        'asset reference escapes public tree: '
                        +candidate+' (in '+name+')')
                reference='/'+resolved[len(PWA_PUBLIC)+1:]
            require(resolved in names,
                    'app references untracked public asset: '
                    +candidate+' (in '+name+')')
            references.add(reference)
    for chunk in parser.inline:
        root_references(name, chunk, names, references)

def asset_references(root, names):
    root=Path(root)
    references=set()
    scanned=0
    for name in sorted(names):
        # JSON catalogs and .mjs/.mts modules name public files too
        # (walker-art-catalog.json, outdoor-v67-art.mjs): scan every
        # app source/data format, not only ts/tsx/css, or a renamed
        # catalog asset would pass CI and break on device (#257).
        # Shipped public .html/.js name public files too
        # (reader.html loads /reader.js, mou-sw.js precaches its
        # list): scanning only app/ would let reader.html point at
        # a renamed script and pass until offline use (#257).
        if not ((name.startswith('sites-v23/app/') and
                 name.endswith(('.ts','.tsx','.mts','.js','.jsx','.mjs',
                                '.css','.json'))) or
                (name.startswith(PWA_PUBLIC+'/') and
                 name.endswith(('.html','.js')))):
            continue
        scanned+=1
        raw=(root/name).read_text(encoding='utf-8')
        source=(blank_html_comments(raw) if name.endswith('.html') else
                blank_comments(raw,
                               not name.endswith(('.css','.json'))))
        if name.endswith('.html'):
            html_references(name,source,names,references)
        else:
            root_references(name,source,names,references)
    require(scanned and references,'no app asset references found')
    return {'files':scanned,'references':len(references)}

def repo():
    root=Path.cwd()
    names=set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0'))-{''}
    public_total=0
    for name in names:
        if name not in REPO_NAME_ALLOWLIST:
            namecheck(name)
        p=Path(name)
        require(not p.is_symlink() and p.resolve().is_relative_to(root) and p.is_file(),'unexpected file')
        data=p.read_bytes()
        size_budget(name,data)
        if name.startswith('sites-v23/public/'): public_total+=len(data)
        require(not secret.search(data),'possible credential')
        if name in REPO_NAME_ALLOWLIST:
            classify(name,data)
        if p.suffix=='.md':
            for link in re.findall(r'(?:\]\(|(?:href|src)=")([^")]+)',data.decode()):
                if link.startswith(('https://','http://','#')):continue
                dest=(p.parent/link.split('#')[0]).resolve().relative_to(root).as_posix()
                require(dest in names or any(n.startswith(dest+'/') for n in names),'missing local link in '+name+': '+dest)
    homes=['README.md','README.en.md','README.ja.md']
    for home in homes:
        body=Path(home).read_text()
        require(home in names and 'assets/brand/monogatari.svg' in body and all(x in body for x in homes if x!=home),'README navigation')
    print('Version pointers:',version_pointers(
        Path('CHANGELOG.md').read_text(),
        Path('docs/management/BASELINES.md').read_text()))
    print('PWA assets:',pwa_assets(root,names))
    print('Asset references:',asset_references(root,names))
    print('Public asset bytes:',public_asset_budget(public_total))
    subprocess.run([sys.executable,'-B','tools/check_dependency_inventory.py'],check=True)
    print('Checked tracked files:',len(names))
    subprocess.run(['node','--test',*[str(p.relative_to('labs')) for p in sorted(Path('labs/tests').glob('*.test.mjs'))]],cwd='labs',check=True)

if __name__=='__main__':
    try:
        if len(sys.argv)==4 and sys.argv[1]=='--client':
            result=client_audit(sys.argv[2],sys.argv[3])
            print('Client audit:',result)
            if any(result[k] for k in ('text_matches','asset_matches','unsupported')):
                sys.exit('BLOCK: client output requires private review.')
        elif len(sys.argv)==2: intake(sys.argv[1])
        elif len(sys.argv)==1: repo()
        else: sys.exit('Usage: python3 tools/check.py [archive.zip | --client DIST_CLIENT PRIVATE_INVENTORY]')
    except ValueError as err:
        if sys.argv[1:2] == ['--client']:
            sys.exit('BLOCK: invalid client output or inventory. Review locally.')
        sys.exit('STOP: '+(str(err) if type(err) is ValueError and not sys.argv[1:] else 'BLOCK: Review archive locally. No content exported.'))
    except Exception:
        sys.exit('BLOCK: check failed. Review locally.')

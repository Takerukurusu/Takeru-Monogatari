import hashlib, json, subprocess, sys, tempfile, unittest, zipfile, stat
from pathlib import Path
from check import PUBLIC_ASSET_BUDGET, REPO_NAME_ALLOWLIST, SOURCE_SIZE_BUDGET, asset_references, client_audit, intake, namecheck, public_asset_budget, pwa_assets, size_budget, version_pointers

class ArchiveTests(unittest.TestCase):
    def test_intake(self):
        with tempfile.TemporaryDirectory() as folder:
            file=Path(folder)/'fixture.zip'
            with zipfile.ZipFile(file,'w') as z: z.writestr('src/main.js','export const mock = true;')
            intake(file)
            for name in ['../x','/root','a/.env.local','data.db','saves/x','nested.zip','a.log','x.sql','C:/bad','link','token.js','raw','case','huge']:
                with self.subTest(name=name),zipfile.ZipFile(file,'w',zipfile.ZIP_DEFLATED) as z:
                    if name=='link':
                        item=zipfile.ZipInfo(name)
                        item.external_attr=(stat.S_IFLNK|0o777)<<16
                        z.writestr(item,'target')
                    else:
                        z.writestr(name,{'token.js':'ghp_'+'a'*30,'raw':b'\x00','huge':'x'*100000}.get(name,'sample'))
                        if name=='case': z.writestr('CASE','test')
                with self.assertRaises(ValueError): intake(file)
            self.assertEqual(list(Path(folder).iterdir()),[file])
    def test_review(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder)/'fixture.zip'
            with zipfile.ZipFile(file, 'w') as z:
                for name, body in [('main.ts',''), ('font.ttf',b'\0'), ('a.png',b'\0'),
                                   ('schema.sql','CREATE TABLE mock(id INT);'),
                                   ('.env.example','API_KEY=\nTOKEN=""'), ('a.json','{}')]:
                    z.writestr(name, body)
            self.assertEqual(intake(file), {'SOURCE': 1, 'REVIEW': 5})

    def test_block(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder)/'fixture.zip'
            for name, body in [('schema.sql','CREATE TABLE mock(i INT); INSERT INTO mock VALUES(1)'),
                               ('.env.sample','HOST=mock'), ('backup.sql','CREATE TABLE mock(i INT)'),
                               ('a.png',b'SQLite format 3\0'), ('a.ttf',b'PK\x03\x04'),
                               ('a.js','API_KEY=mock'), ('a.json','{"saveSlot":0}'),
                               ('save.json','{}'), ('uploads/a.png',''), ('a.js',b'\xff'),
                               ('saves/.env.example',''), ('a/b','')]:
                with self.subTest(name=name):
                    with zipfile.ZipFile(file, 'w') as z:
                        z.writestr('a','mock')
                        z.writestr(name, body)
                    with self.assertRaises(ValueError):
                        intake(file)

    def test_workflow_files_reviewed_not_blocked(self):
        # Issue #95: CI workflow files are allowed but classified REVIEW
        # in intake archives, and credential content inside one still blocks.
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder)/'fixture.zip'
            with zipfile.ZipFile(file, 'w') as z:
                z.writestr('.github/workflows/ci.yml', 'name: CI\n')
            self.assertEqual(intake(file), {'SOURCE': 0, 'REVIEW': 1})
            with zipfile.ZipFile(file, 'w') as z:
                z.writestr('.github/workflows/ci.yml', 'x: '+'ghp_'+'a'*30)
            with self.assertRaises(ValueError):
                intake(file)

    def test_repo_name_allowlist_is_exact_only(self):
        # Issue #95: allowlisted tracked paths still fail the raw name
        # check (so archive intake stays strict); only repo() exempts
        # these exact paths, never lookalikes.
        for name in REPO_NAME_ALLOWLIST:
            with self.subTest(name=name), self.assertRaises(ValueError):
                namecheck(name)
        for name in ['docs/development/OTHER_BACKUP.md','sites-v23/.npmrc.bak',
                     'sites-v23/drizzle/0002_future.sql','x/session.mjs']:
            with self.subTest(name=name):
                self.assertNotIn(name, REPO_NAME_ALLOWLIST)
                with self.assertRaises(ValueError):
                    namecheck(name)

class SizeBudgetTests(unittest.TestCase):
    def test_ratchet_budget(self):
        self.assertEqual(set(SOURCE_SIZE_BUDGET),
                         {'sites-v23/app/page.tsx','sites-v23/app/globals.css',
                          'sites-v23/app/map-wall.css'})
        for name,budget in SOURCE_SIZE_BUDGET.items():
            size_budget(name,b'x'*budget)  # exactly at budget passes
            with self.assertRaises(ValueError):
                size_budget(name,b'x'*(budget+1))  # one byte over fails
        size_budget('sites-v23/app/other.tsx',b'x'*10**6)  # unbudgeted passes
    def test_public_asset_budget(self):
        self.assertEqual(public_asset_budget(PUBLIC_ASSET_BUDGET),
                         PUBLIC_ASSET_BUDGET)  # exactly at budget passes
        with self.assertRaises(ValueError):
            public_asset_budget(PUBLIC_ASSET_BUDGET+1)  # one byte over fails

class VersionPointerTests(unittest.TestCase):
    # Fictional versions (#95): the baselines index must name the same
    # current release as the newest CHANGELOG entry, exactly once, so
    # a release cannot leave the index pointing at the previous build.
    CHANGELOG='# 更新日志\n\n## 9.8.7 · Sites V99 · 2099-01-01\n\n- fixture\n\n## 9.8.6 · Sites V98 · 2098-12-31\n'
    def baselines(self,*rows):
        return '# 版本\n\n| 产品 | 构建 | 状态 |\n|---|---|---|\n'+'\n'.join(rows)+'\n'
    def test_current_release_matches_changelog(self):
        body=self.baselines(
            '| 9.8.7 | V99 | [当前正式 Release / Current release / 現行版](https://example.invalid/v9.8.7) |',
            '| 9.8.6 | V98 | [回退点 / Rollback / 切り戻し](https://example.invalid/v9.8.6) |')
        self.assertEqual(version_pointers(self.CHANGELOG,body),
                         {'version':'9.8.7','build':'V99'})
    def test_stale_or_duplicate_current_release_blocks(self):
        stale=self.baselines(
            '| 9.8.6 | V98 | [当前正式 Release / Current release / 現行版](https://example.invalid/v9.8.6) |')
        with self.assertRaises(ValueError):
            version_pointers(self.CHANGELOG,stale)
        duplicate=self.baselines(
            '| 9.8.7 | V99 | [当前正式 Release / Current release / 現行版](https://example.invalid/v9.8.7) |',
            '| 9.8.6 | V98 | [当前正式 Release / Current release / 現行版](https://example.invalid/v9.8.6) |')
        with self.assertRaises(ValueError):
            version_pointers(self.CHANGELOG,duplicate)
        with self.assertRaises(ValueError):
            version_pointers('# 更新日志\n',stale)

class PwaAssetTests(unittest.TestCase):
    # Fictional PWA tree (#95): manifest icons and the service worker
    # precache list must agree with tracked public files.
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.public=self.root/'sites-v23'/'public'
        self.public.mkdir(parents=True)
        self.names=set()
        for name,size in [('icon-192.png',192),('icon-512.png',512)]:
            (self.public/name).write_bytes(
                b'\x89PNG\r\n\x1a\n'+b'\0\0\0\x0dIHDR'+
                size.to_bytes(4,'big')+size.to_bytes(4,'big')+b'\x08\x06\0\0\0')
            self.names.add('sites-v23/public/'+name)
        for name in ('reader.html','reader.js','art.webp'):
            (self.public/name).write_text('fictional')
            self.names.add('sites-v23/public/'+name)
        self.manifest={'id':'/','name':'Fictional','short_name':'Fictional',
            'start_url':'/','display':'standalone','theme_color':'#07152e',
            'icons':[{'src':'/icon-192.png','sizes':'192x192','type':'image/png'},
                     {'src':'/icon-512.png','sizes':'512x512','type':'image/png'}]}
        self.files=['/art.webp','/icon-192.png','/icon-512.png',
                    '/reader.html','/reader.js']
        self.write()

    def write(self):
        (self.public/'manifest.webmanifest').write_text(json.dumps(self.manifest))
        listed=','.join(json.dumps(p) for p in self.files)
        (self.public/'mou-sw.js').write_text(
            'const name="mou-art-fictional-v1-1",files=['+listed+']\n'
            'const readerPaths=["/reader.html","/reader.js"]\n')
        self.names|={'sites-v23/public/manifest.webmanifest',
                     'sites-v23/public/mou-sw.js'}

    def test_valid_pwa_assets(self):
        self.assertEqual(pwa_assets(self.root,self.names),
            {'icons':2,'precache':5,'cache':'mou-art-fictional-v1-1'})

    def test_icon_size_mismatch_blocks(self):
        self.manifest['icons'][0]['sizes']='180x180'
        self.write()
        with self.assertRaises(ValueError): pwa_assets(self.root,self.names)

    def test_missing_or_external_icon_blocks(self):
        self.manifest['icons'][0]['src']='/gone.png'
        self.write()
        with self.assertRaises(ValueError): pwa_assets(self.root,self.names)
        self.manifest['icons'][0]['src']='https://example.invalid/icon.png'
        self.write()
        with self.assertRaises(ValueError): pwa_assets(self.root,self.names)

    def test_precache_gap_duplicate_and_unprecached_icon_block(self):
        for files in (self.files+['/gone.webp'],
                      self.files+['/art.webp'],
                      [p for p in self.files if p!='/icon-512.png']):
            with self.subTest(files=files):
                self.files=files
                self.write()
                with self.assertRaises(ValueError): pwa_assets(self.root,self.names)

    def test_only_512_nonsquare_and_duplicate_icons_block(self):
        # Review counterexamples: a lone 512 icon is not both install
        # sizes, icons must be square, and duplicate src is rejected.
        self.manifest['icons']=[self.manifest['icons'][1]]
        self.write()
        with self.assertRaises(ValueError): pwa_assets(self.root,self.names)
        (self.public/'icon-wide.png').write_bytes(
            b'\x89PNG\r\n\x1a\n'+b'\0\0\0\x0dIHDR'+
            (512).to_bytes(4,'big')+(256).to_bytes(4,'big')+b'\x08\x06\0\0\0')
        self.names.add('sites-v23/public/icon-wide.png')
        self.manifest['icons']=[
            {'src':'/icon-192.png','sizes':'192x192','type':'image/png'},
            {'src':'/icon-wide.png','sizes':'512x256','type':'image/png'}]
        self.files=self.files+['/icon-wide.png']
        self.write()
        with self.assertRaises(ValueError): pwa_assets(self.root,self.names)
        self.manifest['icons']=[
            {'src':'/icon-192.png','sizes':'192x192','type':'image/png'},
            {'src':'/icon-512.png','sizes':'512x512','type':'image/png'},
            {'src':'/icon-512.png','sizes':'512x512','type':'image/png'}]
        self.write()
        with self.assertRaises(ValueError): pwa_assets(self.root,self.names)

    def test_external_or_nonliteral_sw_entries_block(self):
        # Review counterexamples: external URLs or non-literal entries
        # in files/readerPaths must not be silently skipped.
        listed=','.join(json.dumps(p) for p in self.files)
        cases=[
            'const name="mou-art-fictional-v1-1",files=['+listed+
                ',"https://example.invalid/offline.js"]\n'
                'const readerPaths=["/reader.html","/reader.js"]\n',
            'const name="mou-art-fictional-v1-1",files=['+listed+']\n'
                'const readerPaths=["/reader.html",'
                '"https://example.invalid/offline.js"]\n',
            'const name="mou-art-fictional-v1-1",files=['+listed+',extra]\n'
                'const readerPaths=["/reader.html","/reader.js"]\n',
            'const name="mou-art-fictional-v1-1",files=['+listed+
                ',`/art.webp`]\n'
                'const readerPaths=["/reader.html","/reader.js"]\n',
            'const name="mou-art-fictional-v1-1",files=['+listed+']\n'
                'const readerPaths=["/reader.html","/reader.html"]\n',
        ]
        for sw in cases:
            with self.subTest(sw=sw):
                (self.public/'mou-sw.js').write_text(sw)
                with self.assertRaises(ValueError):
                    pwa_assets(self.root,self.names)

class AssetReferenceTests(unittest.TestCase):
    # Fictional app tree (#95): literal root-relative asset paths in
    # app source must resolve to tracked public files.
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        (self.root/'sites-v23'/'app').mkdir(parents=True)
        (self.root/'sites-v23'/'public').mkdir(parents=True)
        self.names={'sites-v23/public/art.webp',
                    'sites-v23/public/sub/icon.png',
                    'sites-v23/public/song.mp3'}

    def write(self,body,name='page.tsx'):
        (self.root/'sites-v23'/'app'/name).write_text(body)
        self.names.add('sites-v23/app/'+name)

    def test_literal_references_resolve(self):
        self.write('const a="/art.webp?v=2",b=\"/sub/icon.png\";'
                   'const c=`/song.mp3`')
        self.write('.x{background:url(/art.webp)}','globals.css')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':2,'references':3})

    def test_missing_reference_blocks(self):
        self.write('const a="/gone.webp"')
        with self.assertRaises(ValueError):
            asset_references(self.root,self.names)
        self.write('.x{background:url(/sub/gone.png)}','globals.css')
        with self.assertRaises(ValueError):
            asset_references(self.root,self.names)

    def test_dynamic_external_and_regex_forms_ignored(self):
        # Concatenated object-storage key, template/concatenation
        # builders, external URL and a validation regex are not
        # literal root paths; the one real reference still counts.
        self.write(
            'const key=(owner)=>owner+"/vehicle/current.jpg";'
            # Same key with formatter spacing / a line break around +
            # must not become a false untracked-asset block.
            'const key2=(owner)=>owner + "/vehicle/current.jpg";'
            'const key3=(owner)=>owner +\n  ("/vehicle/current.jpg");'
            'const dyn=(n)=>"/"+n+".webp?v=1";'
            'const tpl=(n)=>`/sub/${n}.png`;'
            'const ext="https://example.invalid/gone.webp";'
            r'const ok=/^\/home\/[a-z0-9-]+\.webp$/.test(s);'
            'const real="/art.webp"')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':1,'references':1})

    def test_case_and_other_extensions_checked(self):
        # Public paths are case-sensitive: a mistyped uppercase
        # extension, .ico and .woff references must be checked,
        # not silently skipped; a tracked +-in-name file resolves.
        for body in ('const a="/ART.WEBP"','const a="/gone.ico"',
                     'const a="/gone.woff"'):
            self.write(body)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)
        self.names.add('sites-v23/public/a+b.webp')
        self.write('const a="/a+b.webp"')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':1,'references':1})

    def test_regex_comment_and_suffix_forms_ignored(self):
        # A bare regex literal, example paths inside comments and a
        # longer suffix are not asset references; the one real
        # reference still counts, in CSS block comments too.
        self.write(
            'const ok=/foo.png/.test(value);'
            'const flagged=/bar.jpg/gi.test(value);'
            '// Example string "/sample.png" is not loaded.\n'
            '/* "/sample.webp" */'
            'const backup="/missing.png.backup";'
            'const real="/art.webp"')
        self.write('/* url(/gone.png) */'
                   '.x{background:url(/art.webp)}','globals.css')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':2,'references':1})

    def test_comment_blanking_keeps_real_references(self):
        # "//" inside a quoted URL must not blank the rest of the
        # line, and a trailing comment must not hide a missing
        # reference before it.
        for body in ('const ext="https://example.invalid/x";'
                     'const real="/gone.webp"',
                     'const a="/gone.webp" // was "/art.webp"'):
            self.write(body)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)

    def test_json_and_module_references_checked(self):
        # JSON catalogs and .mjs/.mts modules name public files too
        # (walker-art-catalog.json, outdoor-v67-art.mjs on main):
        # their literal references must resolve like ts/tsx/css, and
        # a missing catalog entry must block instead of passing CI.
        self.write('{"hero":"/art.webp","icon":"/sub/icon.png"}',
                   'catalog.json')
        self.write('export const song="/song.mp3"','art.mjs')
        self.write('export declare const x:"/art.webp"','art.d.mts')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':3,'references':3})
        self.write('{"hero":"/gone.webp"}','catalog.json')
        with self.assertRaises(ValueError):
            asset_references(self.root,self.names)

    def test_public_html_js_and_wav_references_checked(self):
        # Offline reader / service-worker / footstep files live in
        # public/ as .html/.js/.wav (reader.html, reader.js,
        # portable-inspector.html, mou-sw.js, step-*.wav): literal
        # references must resolve, a renamed one must block (#257).
        self.names|={'sites-v23/public/reader.html',
                     'sites-v23/public/reader.js',
                     'sites-v23/public/step-tile-v1.wav'}
        for public in ('reader.html','reader.js'):
            (self.root/'sites-v23'/'public'/public).write_text('')
        self.write('const a="/reader.html",b="/reader.js";'
                   'const c="/step-tile-v1.wav"')
        # reader.html/reader.js are scanned as shipped files too.
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':3,'references':3})
        for body in ('const a="/gone.html"','const a="/gone.js"',
                     'const a="/gone.wav"','const a="/gone.m4a"'):
            self.write(body)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)

    def test_shipped_public_html_js_references_checked(self):
        # reader.html loads /reader.js and mou-sw.js lists its
        # precache: references inside shipped public .html/.js
        # must resolve too, or a renamed offline script passes
        # CI and only breaks offline (#257).
        public=self.root/'sites-v23'/'public'
        (public/'reader.html').write_text(
            '<script src="/reader.js"></script>')
        (public/'reader.js').write_text('const icon="/art.webp"')
        self.names|={'sites-v23/public/reader.html',
                     'sites-v23/public/reader.js'}
        self.write('const a="/reader.html"')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':3,'references':3})
        (public/'reader.html').write_text(
            '<script src="/gone.js"></script>')
        with self.assertRaises(ValueError):
            asset_references(self.root,self.names)

    def test_video_references_checked(self):
        # mp4/webm are public asset classes too: tracked clips
        # resolve, a renamed or case-mistyped one must block
        # instead of slipping past an image/audio list (#257).
        self.names|={'sites-v23/public/clip.mp4',
                     'sites-v23/public/clip.webm'}
        self.write('const a="/clip.mp4",b="/clip.webm",c="/art.webp"')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':1,'references':3})
        for body in ('const a="/gone.mp4"','const a="/gone.webm"',
                     'const a="/clip.MP4"'):
            self.write(body)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)

    def test_relative_html_references_checked(self):
        # Shipped HTML names resources relatively too: src/href/
        # poster/srcset values resolve against the HTML file's
        # directory, a missing or public-escaping target blocks,
        # and external/data/mailto/anchor values are not local
        # files (#257).
        public=self.root/'sites-v23'/'public'
        (public/'sub').mkdir()
        (public/'reader.js').write_text('')
        self.names|={'sites-v23/public/reader.html',
                     'sites-v23/public/reader.js',
                     'sites-v23/public/style.css',
                     'sites-v23/public/clip.mp4',
                     'sites-v23/public/sub/page.html'}
        (public/'reader.html').write_text(
            '<script src="reader.js"></script>'
            '<img src="./art.webp" srcset="art.webp 1x, ./art.webp 2x">'
            '<link href="style.css?v=1">'
            '<video poster="clip.mp4"></video>'
            '<a href="https://example.invalid/gone.html">x</a>'
            '<a href="//cdn.invalid/gone.js">y</a>'
            '<a href="#top">z</a>'
            '<a href="mailto:a@example.invalid">m</a>'
            '<img src="data:image/png;base64,AAAA">')
        (public/'sub'/'page.html').write_text(
            '<script src="../reader.js"></script>')
        self.write('const a="/art.webp"')
        # art.webp, reader.js, style.css, clip.mp4 (srcset and
        # sub/page.html duplicates dedupe to the same references).
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':4,'references':4})
        for html in ('<script src="gone.js"></script>',
                     '<img src="./gone.png">',
                     '<img srcset="art.webp 1x, gone.webp 2x">',
                     '<script src="../gone.js"></script>'):
            (public/'reader.html').write_text(html)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)

    def test_html_and_inline_script_comments_ignored(self):
        # Commented-out tags and example paths in inline script/
        # style comments are not loaded resources and must not
        # block; a real missing reference after a comment, or
        # after a quoted URL inside a script, still blocks (#257).
        public=self.root/'sites-v23'/'public'
        (public/'reader.js').write_text('')
        self.names|={'sites-v23/public/reader.html',
                     'sites-v23/public/reader.js'}
        (public/'reader.html').write_text(
            '<!-- <script src="/gone.js"></script>'
            '<img src="gone.png"> -->'
            '<style>/* url(/gone.png) */</style>'
            '<script>// "/gone.js"\n/* "/gone.webp" */\n'
            'const a="/reader.js"</script>')
        self.write('const a="/art.webp"')
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':3,'references':2})
        for html in ('<!-- x --><script src="/gone.js"></script>',
                     '<script>const e="https://example.invalid/x";'
                     'const a="/gone.js"</script>'):
            (public/'reader.html').write_text(html)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)

    def test_html_resource_attribute_boundaries(self):
        # Parsed resource attributes only (#257): root-relative
        # CSS and unquoted attribute values are loaded files and
        # must resolve, while data-* attributes, other attributes
        # and ordinary example text are not loaded resources and
        # must not block. Inline script/style references still
        # block when missing.
        public=self.root/'sites-v23'/'public'
        (public/'reader.js').write_text('')
        self.names|={'sites-v23/public/reader.html',
                     'sites-v23/public/reader.js',
                     'sites-v23/public/style.css'}
        (public/'reader.html').write_text(
            '<link href="/style.css">'
            '<img src=art.webp>'
            '<div data-src="/gone.png" data-href="gone.html"'
            ' title="/gone.webp"></div>'
            '<p>Example: "/gone.png" and src="gone.js"</p>'
            '<script>const a="/reader.js"</script>')
        self.write('const a="/art.webp",b="/style.css"')
        # art.webp, style.css, reader.js (duplicates dedupe).
        self.assertEqual(asset_references(self.root,self.names),
                         {'files':3,'references':3})
        for html in ('<link href="/gone.css">',
                     '<img src=gone.png>',
                     '<img src=/gone.png>',
                     '<script src=gone.js></script>',
                     '<style>.x{background:url(/gone.png)}</style>'):
            (public/'reader.html').write_text(html)
            with self.assertRaises(ValueError):
                asset_references(self.root,self.names)
        (public/'reader.html').write_text('<img src=art.webp>')
        self.write('const a="/gone.css"')
        with self.assertRaises(ValueError):
            asset_references(self.root,self.names)

class ClientAuditTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)/'client'
        self.root.mkdir()
        self.manifest=self.root.parent/'inventory.json'
        self.marker='fixture-秘密-123456'
        self.asset=b'fictional image bytes for testing'
        self.manifest.write_text(json.dumps({'version':1,'text':[self.marker],
                             'sha256':[hashlib.sha256(self.asset).hexdigest()]}))
        (self.root/'index.html').write_text('public demo')
    def run_cli(self):
        return subprocess.run([sys.executable, '-B', str(Path(__file__).with_name('check.py')),
                               '--client', str(self.root), str(self.manifest)],
                              capture_output=True,text=True)
    def test_clean_and_server_only(self):
        (self.root.parent/'server.js').write_text(self.marker)
        self.assertEqual(client_audit(self.root,self.manifest),
                         {'files':1,'text_matches':0,'asset_matches':0,'unsupported':0})
        self.assertEqual(self.run_cli().returncode,0)
    def test_plain_escaped_and_asset_rename(self):
        (self.root/'plain.js').write_text(self.marker)
        (self.root/'escaped.js').write_text(json.dumps(self.marker,ensure_ascii=True))
        (self.root/'upper.js').write_text(json.dumps(self.marker,ensure_ascii=True).replace('\\u79d8','\\u79D8'))
        (self.root/(self.marker+'.txt')).write_text('public demo')
        (self.root/'renamed.webp').write_bytes(self.asset)
        result=client_audit(self.root,self.manifest)
        self.assertEqual((result['text_matches'],result['asset_matches']),(4,1))
        cli=self.run_cli()
        self.assertNotEqual(cli.returncode,0)
        self.assertNotIn(self.marker,cli.stdout+cli.stderr)
        self.assertNotIn('plain.js',cli.stdout+cli.stderr)
        self.assertNotIn(hashlib.sha256(self.asset).hexdigest(),cli.stdout+cli.stderr)
    def test_mixed_js_escapes_and_surrogate_pairs(self):
        markers=['fixture-秘密界-123456','fixture-é-123456','fixture-猫😀-123456']
        self.manifest.write_text(json.dumps({'version':1,'text':markers,'sha256':[]}))
        encoded=[r'fixture-\u79d8密界-123456',r'fixture-\u79d8\u5bc6界-123456',
                 r'fixture-\u{79d8}密界-123456',r'fixture-\xe9-123456',
                 r'fixture-猫\uD83D\uDE00-123456',r'fixture-\u732b😀-123456']
        for i, value in enumerate(encoded):
            (self.root/f'mix{i}.js').write_text(value)
        (self.root/'invalid.js').write_text(r'fixture-\u{ffffff}-\uD800-\xzz')
        self.assertEqual(client_audit(self.root,self.manifest)['text_matches'],len(encoded))
        self.assertNotEqual(self.run_cli().returncode,0)
    def test_percent_encoded_paths_and_content(self):
        from urllib.parse import quote
        escaped = quote(self.marker)
        (self.root / (escaped + '.txt')).write_text('public demo')
        (self.root / 'links.css').write_text('url(/' + escaped.lower() + ')')
        (self.root / 'both.js').write_text(self.marker + ' ' + escaped)
        (self.root / 'other.js').write_text('100% %xx %00 %f %20')
        self.assertEqual(client_audit(self.root, self.manifest)['text_matches'], 3)
        cli = self.run_cli()
        self.assertNotEqual(cli.returncode, 0)
        for value in (self.marker, escaped, escaped.lower(), 'links.css'):
            self.assertNotIn(value, cli.stdout + cli.stderr)

    def test_inline_assets_and_text_count_once_per_container(self):
        from base64 import b64encode
        asset = b64encode(self.asset).decode()
        message = b64encode(self.marker.encode()).decode()
        image = f'data:image/png;base64,{asset}'
        note = f'DATA:text/plain;charset=utf-8;BASE64,{message}'
        (self.root / 'style.css').write_text(f'url({image}) url("{image}")')
        (self.root / 'inline.js').write_text(f'["{image}","{note}","{note}"]')
        self.assertEqual(client_audit(self.root, self.manifest),
                         dict(files=3, text_matches=1, asset_matches=2, unsupported=0))
        cli = self.run_cli()
        self.assertNotEqual(cli.returncode, 0)
        for value in (self.marker, asset, message, 'inline.js'):
            self.assertNotIn(value, cli.stdout + cli.stderr)

    def test_public_inline_content_and_unrelated_literals(self):
        (self.root / 'style.css').write_text('url(data:image/png;base64,YWJj) 50%')
        (self.root / 'demo.js').write_text('"data:image/png;base64," + variable')
        self.assertEqual(self.run_cli().returncode, 0)

    def test_partial_directory_scan_is_an_error(self):
        import os
        from unittest.mock import patch
        hidden = self.root / 'nested'
        hidden.mkdir()
        (hidden / 'demo.txt').write_text('public demo')
        scan = os.scandir

        def selective_scan(path):
            if Path(path) == hidden:
                raise PermissionError('fixture unreadable')
            return scan(path)

        with patch('os.scandir', selective_scan), self.assertRaises(OSError):
            client_audit(self.root, self.manifest)

    def test_unreadable_subtree_cli_does_not_echo_path(self):
        private_dir = self.root / self.marker
        private_dir.mkdir()
        private_dir.chmod(0)
        try:
            try:
                list(private_dir.iterdir())
            except PermissionError:
                cli = self.run_cli()
                self.assertNotEqual(cli.returncode, 0)
                self.assertNotIn(self.marker, cli.stdout + cli.stderr)
                self.assertNotIn(str(self.root), cli.stdout + cli.stderr)
                self.assertNotIn('Traceback', cli.stdout + cli.stderr)
            else:
                self.skipTest('directory permissions not enforced')
        finally:
            private_dir.chmod(0o700)

    def test_unpadded_inline_resource_with_hash_only_inventory(self):
        from base64 import b64encode
        data = b'abcde'
        encoded = b64encode(data).decode().rstrip('=')
        self.manifest.write_text(json.dumps(dict(version=1, text=[],
            sha256=[hashlib.sha256(data).hexdigest()])))
        (self.root / 'image.html').write_text(f'<img src="data:;base64,{encoded}">')
        self.assertEqual(client_audit(self.root, self.manifest)['asset_matches'], 1)
        self.assertNotEqual(self.run_cli().returncode, 0)

    def test_unquoted_html_resource_ends_at_tag(self):
        from base64 import b64encode
        value = b64encode(self.asset).decode().rstrip('=')
        (self.root / 'inline.html').write_text(f'<img src=data:image/png;base64,{value}>')
        result = client_audit(self.root, self.manifest)
        self.assertEqual((result['asset_matches'], result['unsupported']), (1, 0))
        cli = self.run_cli()
        self.assertNotEqual(cli.returncode, 0)
        self.assertNotIn(value, cli.stdout + cli.stderr)

    def test_unquoted_unrelated_image_is_clean(self):
        (self.root / 'inline.html').write_text('<img src=data:image/png;base64,YWJj>')
        self.assertEqual(self.run_cli().returncode, 0)

    def test_bad_inline_length_blocks_without_echo(self):
        (self.root / 'example.js').write_text('"data:text/plain;base64,ABCDE"')
        cli = self.run_cli()
        self.assertNotEqual(cli.returncode, 0)
        self.assertNotIn('ABCDE', cli.stdout + cli.stderr)
        self.assertNotIn('example.js', cli.stdout + cli.stderr)

    def test_archive_magic_under_renamed_file(self):
        samples=[b'\xfd7zXZ\x00',b'\x28\xb5\x2f\xfd',b'BZh9',b'7z\xbc\xaf\x27\x1c',
                 b'Rar!\x1a\x07\x00',b'Rar!\x1a\x07\x01\x00',b'\0'*257+b'ustar',
                 b'PK\x05\x06',b'PK\x07\x08']
        for i, value in enumerate(samples):
            (self.root/f'asset{i}.webp').write_bytes(value)
        for ext in ('tar','tgz','7z','rar'):
            (self.root/f'file.{ext}').write_bytes(b'fixture')
        self.assertEqual(client_audit(self.root,self.manifest)['unsupported'],len(samples)+4)
        self.assertNotEqual(self.run_cli().returncode,0)
    def test_duplicate_inventory_keys_block_without_echo(self):
        self.manifest.write_text('{"version":1,"text":["fixture-hidden-marker"],"text":["fixture"],"sha256":[]}')
        cli=self.run_cli()
        self.assertNotEqual(cli.returncode,0)
        self.assertNotIn('fixture-hidden-marker',cli.stdout+cli.stderr)
        self.manifest.write_text('{"version":1,"text":[{"x":1,"x":2}],"sha256":[]}')
        with self.assertRaises(ValueError): client_audit(self.root,self.manifest)
    def test_source_maps_and_compression_block(self):
        (self.root/'x.js.map').write_text('{}')
        (self.root/'x.js').write_text('//# sourceMappingURL=data:fixture')
        (self.root/'x.br').write_bytes(b'dummy')
        self.assertEqual(client_audit(self.root,self.manifest)['unsupported'],3)
        self.assertNotEqual(self.run_cli().returncode,0)
    def test_inventory_missing_empty_invalid_or_inside_output(self):
        for inventory in ({'version':1,'text':[],'sha256':[]},
                          {'version':True,'text':['fixture'],'sha256':[]},
                          {'version':1,'text':[''],'sha256':[]},
                          {'version':1,'text':[],'sha256':['bad']}):
            self.manifest.write_text(json.dumps(inventory))
            self.assertNotEqual(self.run_cli().returncode,0)
        self.manifest.unlink()
        self.assertNotEqual(self.run_cli().returncode,0)
        inside=self.root/'inventory.json'
        inside.write_text('{}')
        with self.assertRaises(ValueError): client_audit(self.root,inside)
    def test_symlink_and_empty_client_block(self):
        (self.root/'link').symlink_to(self.root.parent)
        self.assertNotEqual(self.run_cli().returncode,0)
        (self.root/'link').unlink()
        (self.root/'index.html').unlink()
        self.assertNotEqual(self.run_cli().returncode,0)


if __name__=='__main__': unittest.main()

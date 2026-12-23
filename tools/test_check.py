import hashlib, json, subprocess, sys, tempfile, unittest, zipfile, stat
from pathlib import Path
from check import REPO_NAME_ALLOWLIST, client_audit, intake, namecheck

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

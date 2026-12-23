import tempfile, unittest, zipfile, stat
from pathlib import Path
from check import REPO_NAME_ALLOWLIST, intake, namecheck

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

if __name__=='__main__': unittest.main()

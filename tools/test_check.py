import tempfile, unittest, zipfile, stat
from pathlib import Path
from check import intake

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
if __name__=='__main__': unittest.main()

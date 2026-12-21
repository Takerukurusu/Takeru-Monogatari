"""Mutation tests for release_parity. Fixtures contain no project history or links to live services."""
import unittest
from release_parity import LANG, SCREEN, inspect


def fixture():
    docs = {}
    notes = ['0 错误、0 警告。真机和读屏验收待完成',
             'zero errors and zero warnings. screen reader checks are pending',
             'エラー、警告ともに 0 件。スクリーンリーダーでの確認は未完了']
    for (lang, suffix), note in zip(LANG, notes):
        def nav(kind):
            return ' '.join('[x]('+kind+s+'.md)' for _,s in LANG if s != suffix)
        def doc(key):
            return '[x](docs/'+lang+'/'+key+'.md)'
        def img(path):
            return '<img alt="x" src="'+path+'">'
        items = ['one','two','three']
        gallery = [img('brand.svg')]+[img('assets/screens/'+s)+'[x](assets/screens/'+s+')' for s in SCREEN]
        home = ['**6.1 V29 V26 V28 6.0**','猛物語 · Takeru Monogatari', nav('README'),
                ('[x](CHANGELOG'+suffix+'.md) ')*2, doc('ORIGINS'),doc('V26'),
                '[x](SECURITY.md) [x](COPYRIGHT.md)',*gallery,'## features',
                '| x | y |','|---|---|','| a | b |','## 6.1',
                *['- [x] '+s for s in items],'- [ ] four','- [ ] five']
        log = [nav('CHANGELOG'),'[x](README'+suffix+'.md)','## 6.1 V29 2026-12-22',
               *['- '+s for s in items],'- 174/174 ESLint '+note,'## 6.0 V28 2026-12-21',
               '## 2026-12-21 6.0 V26',doc('V26'),*['## v'+str(i) for i in range(9)]]
        docs['README'+suffix+'.md']='\n'.join(home)
        docs['CHANGELOG'+suffix+'.md']='\n'.join(log)
    return docs


class Parity(unittest.TestCase):
    def test_control(self):
        r=inspect(fixture())
        self.assertEqual(r['rules'],[])
        self.assertFalse(r['targets_verified'])

    def test_missing_target(self):
        self.assertIn('missing-target',inspect(fixture(),set())['rules'])

    def test_all_languages_drift(self):
        docs={k:v.replace('V29','V28') for k,v in fixture().items()}
        self.assertIn('edition-map',inspect(docs)['rules'])

    def test_mutations(self):
        cases=[
            ('README.en.md','| a | b |','','home-structure'),
            ('README.md','- [ ] four','- [x] four','roadmap-state'),
            ('README.ja.md','CHANGELOG.ja.md','CHANGELOG.md','locale-link'),
            ('README.en.md','docs/en/V26.md','docs/ja/V26.md','localized-doc'),
            ('README.ja.md','alt="x"','alt=""','image-labels'),
            ('README.md','settings.svg','old.svg','gallery'),
            ('README.md','SECURITY.md','other.md','rights-security'),
            ('README.en.md','README.ja.md','README.en.md','language-switch'),
            ('CHANGELOG.md','2026-12-22','2026-12-21','release-history'),
            ('CHANGELOG.en.md','174/174','173/174','test-reference'),
            ('CHANGELOG.en.md','zero errors','two errors','verification-status'),
            ('CHANGELOG.ja.md','未完了','完了','verification-status'),
            ('CHANGELOG.ja.md','- two','- four','shipped-items'),
            ('CHANGELOG.md','## v8','## v9','history-parity'),
            ('CHANGELOG.md','[x](README.md)','[x](README.md) [y](extra.md)','link-parity')
        ]
        for path,old,new,rule in cases:
            with self.subTest(rule=rule):
                docs=fixture()
                self.assertIn(old,docs[path])
                docs[path]=docs[path].replace(old,new,1)
                self.assertIn(rule,inspect(docs)['rules'])


if __name__=='__main__':
    unittest.main()

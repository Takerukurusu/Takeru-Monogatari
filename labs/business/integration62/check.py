"""Offline positive and negative checks. Inputs stay read-only."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from assemble import assemble, checked, replace


def verify(base, donor):
    case = TestCase()
    pins = json.loads(Path(__file__).with_name("pins.json").read_text())
    source = checked(base, pins["assembled"])
    with TemporaryDirectory() as temp:
        root = Path(temp)
        output = root / "out"
        assemble(base, donor, output)
        expected = set(pins["donor"]) | {"tools/test_panel_wire.mjs"}
        case.assertEqual({p.relative_to(output).as_posix() for p in output.rglob("*") if p.is_file()}, expected)
        page = (output / "sites-v23/app/page.tsx").read_bytes()
        case.assertEqual(sha256(page).hexdigest(), "6ef666ac6be6ef714e678d978e38e6207bd07ad9230cf3a59ed745c0262e9e30")
        for name in ("WeeklyReview", "LevelOutlook", "FinanceOutlook", "GarageOutlook",
                     "AnnualOutlook", "SaveOutlook", "ExploreOutlook", "AchievementOutlook"):
            case.assertEqual(page.count(b"<" + name.encode() + b" "), 1)
        case.assertIn(b"GaragePanel=onDemand", page)
        case.assertIn(b"<GaragePanel ", page)
        case.assertNotIn(b"<Garage ", page)
        for token in (b"<Calendar ", b"<ModulePanel ", b"=onDemand", b"<SiteImage ", b"SearchOpen(true)"):
            count = source["sites-v23/app/page.tsx"].encode().count(token)
            case.assertGreater(count, 0)
            case.assertEqual(page.count(token), count)
        with case.assertRaises(ValueError):
            assemble(base, donor, output)
        with case.assertRaises(ValueError):
            replace("match match", "match", "changed")
        with case.assertRaises(ValueError):
            replace("missing", "match", "changed")
        stale = root / "stale"
        for name, content in source.items():
            path = stale / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content.encode())
        (stale / "sites-v23/app/page.tsx").write_bytes(b"synthetic drift")
        with case.assertRaisesRegex(ValueError, "Input drift"):
            assemble(stale, donor, root / "no-output")
        case.assertFalse((root / "no-output").exists())
        with case.assertRaises(ValueError):
            assemble(base, donor, base / "nested")
        print("OK: overlay manifest, page digest, eight views, retained controls, rejection checks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("base", "donor"):
        parser.add_argument(key, type=Path)
    verify(**vars(parser.parse_args()))

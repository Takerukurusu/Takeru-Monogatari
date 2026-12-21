"""Generate a local overlay from two unbound, pinned trees. Standard library only."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import tempfile


def checked(root, pins):
    result = {}
    for name, digest in pins.items():
        if not re.fullmatch(r"(sites-v23/app|tools)/[a-z0-9_-]+\.(tsx?|mjs)", name):
            raise ValueError("Unexpected path")
        path = root / name
        if not path.resolve().is_relative_to(root.resolve()) or path.is_symlink():
            raise ValueError(f"Unsafe input {name}")
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError(f"Input drift in {name}")
        result[name] = raw.decode("utf-8")
    return result


def replace(text, anchor, value):
    if text.count(anchor) != 1:
        raise ValueError("Ambiguous or missing anchor")
    return text.replace(anchor, value)


def one(items):
    item, = items
    return item


def compose(page, donor):
    lines = donor.splitlines()
    start = lines.index(one(x for x in lines if x.startswith("import {moduleData,")))
    page = replace(page, 'import {moduleData,latestBackupDay} from "./module-adapter"',
                   "\n".join(lines[start:start + 9]))
    marker = one(x for x in page.splitlines() if x.startswith("const panelData=useMemo("))
    first = lines.index(one(x for x in lines if x.startswith("const weekly=useMemo(")))
    hooks = lines[first:first + 8]
    if not all("useMemo(()=>ready?" in x for x in hooks):
        raise ValueError("Missing load guard")
    page = replace(page, marker, "\n".join([marker] + hooks))

    def tag(name):
        return one(re.findall(r"<" + name + r"\b[^>]*?/>", donor))

    for anchor, name in [("<ModulePanel ja={ja} data={panelData}/>", "WeeklyReview"),
                         ("<Finance {...props}/>", "FinanceOutlook")]:
        page = replace(page, anchor, anchor + tag(name))
    level = one(x for x in lines if "<LevelOutlook " in x)
    page = replace(page, replace(level, tag("LevelOutlook"), ""), level)
    for anchor, name in [("<YearView ", "AnnualOutlook"), ("<Vault ", "SaveOutlook"),
                         ("<AchievementHall ", "AchievementOutlook")]:
        page = replace(page, anchor, tag(name) + anchor)
    for index, component, name, end in [(6, "GaragePanel", "GarageOutlook", ":view===7?settings()"),
                                         (11, "Explore", "ExploreOutlook", ":view===12?annual()")]:
        prefix = f"view==={index}?"
        page = replace(page, prefix + "<" + component + " ",
                       prefix + "<>" + tag(name) + "<" + component + " ")
        page = replace(page, end, "</>" + end)
    if page.count("6.0") != 3 or "const GaragePanel=onDemand" not in page:
        raise ValueError("Unexpected version or garage binding")
    return page.replace("6.0", "6.2")


def panel_test(test):
    old = one(x for x in test.splitlines() if "assert.match(page, /import" in x and "latestBackupDay" in x)
    test = replace(test, old, r'''  const bindings = page.match(/import\s*\{([^{}]+)\}\s*from\s*["']\.\/module-adapter["']/)
  assert.ok(bindings, "module adapter must be imported")
  const names = bindings[1].split(",").map(name => name.trim())
  for (const name of ["moduleData", "latestBackupDay", "weeklyData"]) {
    assert.ok(names.includes(name), name + " binding missing")
  }''')
    return replace(test, r"\/><Calendar/", r"\/><WeeklyReview ja=\{ja\} today=\{today\} data=\{weekly\}\/><Calendar/")


def assemble(base, donor, output):
    pins = json.loads(Path(__file__).with_name("pins.json").read_text())
    source = checked(base, pins["assembled"])
    data = checked(donor, pins["donor"])
    page = "sites-v23/app/page.tsx"
    panel = "tools/test_panel_wire.mjs"
    garage = "tools/test_v62_garage_outlook.mjs"
    data[page] = compose(source[page], data[page])
    data[panel] = panel_test(source[panel])
    data[garage] = replace(data[garage], "><Garage /,", "><GaragePanel /,")
    if output.exists() or output.is_symlink() or any(
            output.resolve().is_relative_to(p.resolve()) for p in (base, donor)):
        raise ValueError("Use a new output outside both inputs")
    with tempfile.TemporaryDirectory(dir=output.parent) as scratch:
        stage = Path(scratch) / "overlay"
        for path, content in data.items():
            target = stage / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content.encode())
        stage.rename(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("base", "donor", "output"):
        parser.add_argument(key, type=Path)
    assemble(**vars(parser.parse_args()))

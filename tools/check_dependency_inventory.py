"""Deterministic direct dependency ledger. No installs, network, or runtime data."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NOTICE = ROOT / "docs/assets/THIRD_PARTY_NOTICES.md"
START = "<!-- DIRECT-DEPENDENCIES:BEGIN -->"
END = "<!-- DIRECT-DEPENDENCIES:END -->"
WORKSPACES = ("sites-v23", "tools/browser-lab", "tools/tech-lab")

def inventory():
    rows = ["| Workspace | Scope | Package | Manifest | Locked | SPDX license |",
            "|---|---|---|---|---|---|"]
    total = 0
    for workspace in WORKSPACES:
        root = ROOT / workspace
        manifest = json.loads((root / "package.json").read_text())
        lock = json.loads((root / "package-lock.json").read_text())["packages"]
        for scope in ("dependencies", "devDependencies"):
            modules = manifest.get(scope, {})
            if modules != lock[""].get(scope, {}):
                raise ValueError(f"Manifest/lock mismatch: {workspace} {scope}")
            for name, requested in sorted(modules.items()):
                info = lock.get("node_modules/" + name, {})
                version, license = info.get("version"), info.get("license")
                if not version or not isinstance(license, str) or not license:
                    raise ValueError(f"Missing locked license/version: {workspace} {name}")
                if any("|" in item or "\n" in item for item in (name, requested, version, license)):
                    raise ValueError("Unsupported metadata; review manually")
                rows.append(f"| {workspace} | {scope} | {name} | {requested} | {version} | {license} |")
                total += 1
    return "\n".join(rows), total

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Refresh generated ledger after review")
    args = parser.parse_args()
    content = NOTICE.read_text()
    if content.count(START) != 1 or content.count(END) != 1:
        raise ValueError("One inventory block required")
    before, rest = content.split(START)
    _, after = rest.split(END)
    table, count = inventory()
    expected = before + START + "\n" + table + "\n" + END + after
    if args.write:
        NOTICE.write_text(expected)
    elif expected != content:
        raise SystemExit("Dependency ledger differs from lockfiles; review license changes, then run python3 -B tools/check_dependency_inventory.py --write")
    print(f"Direct dependency ledger: {count} rows, {len(WORKSPACES)} locked workspaces")
if __name__ == "__main__":
    main()

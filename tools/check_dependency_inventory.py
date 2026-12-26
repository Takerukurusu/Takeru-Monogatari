"""Deterministic dependency ledger + transitive license audit.

No installs, network, or runtime data. The direct-dependency table in
THIRD_PARTY_NOTICES.md must match the lockfiles, and every locked package
(direct or transitive) must carry an SPDX license from the reviewed set
below; a missing or unreviewed license fails closed so new license terms
get a human review before they can merge.
"""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NOTICE = ROOT / "docs/assets/THIRD_PARTY_NOTICES.md"
START = "<!-- DIRECT-DEPENDENCIES:BEGIN -->"
END = "<!-- DIRECT-DEPENDENCIES:END -->"
WORKSPACES = ("sites-v23", "tools/browser-lab", "tools/tech-lab")
# Reviewed 2026-12-27 against all three lockfiles (764 locked packages).
# Copyleft entries are accounted for: sharp/libvips LGPL platform binaries
# (server-side image optimization via next, not client JS), MPL-2.0 dev-only
# tooling, CC-BY-4.0 caniuse-lite build-time data. Anything outside this set
# must be reviewed and added here deliberately, never auto-accepted.
REVIEWED_LICENSES = frozenset({
    "0BSD", "Apache-2.0", "Apache-2.0 AND LGPL-3.0-or-later",
    "Apache-2.0 AND LGPL-3.0-or-later AND MIT", "BlueOak-1.0.0",
    "BSD-2-Clause", "BSD-3-Clause", "CC-BY-4.0", "CC0-1.0", "ISC",
    "LGPL-3.0-or-later", "MIT", "MIT OR Apache-2.0", "MPL-2.0", "Python-2.0",
})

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

def transitive_audit():
    total, problems = 0, []
    for workspace in WORKSPACES:
        lock = json.loads((ROOT / workspace / "package-lock.json").read_text())["packages"]
        for path, info in sorted(lock.items()):
            if not path:
                continue
            total += 1
            license = info.get("license")
            if not isinstance(license, str) or not license:
                problems.append(f"{workspace} {path}: missing SPDX license")
            elif license not in REVIEWED_LICENSES:
                problems.append(f"{workspace} {path}: unreviewed license {license!r}")
    if problems:
        raise ValueError("Transitive license audit failed:\n" + "\n".join(problems))
    return total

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
    audited = transitive_audit()
    expected = before + START + "\n" + table + "\n" + END + after
    if args.write:
        NOTICE.write_text(expected)
    elif expected != content:
        raise SystemExit("Dependency ledger differs from lockfiles; review license changes, then run python3 -B tools/check_dependency_inventory.py --write")
    print(f"Direct dependency ledger: {count} rows, {len(WORKSPACES)} locked workspaces; "
          f"transitive license audit: {audited} locked packages, all reviewed")
if __name__ == "__main__":
    main()


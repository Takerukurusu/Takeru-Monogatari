"""Optional Playwright check. Run against the generated file in fresh offline contexts."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
    for width in (320, 390, 430, 768):
        page = browser.new_page(viewport={"width": width, "height": 844},
                                offline=True, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda r: errors.append("external") if not r.url.startswith("file:") else None)
        page.goto(Path(sys.argv[1]).resolve().as_uri())
        page.click('[data-op="new"]')
        page.click('[data-op="take"]')
        page.click('[data-op="finish"]')
        assert '30 / 100 XP' in page.inner_text('#hud')
        for lang in ('zh', 'ja', 'en'):
            page.select_option('#lang', lang)
            for i in range(5):
                page.click(f'nav [data-n="{i}"]')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        with page.expect_download() as download:
            page.click('[data-op="export"]')
        page.reload()
        assert '30 / 100 XP' in page.inner_text('#hud')
        page.set_input_files('#file', download.value.path())
        page.wait_for_selector('[data-op="restore"]')
        assert not errors, errors
        page.context.close()
    browser.close()

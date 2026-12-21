"""Optional offline browser regression. Pass a locally generated demo file."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
    for width in [320,353,390,430,768]:
        page = browser.new_page(viewport={"width":width,"height":844},offline=True,reduced_motion="reduce")
        errors = []
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda r:errors.append("external") if not r.url.startswith("file:") else None)
        page.goto(Path(sys.argv[1]).resolve().as_uri())
        assert page.locator("#date option").count()==36
        assert page.locator(".stat").count()==9
        for i in [0,11,23,35]:
            page.select_option("#date",str(i))
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.focus("#next")
            page.keyboard.press("Enter")
            assert page.inner_text("#counter").startswith("2 /")
            page.click("#back")
            page.click("#play")
            assert page.inner_text("#play")=="暂停"
            page.click("#play")
        assert not errors,errors
        print(width,"PASS")
        page.close()
    browser.close()

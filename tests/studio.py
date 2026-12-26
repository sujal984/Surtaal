"""Run against a local Surtaal server with python tests/studio.py [base URL]."""
import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1] if len(sys.argv)>1 else "http://localhost:3000"
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 840})
    errors = []
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    page.set_default_timeout(8000)
    def button(name):
        return page.get_by_role("button",name=name,exact=True)
    page.goto(base+"/play/piano",wait_until="networkidle",timeout=60000)
    button("Record").click()
    page.keyboard.down("a")
    page.wait_for_timeout(800)
    assert page.locator(".take-meter [data-lit=true]").count()>0
    page.keyboard.up("a")
    page.wait_for_timeout(450)
    button("Finish take").click()
    button("Play take").wait_for()
    button("Rename take").click()
    page.get_by_label("Take name").fill("Morning practice")
    button("Save name").click()
    expect(page.locator(".take-actions option")).to_contain_text("Morning practice")
    page.reload(wait_until="networkidle")
    page.get_by_role("button",name="My takes").click()
    expect(page.locator(".take-actions option")).to_contain_text("Morning practice")
    button("Loop take").click()
    page.get_by_label("Take speed").select_option("0.75")
    button("Play take").click()
    page.wait_for_timeout(450)
    assert float(page.get_by_label("Take position").input_value())>0
    page.keyboard.press("Escape")
    button("Play take").wait_for()
    with page.expect_download() as event:
        button("Download take").click()
    assert event.value.path().stat().st_size>1000
    page.set_viewport_size({"width":360,"height":800})
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    button("Delete take").click()
    button("Delete").click()
    expect(page.locator(".take-tray")).to_contain_text("No microphone")
    page.get_by_role("button",name="My takes").click()
    button("Practice").click()
    button("Guided exercises").click()
    steps=page.get_by_role("list",name="Exercise steps")
    expect(steps.locator("li")).to_have_count(5)
    button("Listen").click()
    page.wait_for_timeout(850)
    expect(steps.locator("[aria-current]")).to_contain_text("D")
    button("Stop preview").click()
    page.keyboard.press("s")
    expect(page.locator(".drill-summary")).to_contain_text("Try C again")
    for k in "asdfg":
        page.keyboard.press(k)
    expect(page.locator(".drill-summary")).to_contain_text("83% accuracy")
    button("Again").click()
    for k in "asdfg":
        page.keyboard.press(k)
    expect(page.locator(".drill-summary")).to_contain_text("Best 100%")
    button("Next exercise").click()
    expect(steps.locator("li")).to_have_count(9)
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    page.reload(wait_until="networkidle")
    button("Practice").click()
    button("Guided exercises").click()
    expect(page.locator(".drill-summary")).to_contain_text("2 completed")
    button("Progress").click()
    expect(page.locator(".practice-progress")).to_contain_text("1 of 4 exercises completed")
    page.get_by_role("button",name="Five notes Best 100%").click()
    expect(steps.locator("li")).to_have_count(5)
    assert not errors, errors
    browser.close()
    print("Studio checks passed")

"""Record two takes and verify mixer playback, persistence and WAV samples."""
import array
import math
import sys
import wave
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1] if len(sys.argv)>1 else "http://localhost:3000"
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":1280,"height":850})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    def button(name):
        return page.get_by_role("button",name=name,exact=True)
    def export():
        with page.expect_download(timeout=20000) as event:
            button("Export WAV").click()
        with wave.open(str(event.value.path()),"rb") as audio:
            assert audio.getparams()[:3] == (2,2,44100)
            data = array.array("h", audio.readframes(audio.getnframes()))
        def level(start):
            samples = data[int(start*88200):int((start+.3)*88200)]
            return math.sqrt(sum(n*n for n in samples)/max(1,len(samples)))
        return len(data)/88200,level(.2),level(3.2)
    page.goto(base+"/play/piano",wait_until="networkidle",timeout=60000)
    for note in ("a","g"):
        button("Record").click()
        page.keyboard.down(note)
        page.wait_for_timeout(750)
        page.keyboard.up(note)
        page.wait_for_timeout(400)
        button("Finish take").click()
        button("Play take").wait_for()
    button("Mixer").click()
    page.get_by_label("Add take to mix").select_option(index=1)
    offset=page.get_by_label("Offset seconds track 2")
    expect(offset).to_be_enabled()
    offset.fill("3")
    offset.press("Enter")
    button("Align starts").click()
    assert abs(float(offset.input_value()))<1
    button("Undo alignment").click()
    expect(offset).to_have_value("3")
    button("Play mix").click()
    page.wait_for_timeout(400)
    assert float(page.get_by_label("Mix position").input_value()) > .1
    button("Mute track 2").click()
    page.keyboard.press("Escape")
    expect(button("Play mix")).to_be_enabled()
    muted=export()
    assert muted[0]<3 and muted[1]>5,muted
    button("Mute track 2").click()
    button("Solo track 2").click()
    isolated=export()
    assert isolated[1]==0 and isolated[2]>5,isolated
    button("Solo track 2").click()
    mixed=export()
    assert mixed[1]>5 and mixed[2]>5,mixed
    page.get_by_label("Volume track 1").press("Home")
    quiet=export()
    assert quiet[1]==0 and quiet[2]>5,quiet
    page.reload(wait_until="networkidle")
    button("Mixer").click()
    expect(offset).to_have_value("3")
    expect(page.get_by_label("Volume track 1")).to_have_value("0")
    page.set_viewport_size({"width":360,"height":800})
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    button("Remove track 2").click()
    expect(button("Export WAV")).to_be_disabled()
    page.get_by_role("button",name="My takes").click()
    expect(page.locator(".take-actions option")).to_have_count(2)
    assert not errors, errors
    browser.close()
    print("Mixer checks passed",muted,isolated,mixed,quiet)

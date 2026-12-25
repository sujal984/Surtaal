from playwright.sync_api import sync_playwright, expect
import sys
base="http://localhost:"+sys.argv[1]+"/play/"
with sync_playwright() as pw:
 b=pw.chromium.launch()
 page=b.new_page(has_touch=True)
 page.set_default_timeout(5000)
 errors=[]
 page.on("pageerror",lambda ex:errors.append(str(ex)))
 def visit(id):
  page.goto(base+id,wait_until="networkidle")
 def button(name):
  return page.get_by_role("button",name=name,exact=True).first
 visit("tabla")
 page.evaluate("""()=>{
 window.events=[]
 window.addEventListener('stroke',e=>events.push(e.detail))
 window.samples=[]
 let start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){samples.push([performance.now(),args[0]]);start.apply(this,args)}
 }""")
 page.keyboard.press("d")
 assert page.evaluate("new Set(samples.map(a=>a[1])).size")==1
 assert page.evaluate("events.length")==1
 page.wait_for_timeout(100)
 page.evaluate("""()=>{for(let i=0;i<12;i++){for(const kind of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(kind,{code:'KeyK'}))}}""")
 assert page.evaluate("events.length")==13
 assert page.evaluate("samples.length")==14
 assert page.locator('circle[r="10"]').count()>=12
 print("Warm dispatch ms",page.evaluate("events.slice(1).map((e,i)=>+(samples[i+2][0]-e.time).toFixed(2))"))
 page.wait_for_timeout(150)
 page.keyboard.down("a")
 page.keyboard.down("k")
 assert page.locator("section strong").inner_text()=="Dhin"
 page.keyboard.up("a")
 page.keyboard.up("k")
 page.wait_for_timeout(100)
 page.keyboard.press("a")
 page.wait_for_timeout(100)
 page.keyboard.press("k")
 assert page.locator("section strong").inner_text()=="Tin"
 button("Practice").click()
 button("Start").click()
 page.wait_for_timeout(780)
 assert page.locator("aside b[data-on=true]").inner_text().startswith("2")
 button("Pause").click()
 button("Duo").click()
 button("Split").click()
 page.keyboard.press("a")
 page.keyboard.press("j")
 assert page.locator('section strong').all_inner_texts()==['Ge','C4']
 page.keyboard.press("Escape")
 expect(page.locator('circle[r="10"]')).to_have_count(0)
 visit("piano")
 for k in "asd":page.keyboard.down(k)
 page.keyboard.up("a")
 page.wait_for_timeout(400)
 assert page.locator("section button[data-on=true][aria-label^='Piano ']").count()==2
 page.evaluate("window.dispatchEvent(new Event('blur'))")
 expect(page.locator("section button[data-on=true][aria-label^='Piano ']")).to_have_count(0)
 page.keyboard.up("s");page.keyboard.up("d")
 page.keyboard.press("x");page.keyboard.press("a")
 assert page.locator("section strong").inner_text()=="C5"
 visit("tabla")
 button("Settings").click()
 page.get_by_label("Shortcut Ge",exact=True).press("b")
 button("Close").click()
 page.keyboard.press("b")
 assert page.locator("section strong").inner_text()=="Ge"
 visit("tabla")
 page.evaluate("()=>{Object.defineProperty(AudioContext.prototype,'state',{get:()=> 'suspended'});AudioContext.prototype.resume=()=>Promise.reject(new Error('blocked'))}")
 page.keyboard.press("b")
 button("Interrupted · Retry").wait_for()
 assert not errors,errors
 print("Interaction checks passed")
 b.close()

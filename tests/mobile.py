from playwright.sync_api import sync_playwright, expect
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch()
 page=b.new_page(viewport={"width":360,"height":740},is_mobile=True,has_touch=True,device_scale_factor=2)
 errors=[]
 page.on("pageerror",lambda ex:errors.append(str(ex)))
 for url in sys.argv[1:]:
  page.goto(url,wait_until="networkidle")
  assert page.url.endswith('/play/tabla')
  page.evaluate("""()=>{window.strokes=[];window.addEventListener('stroke',e=>strokes.push(e.detail.i))}""")
  c=page.context.new_cdp_session(page)
  def point(x,y,n):
   return page.locator('section svg[aria-label]').first.evaluate('(s,p)=>{let a=new DOMPoint(p[0],p[1]).matrixTransform(s.getScreenCTM());return {x:a.x,y:a.y,id:p[2]}}',[x,y,n])
  c.send("Input.dispatchTouchEvent",dict(type="touchStart",touchPoints=[point(246,125,1),point(817,130,2)]))
  expect(page.locator('circle[r="10"]')).to_have_count(2)
  c.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
  assert page.evaluate('strokes.length')==2
  page.evaluate("""()=>{window.dispatchEvent(new Event('pagehide')); Object.defineProperty(document,'hidden',{configurable:true,value:true});}""")
  page.keyboard.press("s")
  assert page.evaluate('strokes.length')==2
  page.evaluate("""()=>{delete document.hidden;Object.defineProperty(document,'hasFocus',{value:()=>false})}""")
  page.keyboard.press('j')
  assert page.evaluate('strokes.length')==2
  page.goto(url+'/play/damru',wait_until='networkidle')
  page.evaluate("""()=>{window.hits=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t){hits.push(t);start.call(this,t)}}""")
  page.get_by_role("button",name='Damru Shake S').tap()
  print(url,page.evaluate('hits'),flush=True)
  assert page.evaluate('hits.length===2&&Math.abs(hits[1]-hits[0]-.1)<.001')
  page.set_viewport_size({"width":812,"height":375})
  page.screenshot(path="docs/landscape.png")
  page.set_viewport_size({"width":360,"height":740})
 print(errors)
 assert not errors
 b.close()

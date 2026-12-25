from playwright.sync_api import sync_playwright
import sys
base='http://localhost:'+ (sys.argv[1] if len(sys.argv)>1 else '3000')
with sync_playwright() as pw:
 b=getattr(pw,sys.argv[2] if len(sys.argv)>2 else 'chromium').launch()
 touch=len(sys.argv)<3 or sys.argv[2]!='firefox'
 page=b.new_context(has_touch=touch).new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/play/tabla',wait_until="networkidle")
 page.set_default_timeout(4500)
 for w,h in [(360,740),(390,844),(768,1024),(844,390),(1024,768),(1440,900)]:
  page.set_viewport_size(dict(width=w,height=h))
  page.wait_for_timeout(120)
  assert page.evaluate("document.body.scrollWidth<=innerWidth")
  if w in [360,1440]: page.screenshot(path=f'docs/{w}.png',full_page=True)
 def point(x,y):
  return page.locator('section svg[aria-label]').first.evaluate('(s,p)=>{let a=new DOMPoint(...p).matrixTransform(s.getScreenCTM());return [a.x,a.y]}',[x,y])
 def tap(x,y):(page.touchscreen.tap if touch else page.mouse.click)(*point(x,y))
 tap(520,140)
 assert not page.locator("section strong").count()
 tap(816,130)
 assert page.locator("section strong").inner_text()=="Tin"
 page.keyboard.press("d")
 assert page.locator("section strong").inner_text()=="Dha"
 assert page.locator('circle[r="10"]').count()>=2
 page.get_by_role('button',name='Instruments',exact=True).click()
 page.get_by_placeholder('Find an instrument').fill("damru")
 page.keyboard.press('Enter')
 page.wait_for_url('**/damru')
 page.wait_for_load_state("networkidle")
 tap(250,220)
 assert page.locator('section strong').inner_text()=="Left"
 page.screenshot(path='docs/damru.png')
 for name in ['piano','harmonium','kit','dholak','cajon','sitar','violin','bansuri','xylophone','guitar','bass']:
  page.goto(base+'/play/'+name,wait_until='networkidle')
  page.keyboard.press('1' if name in ['guitar','bass'] else 'a')
  assert page.locator('section strong').count(),name
  page.keyboard.press('Escape')
  if name=='guitar':
   page.mouse.move(*point(200,350));page.mouse.down();page.mouse.move(*point(200,150));page.mouse.up()
   assert page.locator('section strong').inner_text().startswith("E4")
 print(errors)
 assert not errors
 b.close()

from playwright.sync_api import sync_playwright,expect
import sys
with sync_playwright() as p:
 b=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
 page=b.new_page(has_touch=True)
 errs=[]
 page.on('pageerror',lambda ex:errs.append(str(ex)))
 page.set_default_timeout(15000)
 base=sys.argv[1] if len(sys.argv)>1 else 'http://192.168.1.14:3000'
 for name in 'tabla damru bongos manjira marimba piano harmonium guitar bass kit sitar dholak cajon bansuri xylophone violin electric electricpiano tanpura shehnai flute organ pad santoor kalimba harp mridangam dhol congas shaker tambourine'.split():
  page.goto(base+'/play/'+name,wait_until='networkidle')
  if name=='tabla':page.get_by_role('button',name='3D view').tap()
  page.get_by_text('Reset view').wait_for()
  c=page.locator('canvas')
  page.wait_for_timeout(300)
  assert c.evaluate('c=>c.width>0')
  if name in ['tabla','damru','bongos','piano','violin']:
   c.screenshot(path='docs/'+name+'-3d.png')
  if name=='tabla':
   r=c.bounding_box()
   page.touchscreen.tap(r['x']+r['width']*.32,r['y']+r['height']*.5)
   expect(page.locator('section strong')).to_have_count(1)
  print(name,flush=True)
 print(errs)
 assert not errs
 b.close()

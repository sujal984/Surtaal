from playwright.sync_api import sync_playwright
import time
with sync_playwright() as p:
 b=p.chromium.launch()
 page=b.new_page()
 page.goto('http://localhost:3111/play/tabla',wait_until='networkidle')
 c=page.context.new_cdp_session(page)
 page.evaluate("""()=>{window.live=0;window.max=0;for(const proto of [OscillatorNode.prototype,AudioBufferSourceNode.prototype]){const start=proto.start;proto.start=function(...args){window.max=Math.max(++window.live,window.max);this.addEventListener('ended',()=>window.live--);start.apply(this,args)}}}""")
 t=time.monotonic()
 for n in range(301):
  page.keyboard.press('a')
  if n%60==0:
   c.send('HeapProfiler.collectGarbage')
   print(n,c.send('Memory.getDOMCounters'),c.send('Runtime.getHeapUsage')['usedSize'],page.evaluate('[live,max]'),flush=True)
  time.sleep(max(0,t+n+1-time.monotonic()))
 page.keyboard.press('Escape')
 page.wait_for_timeout(500)
 print(page.evaluate('[live,max]'))
 b.close()


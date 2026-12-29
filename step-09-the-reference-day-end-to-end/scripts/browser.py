from playwright.sync_api import sync_playwright
import sys,os,uuid
stream,phase=sys.argv[1:]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':950,'height':950},ignore_https_errors=True)
 page.set_default_timeout(15000)
 for attempt in range(4):
  response=page.goto('https://ambient-step-09-worker.aiagentixz.workers.dev/desk?stream='+stream+'&probe='+str(uuid.uuid4()))
  if response.status==200: break
  page.wait_for_timeout(1200)
 page.get_by_placeholder('Access key').fill(os.environ['SUNRISE_KEY'])
 page.keyboard.press('Enter')
 page.get_by_text('View details →' if phase=='07:30' else 'Review decision →').first.click()
 page.get_by_text('Opening balance' if phase=='07:30' else 'Evidence & revision history',exact=False).wait_for()
 if phase!='07:30':
  page.get_by_text('Evidence & revision history').click()
  assert ('2027-03-08' in page.locator('body').inner_text())==(phase=='08:30')
 assert not page.locator('input[type=password]').count()
 page.screenshot(path='verification/browser/'+os.environ.get('LABEL',stream.split('-day')[0])+'-'+phase.replace(':','')+'.png',full_page=True)

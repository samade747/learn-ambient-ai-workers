from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for org,owner in [('sunrise','Nadia'),('crescent','Bilal')]:
  page=b.new_page(viewport={'width':980,'height':910},ignore_https_errors=True)
  page.goto('https://ambient-step-10-worker.aiagentixz.workers.dev/desk')
  page.get_by_placeholder('Owner access key').fill(os.environ[org.upper()+'_KEY'])
  page.keyboard.press('Enter')
  page.get_by_text('Accountable to '+owner).wait_for(timeout=12000)
  assert not page.locator('input').input_value()
  if org=='sunrise':
   assert page.get_by_text('Paused for Nadia').count()
  else:
   assert 'MF-2291' not in page.locator('body').inner_text()
  page.screenshot(path='verification/'+org+'.png')
  page.close()
  print(org,'passed')

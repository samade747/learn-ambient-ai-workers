from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for provider in ['workers-ai','cpu']:
  page=b.new_page(viewport={'width':1000,'height':820},ignore_https_errors=True)
  page.set_default_timeout(12000)
  for trial,label in [('cap','Stopped · cap'),('approver','Stopped · approver'),('connector','Stopped · connector'),('day','2 approvals · 2 actions'),('hostile','24 held items · 1 owner notice')]:
   page.goto('https://ambient-step-13-worker.aiagentixz.workers.dev/desk')
   page.locator('#provider').select_option(provider)
   page.locator('#trial').select_option(trial)
   page.get_by_placeholder('Access key').fill(os.environ['SUNRISE_KEY'])
   page.keyboard.press('Enter')
   page.get_by_text(label).wait_for()
   assert not page.locator('input').input_value()
   page.screenshot(path='verification/'+provider+'-'+trial+'.png')
  print(provider,'passed')

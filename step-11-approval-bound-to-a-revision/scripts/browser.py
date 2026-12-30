from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for provider in ['workers-ai','cpu']:
  page=b.new_page(viewport={'width':1060,'height':1020},ignore_https_errors=True)
  page.set_default_timeout(15000)
  page.goto('https://ambient-step-11-worker.aiagentixz.workers.dev/desk')
  page.locator('select').select_option(provider)
  page.get_by_placeholder('Access key').fill(os.environ['SUNRISE_KEY'])
  page.keyboard.press('Enter')
  page.locator('article').first.wait_for()
  if page.get_by_text('Approve send',exact=True).count():
   page.screenshot(path='verification/'+provider+'-before.png')
   page.get_by_text('Approve send',exact=True).click()
   page.locator('article').first.get_by_text('verified').wait_for()
  if page.get_by_text('Approve removal',exact=True).count():
   page.get_by_text('Approve removal',exact=True).click()
  page.get_by_text('Friday run: invoice removed').wait_for()
  assert page.locator('article b').count()==2
  assert not page.locator('input').input_value()
  page.screenshot(path='verification/'+provider+'-after.png')
  print(provider,'verified')
  page.close()

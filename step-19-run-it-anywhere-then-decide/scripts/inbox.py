"""Read-only smoke checks on the deployed simulation inbox."""
from playwright.sync_api import sync_playwright
import os
root='https://ambient-step-19-worker.aiagentixz.workers.dev'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=b.new_page(viewport={'width':1000,'height':860},ignore_https_errors=True)
    for role in ['CRESCENT_KEY','SUNRISE_KEY']:
        page.goto(root+'/inbox')
        page.locator('#batch').fill('audit13-workers-ai-match')
        page.locator('#key').fill(os.environ[role])
        page.locator('[data-op=state]').click()
        expected='Check access' if role=='CRESCENT_KEY' else 'Approved by Nadia'
        page.get_by_text(expected,exact=False).wait_for()
        page.locator('#key').evaluate("e=>e.value=''")
    page.screenshot(path='trace.png')
    page.goto(root+'/takeover#human13')
    assert not page.locator('#link').is_visible()
    assert not page.locator('#owner').is_visible()
    page.locator('#key').fill(os.environ['SUNRISE_KEY'])
    page.locator('[data-op=view]').click()
    page.get_by_text('Check access',exact=False).wait_for()
    assert not page.locator('#link').get_attribute('href')
    b.close()

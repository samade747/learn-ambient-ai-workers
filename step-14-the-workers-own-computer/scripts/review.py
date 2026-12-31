from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1050,'height':760},ignore_https_errors=True)
    page.set_default_timeout(11000)
    page.goto('https://ambient-step-14-worker.aiagentixz.workers.dev/close')
    for role in ['CRESCENT_KEY','IMRAN_REVIEW_KEY']:
        page.get_by_placeholder('Reviewer key').fill(os.environ[role])
        page.keyboard.press('Enter')
        page.get_by_text('Check your reviewer access' if role=='CRESCENT_KEY' else 'No workbook released').wait_for()
        assert not page.locator('#download').is_visible()
        assert not page.locator('input').input_value()
    page.screenshot(path='trace.png')
    browser.close()

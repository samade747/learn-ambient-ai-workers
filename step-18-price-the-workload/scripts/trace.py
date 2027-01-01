"""Render the saved allowance drill and price estimates offline."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
runs=json.loads(Path('verification/allowance.json').read_text())
costs=json.loads(Path('benchmarks/models/workload.json').read_text())
price=runs['before']['plan']['price']
table=''.join(f"<tr><td>{x['scale']}×</td><td>{x['runs']}</td><td>{x['minutes']} min</td><td>{x['full']:,.2f}</td><td>{100*(price-x['full'])/price:.2f}%</td></tr>" for x in costs['scenarios'])
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1080,'height':670},device_scale_factor=1.5)
    page.set_content(f"""<style>body{{margin:50px 58px;background:#f6f5ef;color:#112f37;font:20px Arial}}header,footer{{font:bold 16px monospace;color:#006256}}h1{{font:bold 43px Georgia;margin:25px 0 18px}}table{{border-collapse:collapse;width:100%;margin:26px 0;background:white}}td,th{{padding:14px 17px;text-align:left;border-bottom:1px solid #ccd9d8}}th{{background:#163542;color:white}}td:last-child{{color:#006256;font-weight:bold}}article{{background:#d3ece3;padding:20px;line-height:1.6;margin:24px 0}}</style>
    <header>LEDGER DESK &nbsp; / &nbsp; STEP 18 &nbsp; / &nbsp; TEST PRICE · 01 JAN 2027</header>
    <h1>PKR {price:,} per shop for 350 monthly runs</h1>
    Estimated monthly cost including review time · 30% target margin
    <table><tr><th>Load</th><th>Runs</th><th>Review</th><th>Cost in PKR</th><th>Margin</th></tr>{table}</table>
    <article>280 · One warning &nbsp; → &nbsp; {runs['restart']['status']['used']} · Routine work queued after restart<br>{runs['urgent']['status']['used']} · Urgent payroll failure flagged in the owner inbox</article>
    <footer>Synthetic rehearsal · No customer charged · No payment authorized</footer>""")
    page.screenshot(path='trace.png',full_page=True)
    browser.close()

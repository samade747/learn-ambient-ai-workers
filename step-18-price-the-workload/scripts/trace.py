"""Render the saved synthetic results in Chromium."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
runs = json.loads(Path('benchmarks/product/results.json').read_text())
rows = []
for lane in ['files','connector']:
    for provider in ['workers-ai','cpu']:
        cells = []
        for batch in ['match17','match17b']:
            group = [x for x in runs if (x['lane'],x['provider'],x['batch'])==(lane,provider,batch)]
            cells.append(f"{sum(t['accepted'] for t in group)} / {len(group)}")
        rows.append(f"<tr><td>{lane.title()}</td><td>{provider}</td><td>{cells[0]}</td><td>{cells[1]}</td></tr>")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1050,'height':685},device_scale_factor=1.5)
    page.set_content(f"""<style>body{{margin:44px 58px;background:#f6f5ef;color:#112f37;font:20px Arial}}header,footer{{font:bold 16px monospace;color:#006256}}h1{{font:bold 43px Georgia;margin:24px 0 16px}}table{{border-collapse:collapse;width:100%;margin:26px 0;background:white}}td,th{{padding:14px 17px;text-align:left;border-bottom:1px solid #ccd9d8}}th{{background:#163542;color:white}}td:nth-child(3){{color:#983719}}td:last-child{{color:#006256;font-weight:bold}}article{{background:#d3ece3;padding:19px;line-height:1.55;margin:22px 0}}</style>
    <header>LEDGER DESK &nbsp; / &nbsp; STEP 18 &nbsp; / &nbsp; 01 JAN 2027</header>
    <h1>Two deliveries of the same synthetic files</h1>
    Reference day, five quiet days and a hostile batch · Three repetitions each
    <table><tr><th>Delivery</th><th>Provider</th><th>Initial</th><th>Corrected</th></tr>{''.join(rows)}</table>
    <article>Field order and source transport blocked the first deployment.<br>The corrected deployment kept the original files and permissions.</article>
    <footer>Duet and Dots · No matched outputs available for comparison</footer>""")
    page.screenshot(path='trace.png',full_page=True)
    browser.close()

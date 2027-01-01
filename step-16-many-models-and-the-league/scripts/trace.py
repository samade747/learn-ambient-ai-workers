"""Render the saved synthetic day and the paired league in Chromium."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

week = json.loads(Path('verification/shadow.json').read_text())
league = json.loads(Path('benchmarks/models/league.json').read_text())
sample = next(x for x in week['runs'] if x['index']==0 and x['plan']=='challenger')
a,b = sample['calls']
assert sample['accepted'] and a['provider']=='cpu' and b['provider']=='workers-ai'
record=sample['handoff']
table=''.join(f"<tr><td>{r['duty'].title()}</td><td>{r['plan'].title()}</td><td>{r['accepted']} / {r['attempted']}</td><td>{r['pass']} / {r['n']}</td><td>{r['modelNanoUSDPerAccepted']:,.0f}</td></tr>" for row in league['rows'] for r in row['pair'])
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1130,'height':800},device_scale_factor=1.5)
    page.set_content(f"""<style>body{{margin:45px 58px;background:#f6f5ef;color:#112f37;font:20px Arial}}header,footer{{font: bold 16px monospace;color:#006256}}h1{{font: bold 45px Georgia;margin:23px 0 18px}}table{{border-collapse:collapse;width:100%;margin:26px 0;background:white}}td,th{{padding:13px 17px;text-align:left;border-bottom:1px solid #ccd9d8}}th{{background:#163542;color:white}}tr:nth-child(odd) td:nth-child(3){{color:#983719;font-weight:bold}}article{{background:#d3ece3;padding:20px;line-height:1.6;margin:22px 0}}footer{{margin:26px 0}}</style>
    <header>LEDGER DESK &nbsp; / &nbsp; STEP 16 &nbsp; / &nbsp; SYNTHETIC SHADOW DAY 1</header>
    <h1>Qwen classified the bill. Scout drafted the review.</h1>
    CPU Qwen · {a['latencyMs']} ms &nbsp; → &nbsp; {record['duty']} · {record['kind']} · PKR {record['amount']:,} &nbsp; → &nbsp; Workers AI Scout · {b['latencyMs']} ms
    <article>{sample['draft']}<br>Shadow only · No message or payment sent</article>
    <table><tr><th>Duty</th><th>Route</th><th>Accepted</th><th>Pass⁵</th><th>Model nUSD / accepted</th></tr>{table}</table>
    <b>Keep Scout on both duties.</b> The challenger failed six quiet days in shadow.<br>Review minutes and full cost remain unknown.
    <footer>01 JAN 2027 &nbsp; / &nbsp; CI {league['batch']} &nbsp; / &nbsp; 6 cases × 5 trials × 2 routes</footer>""")
    page.screenshot(path='trace.png',full_page=True)
    browser.close()

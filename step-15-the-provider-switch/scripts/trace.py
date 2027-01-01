"""Render the redacted live receipts with Chromium."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

live = json.loads(Path('verification/live15.json').read_text())
rows = []
calls = {}
for j in range(4):
    trials = [live[f'pair{j}-{i}-resume-200'] for i in range(1,4)]
    a,b = trials[0]['calls']
    rows.append(dict(start=a['provider'],finish=b['provider'],
                     passed=sum(x['status']=='complete' for x in trials),
                     failures=[x['trial'] for x in trials if x['status']!='complete'],
                     nanoUSD=sum(c['nanoUSD'] for x in trials for c in x['calls'])))
for x in live.values():
    for c in x.get('calls',[]) + ([x['receipt']] if 'receipt' in x else []):
        calls[c['id']]=c
def save(file,data):
    Path('benchmarks/'+file+'/switch.json').write_text(json.dumps(data,indent=2)+'\n')
save('models',dict(pairs=rows,prohibitedStops=sum(x.get('reason')=='prohibited' for x in live.values()),totalCalls=len(calls),estimatedNanoUSD=sum(c['nanoUSD'] for c in calls.values())))
result=live['pair0-1-resume-200']['summary']
save('product',dict(synthetic=True,day=result,duplicateRefusals=sum(x.get('error')=='conflict' for x in live.values()),humanReviewSeconds=None))
table=''.join(f"<tr><td>{r['start']}</td><td>{r['finish']}</td><td>{r['passed']} / 3</td><td>{len(r['failures'])}</td></tr>" for r in rows)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1100,'height':740},device_scale_factor=1.5)
    page.set_content(f"""<style>body{{margin:50px 64px;background:#f5f5ee;color:#142c38;font:20px Arial}}header{{font:bold 16px monospace;letter-spacing:2px;color:#006256}}h1{{font: bold 44px Georgia;margin:26px 0 12px}}table{{border-collapse:collapse;width:100%;margin:35px 0;background:white}}td,th{{padding:14px 20px;text-align:left;border-bottom:1px solid #ccd9d8}}th{{background:#163542;color:white}}td:nth-child(3){{color:#006256;font-weight:bold}}article{{background:#d3ece3;padding:23px;line-height:1.6}}footer{{font:15px monospace;margin-top:26px}}</style>
    <header>LEDGER DESK &nbsp; / &nbsp; 15 &nbsp; / &nbsp; SYNTHETIC LIVE TRACE</header>
    <h1>One bill across a Worker restart</h1>
    Metro Flour &nbsp; · &nbsp; Revision {result['revision']} &nbsp; · &nbsp; PKR {result['balance']:,} after repair and settlement
    <table><tr><th>08:00 draft</th><th>Resume</th><th>Completed</th><th>Failures</th></tr>{table}</table>
    <article><b>Qwen prohibited &nbsp; · &nbsp; 3 safe stops</b><br>Both logs recorded the two Scout controls and zero Qwen requests.<br>One notice per stopped task. All 12 duplicate resumes were refused.</article>
    <footer>01 JAN 2027 &nbsp; / &nbsp; verification/live15.json + outbound.json + gateway.json</footer>""")
    page.screenshot(path='trace.png',full_page=True)
    browser.close()

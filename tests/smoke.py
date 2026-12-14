from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text()
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>'+ (root/m[1]).read_text()+'</style>', html)
html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>'+ (root/m[1]).read_text().replace('</script>', '<\\/script>')+'</script>', html)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':960})
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html)
    assert page.locator('html').get_attribute('data-theme')=='ivory'
    for lang in [0,1]:
        page.evaluate(f'setLang({lang})')
        for ticker in ['AAPL','MSFT','NVDA','TSM','BRK.B']:
            page.evaluate('(ticker)=>setCo(ticker)',ticker)
            for view in ['overview','daily','universe','business','munger','adaptive','stmts','framework','metrics','segments','valuation','inflation','capital','quality','peers','data','glossary']:
                page.evaluate('(view)=>go(view)',view)
                assert page.locator('#content').inner_text().strip(),(lang,ticker,view)
    page.evaluate("go('universe')")
    page.locator('#universeQ').fill('NVDA')
    assert page.locator('.universe-row').count()==1
    page.locator('.universe-row button').click()
    assert 'NVIDIA' in page.locator('#sidebar').inner_text()
    page.evaluate("go('adaptive')")
    page.locator('#rulePreview').select_option('bank')
    assert 'residual income' in page.locator('#ruleDetails').inner_text()
    for theme in ['slate','green','dark','ivory']:
        page.locator('.theme-select').select_option(theme)
        assert page.locator('html').get_attribute('data-theme')==theme
    page.evaluate("loadPrefs();render()")
    assert page.locator('html').get_attribute('lang')=='en'
    assert page.locator('html').get_attribute('data-theme')=='ivory'
    page.evaluate("go('business')")
    page.screenshot(path=str(root.parent / 'buffett-preview.png'), animations='disabled')
    assert not errors,errors
    browser.close()
print('PASS: 170 bilingual company/view renders; search, rule selector, 4 themes, language/theme preferences within session; no page errors.')

from playwright.sync_api import sync_playwright
import os,sys
def exercise(browser,width,engine):
 p=browser.new_page(ignore_https_errors=True,viewport={'width':width,'height':920},device_scale_factor=1)
 p.set_default_timeout(10000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto('https://127.0.0.1:4173')
 p.locator('.ranking .company').first.wait_for()
 assert 0<p.locator('.ranking .signalrow').count()<10
 p.get_by_text('Why this score?',exact=True).first.click()
 p.get_by_text('Smaller sales base',exact=True).first.wait_for()
 p.locator('.valuecheck input').check()
 p.get_by_text('No verified discount',exact=False).wait_for()
 p.locator('.valuecheck input').uncheck()
 p.locator('.early select').first.select_option('1')
 p.locator('.early select').last.select_option('50')
 p.get_by_text('Overall Top 10',exact=True).click()
 assert p.locator('.ranking .company').count()==10
 p.locator('.ranking .company').first.click()
 p.locator('.plot svg').wait_for()
 p.locator('header [aria-label="Owner sign in"]').click()
 p.locator('[name=key]').wait_for()
 p.screenshot(path='/tmp/gate'+str(width)+'.png')
 p.locator('[name=key]').fill('local-test')
 p.get_by_text('Open terminal').click()
 p.locator('.ranking .company').first.wait_for()
 p.evaluate('document.fonts.ready')
 p.screenshot(path='/tmp/dashboard'+str(width)+'.png')
 def nav(i):
  if width<1001:p.locator('.bottom button').last.click()
  p.locator('nav button').nth(i).click()
  p.wait_for_timeout(60)
  assert p.locator('h1').count(),errors
  if p.evaluate('document.documentElement.scrollWidth>innerWidth'): print('overflow',i,width)
 for i in range(17):nav(i)
 nav(0)
 p.locator('.company').first.click()
 p.locator('.plot svg').hover()
 p.locator('[aria-label="Case 2 input 0"]').fill('15')
 p.get_by_text('Entry $').locator('input').fill('50')
 p.locator('.scroll td').filter(has_text='€').count()
 p.locator('.search input').fill('AMD')
 p.locator('.search input').press('Enter')
 p.get_by_text('AMD · ADVANCED',exact=False).first.wait_for()
 nav(8)
 p.get_by_text('Min growth %').locator('input').fill('20')
 p.locator('table input').first.check()
 nav(10)
 assert p.locator('tbody tr').count()>10
 nav(0)
 p.get_by_text('Overall Top 10',exact=True).click()
 p.locator('button[aria-label^="Watch "]').first.click()
 p.locator('.toast').first.wait_for()
 nav(11)
 if p.locator('textarea').count():
  p.locator('textarea').fill('Test note')
  p.get_by_text('Save changes').click()
  p.wait_for_timeout(450)
  assert p.locator('textarea').input_value()=='Test note'
 nav(13)
 p.get_by_text("Evaluate recorded closes").click()
 p.get_by_text("Insufficient history",exact=False).first.wait_for()
 nav(6)
 assert p.locator("article details").count()>0
 nav(7)
 links=p.locator('.ipoIndustry a')
 assert links.count()==20
 for link in links.all():
  code=link.inner_text().split()[1]
  assert link.get_attribute('href')=='https://www.sec.gov/search-filings/standard-industrial-classification-sic-code-list#:~:text='+code
  assert link.get_attribute('target')=='_blank'
 assert p.get_by_role('link',name='SIC 1311 in the SEC industry directory').count()==1
 choice=p.get_by_label('IPO industry')
 choice.wait_for()
 assert p.locator('.ipoIndustry').count()==20
 choice.select_option(label='Pharmaceutical Preparations')
 assert 0<p.locator('.ipoIndustry').count()<20
 assert all('SIC 2834' in text for text in p.locator('.ipoIndustry').all_inner_texts())
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 choice.select_option('')
 p.get_by_text('Prospectuses',exact=True).click()
 assert p.locator('.ipoIndustry').count()==3
 p.get_by_text('Calendar month').click()
 nav(16)
 p.locator('input[type=range]').first.press('ArrowRight')
 p.get_by_text('Save changes').click()
 p.wait_for_timeout(450)
 p.locator('header [aria-label=Theme]').click()
 nav(0)
 p.screenshot(path='/tmp/light'+str(width)+'.png')
 nav(16)
 p.locator('article').get_by_text('Lock workspace').click()
 p.locator('[name=key]').wait_for()
 assert not errors,errors
 print(engine,width,'OK',flush=True)
 p.close()
with sync_playwright() as pw:
 for eng,width in ([('chromium',390),('chromium',1440)] if os.getenv('CHROMIUM_ONLY') else [('webkit',393),('chromium',1440),('firefox',390),('chromium',820)]):
  b=getattr(pw,eng).launch(**({'executable_path':os.getenv('CHROME','/tmp/chromium'),'args':['--no-sandbox','--disable-gpu']} if eng=='chromium' else {}))
  exercise(b,width,eng)
  b.close()

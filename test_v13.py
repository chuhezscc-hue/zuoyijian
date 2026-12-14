from playwright.sync_api import sync_playwright
from pathlib import Path
import os
base=Path(__file__).parent
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_EXECUTABLE'), args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    page.on('pageerror',lambda ex: errors.append(str(ex)))
    # Inline browser test; local-network navigation is blocked in this sandbox.
    html=(base/'index.html').read_text()
    module=(base/'decision-lab.js').read_text()
    html=html.replace('<script src="./decision-lab.js"></script>','<script>'+module+'</script>')
    page.evaluate("""() => {const mem = {}; Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]},clear:()=>{for(const k of Object.keys(mem)) delete mem[k]}}});}""")
    page.set_content(html, wait_until='domcontentloaded')
    assert page.get_by_text('先做一件').count()>0
    page.locator('[data-action="lab:scene"]').first.click()
    assert page.locator('#lab-scene-form').count()==1
    assert '0/100' in page.locator('#lab-scene-preview').inner_text()
    page.locator('#lab-scene-form [name=title]').fill('用什么方式做决定')
    page.locator('#lab-scene-form [name=objective]').fill('在两种方案里找到一个可承受的方案')
    page.locator('#lab-scene-form [name=facts]').fill('我亲自测试过方案A')
    page.locator('#lab-scene-form [name=next]').fill('对方案B做10分钟测试')
    assert '60/100' in page.locator('#lab-scene-preview').inner_text(),page.locator('#lab-scene-preview').inner_text()
    page.locator('.lab-details summary').click()
    page.locator('#lab-scene-form [name=type]').select_option('position')
    assert '有效客流' in page.locator('#lab-context-hint').inner_text()
    page.locator('#lab-scene-form [name=options]').fill('A 保持现状\nB 尝试新位置')
    page.locator('#lab-scene-form [name=money]').fill('50')
    page.locator('#lab-scene-form [name=risk]').fill('不能违规占位')
    assert '100/100' in page.locator('#lab-scene-preview').inner_text()
    page.locator('#lab-scene-form [name=important]').select_option('yes')
    page.locator('#lab-scene-form [name=urgent]').select_option('no')
    assert '重要不紧急' in page.locator('#lab-scene-preview').inner_text()
    page.locator('#lab-scene-form button[type=submit]').click()
    assert page.locator('#lab-scene-form').count()==0
    assert '用什么方式做决定' in page.locator('main').inner_text()
    page.locator('[data-action="lab:compare"]').first.click() if page.locator('[data-action="lab:compare"]').count() else page.locator('[data-action="lab:scene"]').first.click()
    # navigate via tool buttons
    if not page.locator('#lab-compare-form').count():page.locator('[data-action="lab:compare"]').first.click()
    assert page.locator('#lab-compare-form').count()==1
    page.locator('#lab-compare-form [name=title]').fill('A or B')
    page.locator('#lab-compare-form [name=a]').fill('A方案')
    page.locator('#lab-compare-form [name=b]').fill('B方案')
    assert '暂不排名' in page.locator('#lab-compare-preview').inner_text()
    for key in ['fit','cost','safety','evidence']:
        page.locator(f'#lab-compare-form [name=a_{key}]').select_option('4')
        page.locator(f'#lab-compare-form [name=b_{key}]').select_option('2')
    assert 'A：4.00' in page.locator('#lab-compare-preview').inner_text(),page.locator('#lab-compare-preview').inner_text()
    page.locator('#lab-compare-form button[type=submit]').click()
    # back in decisions -> use existing buttons to navigate universal
    page.locator('[data-action="lab:scene"]').first.click();page.locator('[data-action="lab:value"]').first.click()
    page.locator('#lab-value-form [name=saving]').fill('5')
    page.locator('#lab-value-form [name=minutes]').fill('120')
    page.locator('#lab-value-form [name=hourValue]').fill('15')
    assert '¥30.00' in page.locator('#lab-value-preview').inner_text()
    assert '¥-25.00' in page.locator('#lab-value-preview').inner_text()
    page.locator('#lab-value-form button[type=submit]').click()
    page.locator('[data-action="lab:scene"]').first.click();page.locator('[data-action="lab:matrix"]').first.click()
    page.locator('#lab-matrix-form [name=title]').fill('确认重要会期')
    page.locator('#lab-matrix-form [name=important]').select_option('yes')
    page.locator('#lab-matrix-form [name=urgent]').select_option('yes')
    assert '重要且紧急' in page.locator('#lab-matrix-preview').inner_text()
    page.locator('#lab-matrix-form button[type=submit]').click()
    page.locator('[data-action="lab:scene"]').first.click();page.locator('[data-action="lab:learn"]').first.click()
    page.locator('#lab-learn-form [name=observed]').fill('他预先装了10元一袋')
    page.locator('#lab-learn-form [name=hypothesis]').fill('顾客更容易下单')
    page.locator('#lab-learn-form [name=experiment]').fill('各试卖30袋')
    page.locator('#lab-learn-form [name=measure]').fill('成交率')
    page.locator('#lab-learn-form button[type=submit]').click()
    count=page.evaluate('''() => {const d=JSON.parse(localStorage.getItem('xianzuoyijian.v1')); return [d.scenes.length,d.comparisons.length,d.valueChecks.length,d.quadTasks.length,d.learningExperiments.length]}''')
    assert count==[1,1,1,1,1],count
    assert errors==[],errors
    # Test HTML escape in learning history
    page.locator('[data-action="lab:scene"]').first.click();page.locator('[data-action="lab:learn"]').first.click()
    page.locator('#lab-learn-form [name=observed]').fill('<img src=x onerror="alert(123)">')
    page.locator('#lab-learn-form [name=experiment]').fill('小测试')
    page.locator('#lab-learn-form [name=measure]').fill('数据')
    page.locator('#lab-learn-form button[type=submit]').click()
    assert page.locator('main img').count()==0
    # Compatibility check: data from older versions without the new collections still loads.
    page.evaluate("""() => {const old=JSON.parse(localStorage.getItem('xianzuoyijian.v1')); for (const k of ['scenes','comparisons','valueChecks','quadTasks','learningExperiments']) delete old[k]; localStorage.setItem('xianzuoyijian.v1',JSON.stringify(old)); data=load(); render();}""")
    assert page.evaluate('Array.isArray(data.scenes) && Array.isArray(data.comparisons) && Array.isArray(data.quadTasks) && Array.isArray(data.valueChecks) && Array.isArray(data.learningExperiments)')
    print('PASS: 5 tools, scores, missing-data, localStorage, user text escaping; records',count)
    browser.close()

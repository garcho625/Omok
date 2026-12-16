"""Playwright smoke test. Run after npm run build, from the project root."""
import os
import pathlib
import re
from playwright.sync_api import sync_playwright, expect

html = pathlib.Path("hansu-omok.html").read_text(encoding="utf8")
errors = []
def page(width, height, url=None):
    p = browser.new_page(viewport={"width":width, "height":height})
    p.set_default_timeout(4000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    if url:
        p.goto(url)
    else:
        p.set_content(html)
    return p

def click(p, cmd):
    p.locator('[data-cmd="'+cmd+'"]').first.click()
def fit(p):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert p.evaluate('!modal.open||modal.scrollWidth<=modal.clientWidth+1')
def pick(p):
    p.locator('.card:not([data-cmd="pick:tower"]):not([data-cmd="pick:opening"])').first.click()
def place(p):
    c = p.locator("canvas")
    c.scroll_into_view_if_needed()
    box = c.bounding_box()
    c.click(position={"x":box['width']/2, "y":box['height']/2})

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"))
    for width, height in [(320,568),(390,844),(768,1024),(1440,900)]:
        p=page(width,height)
        fit(p)
        click(p,"book")
        expect(p.locator('#catalog article')).to_have_count(55)
        for part in [0.5,1]:
            p.locator('#catalog').evaluate('(el,n)=>el.scrollTop=el.scrollHeight*n',part)
            assert p.locator('#catalog').evaluate('el=>el.scrollTop>0')
            expect(p.locator('dialog [data-cmd=close]')).to_be_in_viewport()
        fit(p)
        click(p,'close')
        click(p,'settings')
        p.locator('[data-key="sound"]').click()
        click(p,'close')
        click(p,'mode:0')
        for theme in ['summer','spring','autumn','winter','night','battlefield']:
            click(p,'theme:'+theme)
            fit(p)
        click(p,'start')
        expect(p.locator('dialog h3')).to_have_count(6)
        fit(p)
        click(p,'begin')
        fit(p)
        click(p,'roll')
        pick(p);pick(p)
        place(p)
        expect(p.locator('.turn')).to_contain_text('백돌')
        fit(p)
        click(p,'undo')
        expect(p.locator('.turn')).to_contain_text('흑돌')
        click(p,'restart');click(p,'begin')
        expect(p.locator('dialog .card')).to_have_count(3)
        p.close()
        print('통과',width)
    p=page(1440,900)
    click(p,'mode:2');click(p,'start');click(p,'begin')
    p.wait_for_selector('.turn #turnTime:not(:empty)',timeout=10000)
    click(p,'pause')
    t=p.locator('#turnTime').inner_text()
    p.wait_for_timeout(1300)
    assert p.locator('#turnTime').inner_text()==t
    click(p,'pause')
    p.close()
    print('관전 일시정지 통과')
    p=page(768,1024)
    click(p,'start');click(p,'begin')
    pick(p)
    p.wait_for_selector('.turn #turnTime:not(:empty)',timeout=10000)
    place(p)
    expect(p.locator('.turn')).to_contain_text('백돌')
    expect(p.locator('.turn')).to_contain_text('흑돌',timeout=10000)
    click(p,'rules')
    t=p.locator('#clock1').inner_text()
    p.wait_for_timeout(1250)
    assert p.locator('#clock1').inner_text()==t
    click(p,'close');p.close()
    print('AI 응수와 규칙 화면 정지 통과')
    url=os.getenv('OMOK_URL')
    if url:
        a=page(1440,900,url)
        click(a,'mode:3');click(a,'start');click(a,'begin');click(a,'host')
        expect(a.locator("dialog h3")).to_contain_text(re.compile("[A-F0-9]{8}"))
        code=re.search('[A-F0-9]{8}',a.locator('dialog h3').inner_text())[0]
        b=page(390,844,url+'/?room='+code)
        click(b,'begin');click(b,'join')
        pick(a);pick(b)
        place(a)
        for tab in [a,b]:
            expect(tab.locator('.turn')).to_contain_text('백돌')
            expect(tab.locator('[data-cmd=undo]')).to_be_disabled()
        b.reload()
        expect(a.locator('dialog')).to_contain_text('연결 대기')
        click(b,'reconnect')
        expect(b.locator('.turn')).to_contain_text('백돌')
        click(a,'restart')
        expect(b.locator('dialog')).to_contain_text('재대결 수락')
        b.locator('dialog [data-cmd=restart]').click()
        expect(a.locator('.card')).to_have_count(3)
        print('온라인 초대, 동기화, 재접속, 재대결 통과')
    browser.close()
    assert not errors,errors

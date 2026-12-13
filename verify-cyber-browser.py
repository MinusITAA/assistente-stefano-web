from playwright.sync_api import sync_playwright
import pathlib, hashlib, shutil
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('chromium'))
    p = b.new_page(viewport={'width': 390, 'height': 820})
    p.set_default_timeout(2500)
    p.on('pageerror', lambda e: print(e))

    def local(route):
        root = 'http://127.0.0.1:8809/'
        if route.request.url.startswith(root):
            name = route.request.url[len(root):].split('?')[0]
            if name in ['index.html', 'bounty.js', 'cyber.js', 'executor-lab.js', 'learning-memory-ui.js', 'learning-evidence.js']:
                return route.fulfill(path=pathlib.Path(__file__).parent / name)
        route.abort()
    p.route('**/*', local)
    p.goto('http://127.0.0.1:8809/index.html')
    # Test isolato con password fittizia e backend simulato.
    p.evaluate("localStorage.setItem('assistente_pw','precedente')")
    p.reload()
    assert p.is_visible('#login')
    assert p.evaluate("localStorage.getItem('assistente_pw')") is None
    p.evaluate("()=>{api=async()=>({messages:[],projects:[]})}")
    p.fill('#pw','solo-test')
    p.click('#btnLogin')
    p.wait_for_selector('#app:visible')
    assert p.input_value('#pw')==''
    assert p.evaluate("localStorage.getItem('assistente_pw')") is None
    p.reload()
    assert p.is_visible('#login')
    assert p.is_hidden('#app')
    p.evaluate("()=>{document.querySelector('#app').classList.remove('hidden');document.querySelector('#login').remove();window.calls=[];api=async(a,d)=>{calls.push(d);return {answer:'Prova AI'}};executorSession={};localExecutor=async(a,d)=>{calls.push(d);return {result:{content:'eval(text)',sha256:'HASH'}}}}".replace('HASH', hashlib.sha256(b'eval(text)').hexdigest()))
    for width in [1280, 320, 390]:
        p.set_viewport_size({'width':width, 'height':820})
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert p.locator('#toolsMenu').is_hidden()
        p.click('#menuToggle')
        groups = p.locator('#toolsMenu > details > summary')
        assert groups.count() == 6
        for group in groups.all():
            group.click()
            assert p.locator('#toolsMenu > details[open]').count() == 1
        p.keyboard.press('Escape')
        assert p.locator('#toolsMenu').is_hidden()
        p.click('#themeSwitch')
        assert p.evaluate("localStorage.getItem('stefano.theme') === document.documentElement.dataset.theme")
    p.click('#menuToggle')
    p.click('#cyberOpen')
    assert p.locator('#toolsMenu').is_hidden()
    tab = lambda i: p.locator('#cyber nav button').nth(i).click()
    for i in [1, 0, 1, 0, 0, 1, 0, 1]:
        p.locator('#options button').nth(i).click()
    assert 'completato' in p.inner_text('#step')
    tab(1)
    p.click('#offline')
    assert 'Ripasso locale' in p.inner_text('#answer') and not p.evaluate('calls')
    p.click('#ask')
    assert 'Prova AI' in p.inner_text('#answer')
    tab(2)
    for i in [0, 1, 2]:
        p.select_option('#policy', index=i)
        p.click('#run')
        p.wait_for_selector('#run:enabled')
        assert ('Ottimo' in p.inner_text('#result')) == (i == 1)
    for idx, choice in [(1, 1), (2, 2)]:
        p.select_option('#exercise', index=idx)
        p.select_option('#choice', index=choice)
        p.click('#run')
        p.wait_for_selector('#run:enabled')
        assert 'Ottimo' in p.inner_text('#result')
    tab(3)
    p.fill('#scope', 'PC')
    for s in p.locator('#cyber section:visible select').all():
        s.select_option('no')
    p.check('#allow')
    p.click('#evaluate')
    assert 'Rilievi · 6' in p.inner_text('#report')
    tab(4)
    p.fill('#path', 'test.js')
    p.click('#read')
    assert len(p.evaluate('calls')) == 1
    p.check('#permit')
    p.click('#read')
    p.wait_for_selector('#report:visible')
    assert p.evaluate('calls') == [{'topic': 7, 'question': 0}, {'action': {'tool': 'files.read', 'path': 'test.js'}}]
    assert 'Riga 1' in p.inner_text('#report')
    with p.expect_download() as dl:
        p.click('#save')
    print(dl.value.suggested_filename)
    assert p.locator('#historyList option').count() == 2
    p.select_option('#historyList', index=1)
    p.context.add_init_script('window.print=()=>{}')
    with p.expect_popup() as popup:
        p.click('#printReport')
    page = popup.value
    print(page.title())
    assert 'Rilievi · 6' in page.inner_text('body') and 'test.js' not in page.inner_text('body')
    assert page.pdf().startswith(b'%PDF')
    page.close()
    p.click('#clearReports')
    assert p.locator('#save').is_hidden()
    tab(1)
    p.evaluate("()=>{api=async()=>{throw Error()}}")
    p.click('#ask')
    assert 'Tutor AI non disponibile' in p.inner_text('#answer')
    assert 'serratura' in p.inner_text('#answer')
    tab(6)
    def select_file(field, data):
        p.set_input_files(field, dict(name='riservato.bin', mimeType='application/octet-stream', buffer=data))
    select_file('#candidate', b'abc')
    select_file('#copyFile', b'abc')
    p.check('#fileConsent')
    select_file('#copyFile', b'abc')
    assert not p.is_checked('#fileConsent')
    p.click('#compareFiles')
    assert 'Conferma' in p.inner_text('#compareStatus')
    p.check('#fileConsent')
    p.click('#compareFiles')
    p.wait_for_selector('#report:visible')
    assert 'Impronte coincidenti' in p.inner_text('#report')
    assert 'riservato.bin' not in p.inner_text('#report')
    tab(6)
    p.select_option('#compareMode', index=1)
    select_file('#candidate', b'abc')
    p.check('#fileConsent')
    p.fill('#expectedHash', hashlib.sha256(b'abd').hexdigest())
    assert not p.is_checked('#fileConsent')
    p.check('#fileConsent')
    p.click('#compareFiles')
    p.wait_for_selector('#report:visible')
    assert 'Impronte diverse' in p.inner_text('#report')
    assert hashlib.sha256(b'abc').hexdigest() in p.inner_text('#report')
    tab(7)
    p.click('#directPC')
    assert 'Conferma' in p.inner_text('#directMsg')
    p.check('#directConsent')
    p.click('#directPC')
    assert 'Collega' in p.inner_text('#directMsg')
    p.evaluate("""()=>{executorSession={pcCheck:true,expires:Date.now()+60000};
      localExecutor=async(route,body)=>{
       calls.push([route,body]);
       return {result:{schema:'stefano-pc-1',at:'2026-01-01T10:00:00Z',realtime:false,signatureDays:65535,firewall:3,critical:0,errors:13,products:[{name:"Avira",active:true,stale:false}],groups:[{source:"disk",id:7,level:2,count:13}]}};
      }}""")
    p.check('#directConsent')
    p.click('#directPC')
    p.wait_for_selector('#report:visible')
    assert 'Esecutore locale abbinato' in p.inner_text('#report')
    assert 'Avira · Segnalato attivo' in p.inner_text('#report')
    assert 'ID 7 · 13 volte' in p.inner_text('#report')
    assert '65535' not in p.inner_text('#report')
    assert p.evaluate('calls.at(-1)')==['/pc-check',{'authorized':True}]
    tab(7)
    assert not p.is_checked('#directConsent')
    p.get_by_text('Importa un riepilogo JSON già disponibile').click()
    select_file('#pcInput', b'{"schema":"stefano-pc-1","at":"2026-01-01T10:00:00Z","realtime":true,"firewall":2,"signatureDays":1,"critical":1,"errors":null}')
    p.check('#pcOK')
    p.click('#pcRun')
    p.wait_for_selector('#report:visible')
    assert '2 su 3' in p.inner_text('#report')
    assert 'Non disponibile' in p.inner_text('#report')
    tab(8)
    for i, data in enumerate([b'abc', b'abc', b'abd']):
        select_file('#watchInput', data)
        assert not p.is_checked('#watchOK')
        p.check('#watchOK')
        p.click('#watchRun')
        if not i:
            p.wait_for_selector('#forgetWatch:visible')
        else:
            p.wait_for_selector('#report:visible')
            assert ('Contenuto invariato' if i==1 else 'Contenuto cambiato') in p.inner_text('#report')
            tab(8)
    p.click('#forgetWatch')
    assert p.is_hidden('#forgetWatch')
    p.click('#exit')
    requests=[]
    p.on('request',lambda request: requests.append(request.url))
    p.click('#menuToggle')
    p.click('#bountyOpen')
    bounty=lambda i:p.locator('#bounty nav button').nth(i).click()
    for width in [320,1280,390]:
        p.set_viewport_size({'width':width, 'height':820})
        assert p.locator('#bounty').evaluate('e=>e.scrollWidth<=e.clientWidth')
    bounty(1)
    for i in [0,1,0,1,0,1]:
        p.locator('#bbQuiz button').nth(i).click()
    assert 'completato' in p.inner_text('#bbStep')
    bounty(2)
    p.click('#bbPolicy .main')
    assert 'Da chiarire' in p.inner_text('#bbPolicyMsg')
    for field in p.locator('#bbPolicy input,#bbPolicy textarea').all():
        field.fill('Esempio riservato')
    p.click('#bbPolicy .main')
    bounty(3)
    p.select_option('#bbReport select[name=program]',index=1)
    p.check('#bbReport [name=confirmed]')
    p.fill('#bbReport [name=it0]','Titolo di esempio')
    p.select_option('#bbReport [name=status]',label='Pagata')
    p.fill('#bbReport [name=amount]','123,45')
    with p.expect_download() as report:
        p.click('#bbIT')
    assert 'Titolo di esempio' in report.value.path().read_text()
    bounty(0)
    assert '123,45' in p.inner_text('#bbMoney')
    with p.expect_download() as archive:
        p.click('#bbExport')
    p.once('dialog',lambda msg:msg.accept())
    p.click('#bbReset')
    assert '123,45' not in p.inner_text('#bbMoney')
    p.set_input_files('#bbFile',archive.value.path())
    p.get_by_text('Incassati',exact=False).wait_for()
    assert '123,45' in p.inner_text('#bbMoney')
    assert not requests
    bounty(1)
    p.click('#bbLab')
    assert p.is_visible('#exercise')

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const script = require('fs').readFileSync('src/google-translate-smart-paste.user.js', 'utf8');
let browser;
before(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
after(async () => browser?.close());

async function fixture(t, storage = {}, inject = true) {
    const page = await browser.newPage();
    t.after(() => page.close());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    t.after(() => assert.deepEqual(errors, []));
    await page.route('**/*', route => route.abort());
    await page.setContent('<main><nav></nav><section></section><input id="search"></main>');
    await page.evaluate(store => {
        Object.assign(window, {
            store, GM_getValue: (k, v) => store[k] ?? v,
            GM_setValue(k, v) { if (store.fail) throw Error('storage'); store[k] = v; },
            GM_registerMenuCommand(label, fn) { window.menu = fn; return 1; }, GM_unregisterMenuCommand() {},
            counts: { docs: 0, sites: 0, images: 0, text: 0 },
            render(mode) {
                window.mode = mode;
                document.querySelector('section').innerHTML = {
                    translate: '<textarea jsname="BJE2fc"></textarea>',
                    images: '<input type="file" accept="image/png">',
                    docs: '<input type="file" accept=".pdf"><button jsname="vSSGHe">Submit</button>',
                    websites: '<input type="url"><button jsname="nCAJed">Go</button>',
                }[mode];
            },
            toolbar() {
                const nav = document.createElement('nav');
                for (const [mode, id] of Object.entries({translate:'bl4nBb',images:'SHEbFd',docs:'qDeCrf',websites:'n87sxd'})) {
                    const b = document.createElement('button'); b.setAttribute('jsname', id); b.textContent = mode;
                    b.onclick = () => { location.hash = mode; setTimeout(() => render(mode), window.delay || 0); };
                    nav.append(b);
                }
                document.querySelector('nav').replaceWith(nav);
            },
            paste(data, target = document.body) {
                const dt = new DataTransfer();
                for (const [type, value] of Object.entries(data)) {
                    if (value instanceof File) dt.items.add(value); else dt.setData(type, value);
                }
                return !target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
            }
        });
        document.addEventListener('input', e => { if (e.target.matches('textarea')) counts.text++; });
        document.addEventListener('change', e => { if (e.target.type === 'file') counts[mode]++; });
        document.addEventListener('click', e => { if (e.target.matches('[jsname=nCAJed]')) counts.sites++; });
        toolbar(); render('translate');
    }, storage);
    if (inject) await page.evaluate(script);
    return page;
}

test('離線模擬儲存與延遲重建', async t => {
    const p = await fixture(t, {}, false);
    await p.clock.install();
    await p.evaluate(() => { GM_setValue('a', 1); toolbar(); window.delay = 100; document.querySelector('[jsname=SHEbFd]').click(); });
    await p.clock.fastForward(150);
    assert.deepEqual(await p.evaluate(() => [mode, GM_getValue('a')]), ['images', 1]);
});

async function unit(p) {
    await p.evaluate(script.slice(0, script.indexOf('    let prefs = load();')) + `
        let prefs = load(); Object.assign(window, {prefs,normalize,load,labels,tr,localeOf,locales,startupMessage}); })()`);
}
test('偏好相依、驗證、遷移及重讀', async t => {
    const p = await fixture(t, {}, false); await unit(p);
    assert.equal(await p.evaluate(() => {
        if (!prefs.smart || prefs.replace !== 'adaptive' || prefs.sendDocs || prefs.openSites) return false;
        const s = normalize({docs:false, sendDocs:true, openSites:true});
        if (s.sendDocs || !s.openSites) return false;
        try { normalize({primary:'fr', secondary:'fr'}); return false; } catch {}
        for (let i=0;i<8;i++) {
            delete store.smartPasteV2;
            store.clearExistingOnPaste = !!(i&1); store.autoTextTargetByContent = !!(i&2); store.forceImageDetectToZhTw = !!(i&4);
            let result = load(); if ((result.replace === 'always') !== !!(i&1) || result.smart !== ((i&6)===6)) return false;
            store.smartPasteV2 = {...prefs, replace:result.replace !== 'always'}; if (load().replace === result.replace) return false;
        }
        delete store.smartPasteV2; store.fail = true; load(); return !store.smartPasteV2;
    }), true);
});
test('五語完整與地區備援', async t => {
    const p = await fixture(t, {}, false); await unit(p);
    assert.deepEqual(await p.evaluate(() => {
        const complete = Object.values(labels).every(row => row.length === 5 && row.every(Boolean));
        labels.save[4] = ''; return [complete, tr('save','ko'),localeOf(['fr','zh-HK']),localeOf(['ja','zh-CN']),localeOf(['de'])];
    }), [true,'Save','zh-TW','ja','en']);
});

const plain = (p,text) => p.evaluate(text => paste({'text/plain':text},document.activeElement),text);
const value = p => p.locator('textarea').inputValue();
const until = (p,fn) => p.waitForFunction(fn,null,{timeout:4500});
const doc = p => p.evaluate(() => paste({pdf:new File(['%PDF-1.4'],'sample.pdf',{type:'application/pdf'})}));
const image = (p,type='image/png') => p.evaluate(async type => {
    const blob = await new Promise(resolve => document.createElement('canvas').toBlob(resolve));
    return paste({img:new File([blob],'test.png',{type}), 'text/plain':'https://example.org/'});
},type);
test('同步攔截、編輯意圖與其他輸入框', async t => {
    const p = await fixture(t);
    assert.equal(await plain(p,'甲乙'),true); await plain(p,'1234'); assert.equal(await value(p),'1234');
    await p.keyboard.press('ArrowLeft'); await plain(p,'x'); assert.equal(await value(p),'123x4');
    await p.locator('textarea').click(); await p.locator('textarea').evaluate(el => el.setSelectionRange(1,4));
    await plain(p,'https://example.org/'); assert.equal(await value(p),'1https://example.org/4');
    await p.keyboard.press('Control+a'); await plain(p,'abc'); assert.equal(await value(p),'abc');
    await p.keyboard.type('x'); await plain(p,'y'); assert.equal(await value(p),'abcxy');
    await p.locator('#search').focus(); assert.equal(await plain(p,'ignored'),false);
    await p.locator('textarea').focus(); await plain(p,'z'); assert.equal(await value(p),'z');
});
test('富文字、文字備援、未知資料及隱私',async t=>{
    const p = await fixture(t);
    await p.evaluate(()=>paste({'text/html':'<p>合成</p><script>bad()</script><img src="https://example.org/">'}));
    assert.equal(await value(p),'合成');
    await p.evaluate(()=>paste({'text/x-custom':'custom'})); assert.equal(await value(p),'custom');
    await p.evaluate(()=>paste({'application/octet-stream':'binary'})); assert.equal(await value(p),'custom');
    await plain(p,'  '); assert.equal(await value(p),'custom');
    for (const s of ['http://localhost:8080','http://192.168.0.1','example.org','visit https://example.org','https://a.org\nhttps://b.org','a\n\tb']) {
        await plain(p,s); assert.equal(await value(p),s);
    }
    assert.deepEqual(await p.evaluate(()=>store),{});
});
test('延遲切換、取消及 ESC 邊界', async t=>{
    const p = await fixture(t); await p.clock.install();
    await p.evaluate(()=>{window.delay=100; paste({'text/plain':'https://example.org'});});
    await p.clock.fastForward(180); await until(p,()=>document.querySelector('input[type=url]')?.value);
    await plain(p,'A'); await plain(p,'B'); await p.clock.fastForward(180); await until(p,()=>document.querySelector('textarea')?.value==='B');
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
    await p.keyboard.press('Escape'); await p.clock.fastForward(501); await p.keyboard.press('Escape'); assert.equal(await value(p),'B');
    await p.clock.fastForward(500); await p.keyboard.press('Escape'); assert.equal(await value(p),'');
});
test('圖片備援、文件取消及網站預設',async t=>{
    const p=await fixture(t); await image(p,'image/bmp'); await until(p,()=>counts.images===1);
    assert.equal(await p.evaluate(()=>document.querySelector('input[type=file]').files[0].type),'image/png');
    await doc(p); await until(p,()=>document.querySelector('dialog[open]')); assert.equal(await p.evaluate(()=>counts.docs),0);
    await p.keyboard.press('Escape'); await doc(p); await p.locator('dialog button').last().click({timeout:3000}); await until(p,()=>counts.docs===1);
    await plain(p,'www.example.org'); await until(p,()=>document.querySelector('input[type=url]')?.value==='https://www.example.org/');
    assert.equal(await p.evaluate(()=>counts.sites),0);
});
test('自動提交獨立、無效檔案及覆蓋',async t=>{
    const p=await fixture(t,{smartPasteV2:{sendDocs:true,openSites:true,replace:true}});
    await plain(p,'old'); await p.keyboard.press('ArrowLeft'); await plain(p,'new'); assert.equal(await value(p),'new');
    await p.evaluate(()=>paste({x:new File(['x'],'bad.png',{type:'image/png'})})); await until(p,()=>document.querySelector('#gt-toast')); assert.equal(await value(p),'new');
    await doc(p); await until(p,()=>counts.docs===1); await plain(p,'https://example.org'); await until(p,()=>counts.sites===1);
    await image(p); await until(p,()=>counts.images===1); await image(p); await until(p,()=>counts.images===2);
});

test('延遲文字回呼、權限不足、停用圖片與超限文件',async t=>{
    const p=await fixture(t,{smartPasteV2:{images:false,locale:'en'}});
    assert.equal(await image(p),false);
    assert.equal(await p.evaluate(()=>{
        const e=new Event('paste',{bubbles:true,cancelable:true});
        Object.defineProperty(e,'clipboardData',{value:{files:[],types:['text/plain'],getData:()=>'',items:[{kind:'string',type:'text/plain',getAsString:fn=>setTimeout(()=>fn('late'),60)}]}});
        return !document.body.dispatchEvent(e);
    }),true);
    await plain(p,'safe'); await p.waitForTimeout(100); assert.equal(await value(p),'safe');
    await p.evaluate(()=>document.body.dispatchEvent(new ClipboardEvent('paste',{bubbles:true})));
    assert.match(await p.locator('#gt-toast').innerText(),/clipboard/);
    await p.evaluate(()=>paste({pdf:new File([new Uint8Array(11000000)],'big.pdf')})); assert.equal(await value(p),'safe');
});
test('重建與設定視窗鍵盤、語系、相依及取消', async t=>{
    const p=await fixture(t); await p.setViewportSize({width:360,height:640});
    await p.evaluate(()=>{toolbar();toolbar()}); const tools=p.locator('#gt-tools button');
    await tools.first().click(); assert.equal(await tools.first().getAttribute('data-state'),'manual'); await tools.first().click();
    await tools.last().click(); await p.keyboard.press('Tab'); assert.ok(await p.evaluate(()=>document.activeElement.closest('dialog')!==null));
    await p.locator('[name=smart]').uncheck(); assert.ok(await p.locator('[name=primary]').isDisabled());
    await p.locator('[name=docs]').uncheck(); assert.ok(await p.locator('[name=sendDocs]').isDisabled());
    await p.keyboard.press('Escape'); assert.ok(await tools.last().evaluate(el=>document.activeElement===el));
    for(const locale of ['zh-TW','zh-CN','ko','ja','en']) {
        await p.emulateMedia({colorScheme:locale==='ja'?'light':'dark'}); await tools.last().click();
        assert.ok(await p.locator('[name=smart]').isChecked()); await p.locator('[name=locale]').selectOption(locale);
        assert.ok(await p.evaluate(()=>{const d=document.querySelector('dialog[open]');return d.scrollWidth<=d.clientWidth && !!d.ariaLabel}));
        await p.locator('dialog[open] button').last().click(); assert.equal(await p.evaluate(()=>store.smartPasteV2.locale),locale);
    }
    await tools.last().click(); await p.locator('[name=smart]').uncheck(); await p.locator('dialog[open] button').last().click();
    assert.equal(await tools.first().getAttribute('data-state'),'off'); await tools.first().click(); assert.equal(await p.locator('dialog[open]').count(),1);
});
test('介面逾時保護，停用錯誤通知不取消文件確認',async t=>{
    const p=await fixture(t,{smartPasteV2:{errors:false}}); await plain(p,'old');
    await p.evaluate(()=>{document.querySelector('[jsname=n87sxd]').onclick=()=>{location.hash='websites'};const el=document.createElement('input');el.type='url';el.hidden=true;document.querySelector('main').append(el)});
    await p.clock.install(); await plain(p,'https://example.org/'); await p.clock.fastForward(3500);
    assert.equal(await value(p),'old'); assert.equal(await p.locator('#gt-toast').count(),0); await doc(p); await until(p,()=>document.querySelector('dialog[open]'));
});
test('四種起始與目標組合各一次',async t=>{
    const p=await fixture(t);
    for(const from of ['translate','images','docs','websites']) for(const to of ['translate','images','docs','websites']) {
        await p.evaluate(from=>{render(from);document.querySelector('dialog')?.close()},from);
        if(to==='translate') await plain(p,'Hello');
        if(to==='images') await image(p);
        if(to==='docs') await doc(p);
        if(to==='websites') await plain(p,'https://example.org/');
        await p.waitForFunction(to=>mode===to && ({translate:()=>document.querySelector('textarea').value==='Hello',images:()=>document.querySelector('[type=file]').files.length===1,docs:()=>!!document.querySelector('dialog[open]'),websites:()=>!!document.querySelector('[type=url]').value})[to](),to,{timeout:4000});
    }
});

test('待確認文件可被下一次貼上取代，停用時保留確認', async t => {
    const p = await fixture(t);
    await doc(p); await until(p,()=>document.querySelector('dialog[open]'));
    assert.equal(await plain(p,'replacement'),true);
    await until(p,()=>document.querySelector('textarea')?.value==='replacement');
    assert.equal(await p.evaluate(()=>counts.docs),0);
});
test('檔案優先順序、輸入法、網頁阻擋與通知', async t => {
    const p = await fixture(t,{smartPasteV2:{openSites:true,locale:'en'}});
    await p.evaluate(()=>paste({image:new File(['x'],'a.png'),doc:new File(['%PDF-1.5'],'a.pdf'),'text/plain':'file'}));
    await until(p,()=>document.querySelector('dialog[open]')); await p.keyboard.press('Escape');
    await plain(p,'word'); await until(p,()=>document.querySelector('textarea')?.value==='word');
    await p.evaluate(()=>document.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',isComposing:true,bubbles:true})));
    await plain(p,'next'); assert.equal(await value(p),'next');
    await plain(p,'https://example.org/'); await until(p,()=>document.querySelector('#gt-toast')?.textContent.includes('blocked'));
    assert.deepEqual(await p.evaluate(()=>[counts.sites,document.querySelector('[type=url]').value]),[1,'https://example.org/']);
});
test('主次語言、延遲偵測、鍵盤接管與停用', async t => {
    const p = await fixture(t,{smartPasteV2:{primary:'en',secondary:'fr'}},false);
    await p.evaluate(()=>{
        for(const options of [['auto','en'],['en','fr']]) {
            const group=document.createElement('div'); group.role='tablist';
            for(const code of options){
                const b=document.createElement('button'); b.role='tab'; b.dataset.languageCode=code; b.ariaSelected=String(code===options[0]); b.textContent=code;
                b.onclick=()=>{ for(const item of group.children) item.ariaSelected=String(item===b); }; group.append(b);
            }
            document.querySelector('main').append(group);
        }
        for(const [code,name] of [['en','English'],['fr','French']]) {
            const o=document.createElement('div');o.role='option';o.dataset.languageCode=code;o.innerHTML=`<div class="Llmcnf">${name}</div>`;o.hidden=true;document.body.append(o);
        }
    });
    await p.evaluate(script); await plain(p,'Hello');
    await p.evaluate(()=>setTimeout(()=>document.querySelector('[data-language-code=auto]').textContent='English - Detected',100));
    await until(p,()=>document.querySelector('button[data-language-code=fr]').ariaSelected==='true');
    await p.locator('[role=tablist]').last().locator('button').first().press('Enter');
    await until(p,()=>document.querySelector('#gt-tools button').dataset.state==='manual');
    await p.waitForTimeout(200); await plain(p,'Hello again');
    assert.equal(await p.locator('button[data-language-code=fr]').getAttribute('aria-selected'),'false');
});

test('齒輪、動態語言預覽與關閉替換', async t => {
    const p = await fixture(t,{smartPasteV2:{locale:'zh-TW',replace:false}});
    await p.evaluate(()=>Object.defineProperty(navigator,'languages',{value:['zh-TW','en']}));
    const gear = p.getByRole('button',{name:'智慧貼上設定'});
    assert.equal(await gear.locator('svg').count(),1);
    await gear.click();
    const primary = p.locator('[name=primary]'), secondary = p.locator('[name=secondary]');
    assert.equal(await primary.locator('option:checked').textContent(),'自動 · zh-TW');
    assert.equal(await secondary.locator('option:checked').textContent(),'自動 · en');
    await primary.selectOption('en');
    assert.equal(await secondary.locator('option:checked').textContent(),'自動 · zh-TW');
    assert.equal(await p.locator('[name=replace]').inputValue(),'adaptive');
    await p.locator('[name=replace]').selectOption('disabled');
    await p.getByRole('button',{name:'儲存',exact:true}).click();
    await p.locator('textarea').focus();
    assert.equal(await plain(p,'native'),false);
    assert.equal(await p.evaluate(()=>store.smartPasteV2.replace),'disabled');
    await gear.click(); assert.equal(await p.locator('[name=replace]').inputValue(),'disabled');
    await p.keyboard.press('Escape'); await image(p); await until(p,()=>counts.images===1);
});

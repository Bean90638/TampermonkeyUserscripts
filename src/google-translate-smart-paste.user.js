// ==UserScript==
// @name         Google 翻譯智慧貼上
// @author       Brad
// @version      2.0.1
// @description  智慧貼上文字、圖片、文件與網站，支援自訂語言、智慧替換與五語設定。
// @icon         https://translate.google.com/favicon.ico
// @match        https://translate.google.com/*
// @match        https://translate.google.tld/*
// @source       https://github.com/Bean90638/TampermonkeyUserscripts/raw/main/src/google-translate-smart-paste.user.js
// @namespace    https://github.com/Bean90638/TampermonkeyUserscripts/raw/main/src/google-translate-smart-paste.user.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const KEY = 'smartPasteV2';
    const defaults = {
        primary: 'auto', secondary: 'auto', locale: 'auto', smart: true, replace: 'adaptive',
        images: true, docs: true, websites: true, sendDocs: false, openSites: false,
        escape: true, errors: true,
    };
    const locales = ['en', 'zh-TW', 'zh-CN', 'ja', 'ko'];
    // Each row follows the locale order above.
    const labels = {
        settings: ['Smart Paste settings','智慧貼上設定','智能粘贴设置','スマート貼り付け設定','스마트 붙여넣기 설정'],
        auto: ['Automatic','自動','自动','自動','자동'],
        primary: ['Primary language','主要語言','主要语言','メイン言語','기본 언어'],
        secondary: ['Secondary language','次要語言','次要语言','サブ言語','보조 언어'],
        locale: ['Interface language','介面語言','界面语言','表示言語','표시 언어'],
        smart: ['Smart language','智慧語言','智能语言','言語の自動選択','스마트 언어'],
        manual: ['Manual language','手動語言','手动语言','言語の手動選択','수동 언어'],
        off: ['Smart language off','智慧語言已停用','智能语言已停用','自動選択オフ','스마트 언어 꺼짐'],
        pause: ['Pause automatic selection','暫停自動選擇','暂停自动选择','自動選択を一時停止','자동 선택 일시 중지'],
        resume: ['Resume automatic selection','恢復智慧語言','恢复智能语言','自動選択を再開','자동 선택 재개'],
        replace: ['Paste strategy','貼上策略','粘贴策略','貼り付け方法','붙여넣기 방식'],
        adaptive: ['Smart replacement','智慧替換','智能替换','スマート置換','스마트 교체'],
        disabled: ['Off','關閉','关闭','オフ','끄기'],
        keepTarget: ['Keep current target','維持目前目標語言','保留当前目标语言','現在の翻訳先を維持','현재 도착어 유지'],
        always: ['Always replace','永遠替換','始终替换','常に置換','항상 교체'],
        images: ['Detect images','辨識圖片','识别图片','画像を認識','이미지 인식'],
        docs: ['Detect documents','辨識文件','识别文档','ドキュメントを認識','문서 인식'],
        websites: ['Detect websites','辨識網站','识别网站','ウェブサイトを認識','웹사이트 인식'],
        sendDocs: ['Upload and translate automatically','自動上傳並翻譯文件','自动上传并翻译文档','自動でアップロードして翻訳','문서 자동 업로드 및 번역'],
        openSites: ['Open translated sites automatically','自動開啟翻譯網站','自动打开翻译网站','翻訳サイトを自動で開く','번역 사이트 자동 열기'],
        escape: ['Press Esc twice to clear','雙擊 ESC 清除','双击 ESC 清除','Esc を2回押してクリア','Esc 두 번으로 지우기'],
        errors: ['Show errors','顯示錯誤提示','显示错误提示','エラーを表示','오류 표시'],
        save: ['Save','儲存','保存','保存','저장'], cancel: ['Cancel','取消','取消','キャンセル','취소'],
        reset: ['Reset defaults','恢復預設值','恢复默认值','初期設定に戻す','기본값 복원'],
        saved: ['Saved','已儲存','已保存','保存しました','저장됨'],
        duplicate: ['Choose different languages','請選擇不同語言','请选择不同语言','異なる言語を選択してください','서로 다른 언어를 선택하세요'],
        migration: ['Images now replace previous images. Review unified language settings.','新圖將替換舊圖，請檢查整合後的語言設定。','新图将替换旧图，请检查统一语言设置。','画像は置換されます。統合された言語設定をご確認ください。','이미지가 교체됩니다. 통합 언어 설정을 확인하세요.'],
        storage: ['Cannot save. Check permissions.','無法儲存，請檢查權限','无法保存，请检查权限','保存できません。権限を確認してください','저장 권한을 확인하세요'],
        upload: ['Upload and translate','上傳並翻譯','上传并翻译','アップロードして翻訳','업로드 및 번역'],
        format: ['No readable content. Copy as text or select a file.','沒有可讀內容，請複製純文字或手動選檔','没有可读内容，请复制纯文本或手动选文件','テキストをコピーするかファイルを選択してください','텍스트를 복사하거나 파일을 선택하세요'],
        denied: ['Cannot read clipboard. Copy again or choose a file.','剪貼簿讀取失敗，請重新複製或手動選檔','剪贴板读取失败，请重新复制或手动选文件','再コピーするかファイルを選択してください','다시 복사하거나 파일을 선택하세요'],
        unavailable: ['Control unavailable. Switch modes manually.','找不到操作元件，請手動切換模式','找不到控件，请手动切换模式','手動でモードを切り替えてください','모드를 직접 전환하세요'],
        file: ['Check file type and size, then choose it manually.','請確認格式與大小，再手動選檔','请确认格式和大小后手动选文件','形式とサイズを確認してファイルを選択してください','형식과 크기를 확인하고 파일을 선택하세요'],
        blocked: ['If blocked, open the site manually.','若開頁遭阻擋，請手動開啟網站','若页面被阻止，请手动打开网站','ブロックされた場合は手動で開いてください','차단되면 사이트를 직접 여세요'],
    };
    function region(code) {
        if (/^zh(?:-|$)/i.test(code)) return /-(TW|HK|MO|Hant)/i.test(code) ? 'zh-TW' : 'zh-CN';
        return code?.split('-')[0].toLowerCase();
    }
    function localeOf(codes) {
        return codes.map(region).find(code => locales.includes(code)) || 'en';
    }
    function tr(key, lang = localeOf([prefs.locale, document.documentElement.lang, ...navigator.languages])) {
        return labels[key][locales.indexOf(lang)] || labels[key][0];
    }
    function normalize(input) {
        const out = {...defaults};
        for (const [key, value] of Object.entries(input || {})) {
            if (!Object.hasOwn(defaults, key) || typeof value !== typeof defaults[key]) continue;
            if (typeof value === 'string' && !/^[a-zA-Z]{2,8}(-[\w]{2,8})*$/.test(value)) continue;
            out[key] = value;
        }
        // v2.0.0 stored a boolean before native paste became a third option.
        if (input?.replace === true) out.replace = 'always';
        if (!['adaptive','always','disabled'].includes(out.replace)) out.replace = 'adaptive';
        if (!locales.includes(out.locale)) out.locale = 'auto';
        if (!out.docs) out.sendDocs = false;
        if (!out.websites) out.openSites = false;
        if (out.primary === out.secondary && out.primary !== 'auto') throw Error('duplicate');
        return out;
    }
    let startupMessage;
    function load() {
        try {
            const saved = GM_getValue(KEY, null);
            if (saved) return normalize(saved);
            const legacy = ['clearExistingOnPaste','autoTextTargetByContent','forceImageDetectToZhTw'].map(k => GM_getValue(k, null));
            const value = normalize({replace: legacy[0] === true, smart: !legacy.slice(1).includes(false)});
            if (legacy.some(v => v !== null)) {
                try { GM_setValue(KEY, value); startupMessage = 'migration'; }
                catch { startupMessage = 'storage'; }
            }
            return value;
        } catch { startupMessage = 'storage'; return {...defaults}; }
    }
    let prefs = load();
    const visible = el => !!el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    const find = selector => [...document.querySelectorAll(selector)].find(visible);
    const button = name => find(`button[jsname="${name}"]`);
    const source = () => find('textarea[jsname=BJE2fc]');
    const site = () => find('input[type=url][jsname=YPqjbf],main input[type=url]');
    const ignored = el => el instanceof Element && el !== source() && el !== site() &&
        (el.isContentEditable || !!el.closest('input,textarea,select,[role=textbox],dialog,[role=dialog],#gt-tools'));

    function website(value) {
        const text = value.trim();
        if (!/^(https?:\/\/|www\.)/i.test(text) || /[\s\\]/.test(text)) return null;
        try {
            const url = new URL(/^www\./i.test(text) ? 'https://' + text : text);
            const host = url.hostname.replace(/\.$/, '');
            if (url.username || url.password || !host.includes('.') || /\.(localhost|local|internal|lan)$/.test(host)) return null;
            if (/^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[78]\d|9\d|1[01]\d|12[0-7])|22[4-9]|2[3-5]\d)\./.test(host)) return null;
            return url.href;
        } catch { return null; }
    }
    function readableHtml(html) {
        // Template contents remain inert, including remote images.
        const tpl = document.createElement('template');
        if (tpl.setHTML) tpl.setHTML(html);
        else tpl.innerHTML = html;
        tpl.content.querySelectorAll('script,style,template,noscript,[hidden],iframe,object').forEach(n => n.remove());
        tpl.content.querySelectorAll('br,p,div,tr,li').forEach(n => n.after('\n'));
        return tpl.content.textContent.trim();
    }
    function snapshot(data) {
        if (!data) throw Error('denied');
        const items = Array.from(data.items || []);
        const files = [...data.files, ...items.filter(i => i.kind === 'file').map(i => i.getAsFile()).filter(Boolean)];
        const doc = files.find(f => /\.(pdf|docx|xlsx|pptx)$/i.test(f.name) || f.type === 'application/pdf' || f.type.startsWith('application/vnd.openxmlformats-officedocument.'));
        const image = files.find(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name));
        if (doc || image) {
            const mode = doc ? 'docs' : 'images';
            return prefs[mode] ? {mode, file:doc || image} : null;
        }
        if (files.length || items.some(i => i.kind === 'file')) throw Error('file');
        const text = data.getData('text/plain');
        if (text) return text.trim() ? {text} : null;
        const html = data.getData('text/html');
        if (html) return {text:readableHtml(html)};
        for (const type of data.types) {
            if (!/^text\//i.test(type) || /rtf|html/i.test(type)) continue;
            const value = data.getData(type);
            if (value && !/[\x00-\x08\x0e-\x1f]/.test(value)) return {text:value};
        }
        const item = items.find(i => i.kind === 'string' && i.type === 'text/plain');
        if (item) return {text:new Promise((resolve,reject) => {
            const timeout = setTimeout(() => reject(Error('denied')),1500);
            item.getAsString(value => { clearTimeout(timeout); resolve(value); });
        })};
        if (data.types.length) throw Error('format');
        return null;
    }

    // Only user edits establish insertion intent. A focus change alone is insufficient.
    let editing = false, writing = false, current, lastEscape = -Infinity;
    function cancel() {
        current?.abort();
        if (openLanguageMenu) interruptedMenus.add(openLanguageMenu);
        openLanguageMenu = null;
        current = null;
    }
    function begin() {
        cancel();
        current = new AbortController();
        return current.signal;
    }
    function check(signal) { signal.throwIfAborted(); }
    function selection(el) {
        if (prefs.replace === 'always' || !editing || !el?.value) return null;
        const {value, selectionStart:a, selectionEnd:b} = el;
        return a === 0 && b === value.length ? null : {value,a,b};
    }
    document.addEventListener('pointerdown', e => {
        editing = e.target === source();
        if (editing || e.target.closest?.('button[aria-current],button[jsname=SHEbFd],button[jsname=qDeCrf],button[jsname=n87sxd],button[jsname=bl4nBb]')) cancel();
    }, true);
    document.addEventListener('input', e => {
        if (writing || !e.isTrusted) return;
        if (e.target === source() || e.target === site()) {
            cancel(); editing = e.target === source() && !!e.target.value;
            if (editing && prefs.replace === 'disabled' && e.inputType === 'insertFromPaste') {
                const signal = begin();
                languages(signal,e.target.value).catch(err => { if (!signal.aborted) report(err); });
            }
        }
    }, true);
    document.addEventListener('focusout', e => { if (e.target === source()) editing = false; }, true);
    document.addEventListener('keydown', e => {
        if (ignored(e.target) || e.isComposing) return;
        if (e.target === source() && (/^(Arrow|Home|End|Page)/.test(e.key) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a'))) editing = true;
        if (e.key !== 'Escape' || e.repeat || !prefs.escape) return;
        const now = performance.now();
        if (now - lastEscape > 500) { lastEscape = now; return; }
        lastEscape = -Infinity;
        e.preventDefault(); e.stopImmediatePropagation();
        cancel(); editing = false; clearActive();
    }, true);
    document.addEventListener('paste', e => {
        if (ignored(e.target) && !e.target.closest?.('dialog[data-pending]')) return;
        let data;
        try { data = snapshot(e.clipboardData); }
        catch (err) { cancel(); report(err); return; }
        if (!data) return;
        const range = selection(source());
        if (prefs.replace === 'disabled' && !data.file) {
            const isWebsite = prefs.websites && !range && typeof data.text === 'string' && website(data.text);
            if (!isWebsite) { cancel(); return; }
        }
        e.preventDefault(); e.stopImmediatePropagation();
        const signal = begin();
        const ready = Promise.resolve(data.text).then(text => {
            check(signal);
            if (data.file) return deliver(data, signal);
            if (!text?.trim()) return;
            const url = prefs.websites && !range && website(text);
            if (url) return deliver({mode:'websites',text:url},signal);
            const value = range ? range.value.slice(0,range.a) + text + range.value.slice(range.b) : text;
            return deliver({mode:'translate',text:value,caret:range ? range.a + text.length : value.length,editing:!!range},signal);
        });
        ready.catch(err => { if (!signal.aborted) report(err); });
    }, true);
    // Google keeps hidden controls for inactive modes mounted.
    const modeButtons = {translate:'bl4nBb',images:'SHEbFd',docs:'qDeCrf',websites:'n87sxd'};
    function activeMode() {
        return Object.keys(modeButtons).find(m => button(modeButtons[m])?.getAttribute('aria-current') === 'page') ||
            (source() ? 'translate' : site() ? 'websites' : new URL(location.href).searchParams.get('op'));
    }
    function fileInput(mode) {
        const selector = mode === 'docs' ? 'input[type=file][accept*="pdf"]' : 'input[type=file][accept*="png"]';
        return [...document.querySelectorAll(selector)].find(el => !el.disabled && (visible(el) || visible(el.parentElement) || el.closest('[jscontroller]') && visible(el.closest('[jscontroller]'))));
    }
    function receiver(mode) {
        const active = activeMode();
        if (active && active !== mode) return null;
        if (mode === 'translate') return source();
        if (mode === 'websites') return site();
        return fileInput(mode) || button(mode === 'docs' ? 'gQ2Xie' : 'X5DuWc');
    }
    function wait(signal, get, ms = 3000) {
        check(signal);
        return new Promise((resolve,reject) => {
            const finish = value => {
                clearInterval(timer); clearTimeout(deadline); signal.removeEventListener('abort',aborted);
                if (value) resolve(value); else reject(Error('unavailable'));
            };
            const aborted = () => finish(null);
            const poll = () => { const value = get(); if (value) finish(value); };
            const timer = setInterval(poll,40), deadline = setTimeout(aborted,ms);
            signal.addEventListener('abort',aborted,{once:true}); poll();
        });
    }
    let requestedMode;
    async function switchMode(mode,signal) {
        check(signal);
        if (!receiver(mode) || (requestedMode && requestedMode !== mode)) {
            requestedMode = mode;
            editing = false;
            const btn = button(modeButtons[mode]);
            if (!btn || btn.disabled) throw Error('unavailable');
            btn.click();
        }
        const result = await wait(signal, () => {
            for (const name of ['RCbdJd','zumM6d']) {
                const menu = button(name);
                if (interruptedMenus.has(menu) && menu.getAttribute('aria-expanded') === 'true') {
                    interruptedMenus.delete(menu);
                    menu.click();
                    return null;
                }
            }
            return receiver(mode);
        });
        check(signal); requestedMode = null;
        return result;
    }
    function setValue(el,value) {
        writing = true;
        try {
            el.value = value;
            el.dispatchEvent(new Event('input',{bubbles:true}));
        } finally { writing = false; }
    }
    function clearActive() {
        const mode = activeMode();
        const clear = button(mode === 'docs' ? 'gQ2Xie' : mode === 'websites' ? 'JH1vyc' : 'X5DuWc');
        if (clear) clear.click();
        else if (source() || site()) setValue(source() || site(),'');
    }
    let toastTimer;
    function notify(key) {
        const toast = document.getElementById('gt-toast') || document.createElement('div');
        toast.id = 'gt-toast'; toast.setAttribute('role','status'); toast.textContent = tr(key);
        document.body.append(toast); clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.remove(),4500);
    }
    function report(error) {
        if (prefs.errors) notify(Object.hasOwn(labels,error.message) ? error.message : 'unavailable');
    }

    let manual = null, languageRevision = 0;
    let openLanguageMenu;
    const interruptedMenus = new WeakSet();
    function languageNames() {
        const names = new Map();
        for (const el of document.querySelectorAll('[role=option][data-language-code]')) {
            const code = el.dataset.languageCode;
            if (!code || code === 'auto' || names.has(code)) continue;
            names.set(code, el.querySelector('.Llmcnf')?.textContent.trim() || code);
        }
        if (!names.size) for (const code of [...locales,'fr','es','de']) names.set(code, code);
        return names;
    }
    function tabs() {
        return [...document.querySelectorAll('[role=tablist]')].filter(el => visible(el) && el.querySelector('[data-language-code]')).slice(0,2);
    }
    const selected = () => tabs().map(group => group.querySelector('[aria-selected=true]')?.dataset.languageCode);
    function directions(names, preferences = prefs) {
        const match = code => names.has(code) ? code : region(code);
        const candidates = [preferences.primary,...navigator.languages,navigator.language,selected()[1],'en'].map(match);
        const primary = candidates.find(c => names.has(c));
        const secondary = [preferences.secondary,'en',...navigator.languages,selected()[1]].map(match).find(c => c !== primary && names.has(c));
        return [primary,secondary];
    }
    function detected(names) {
        const text = tabs()[0]?.querySelector('[data-language-code=auto][aria-selected=true]')?.innerText.trim();
        if (!text) return;
        return [...names].filter(([,name]) => name && text.includes(name)).sort((a,b) => b[1].length-a[1].length)[0]?.[0];
    }
    function targetFor(text,lang,names) {
        const [primary,secondary] = directions(names);
        if (!/\p{L}/u.test(text)) return primary;
        if (/[ぁ-ヿ]/.test(text)) lang = 'ja';
        else if (!lang && /[가-힣]/.test(text)) lang = 'ko';
        else if (!lang && /^\p{Script=Han}+$/u.test(text.trim()) && text.trim().length >= 2) lang = 'zh';
        return lang && lang.split('-')[0] === primary?.split('-')[0] ? secondary : primary;
    }
    async function choose(index,code,signal,revision) {
        check(signal);
        if (!code || revision !== languageRevision || !tabs()[index] || selected()[index] === code) return;
        const option = list => [...list].find(el => visible(el) && el.dataset.languageCode === code);
        let el = option(tabs()[index].querySelectorAll('[role=tab]'));
        const menu = button(index ? 'zumM6d' : 'RCbdJd');
        if (!el && menu) {
            interruptedMenus.delete(menu);
            openLanguageMenu = menu;
            if (menu.getAttribute('aria-expanded') !== 'true') menu.click();
            try { el = await wait(signal, () => option(document.querySelectorAll('[role=option][data-language-code]')),700); }
            catch {
                if (!signal.aborted && revision === languageRevision && menu.getAttribute('aria-expanded') === 'true') menu.click();
                return;
            }
        }
        check(signal);
        if (!el || revision !== languageRevision) return;
        el.click();
        if (el.getAttribute('role') === 'option') {
            await new Promise(resolve => setTimeout(resolve,180));
            check(signal);
            if (revision === languageRevision && menu?.getAttribute('aria-expanded') === 'true') menu.click();
            if (openLanguageMenu === menu) openLanguageMenu = null;
        }
        await wait(signal, () => selected()[index] === code || revision !== languageRevision,800).catch(() => {});
    }
    async function languages(signal,text = '',previous) {
        if (!prefs.smart || !tabs().length) return;
        const revision = languageRevision;
        await choose(0,manual?.[0] || 'auto',signal,revision);
        check(signal);
        if (revision !== languageRevision) return;
        const names = languageNames();
        let lang;
        if (!manual && text && /\p{L}/u.test(text)) {
            lang = await wait(signal, () => {
                const code = detected(names);
                return code && code !== previous && source()?.value === text && code;
            },1200).catch(() => null);
            check(signal);
            if (source()?.value !== text || revision !== languageRevision) return;
            lang ||= detected(names);
        }
        await choose(1,manual?.[1] || targetFor(text,lang,names),signal,revision);
    }
    function takeover() {
        if (!prefs.smart) return;
        openLanguageMenu = null;
        const rev = ++languageRevision;
        manual = selected(); updateTools();
        setTimeout(() => { if (rev === languageRevision && tabs().length) manual = selected(); },150);
    }
    document.addEventListener('click', e => {
        if (!e.isTrusted || !e.target.closest('[data-language-code],button[jsname=dnDxad]')) return;
        takeover();
    },true);
    document.addEventListener('keydown', e => {
        if (e.isTrusted && ((e.ctrlKey && e.shiftKey && e.code === 'KeyS') ||
            (e.target.closest('[data-language-code]') && ['Enter',' ','ArrowRight','ArrowLeft'].includes(e.key)))) takeover();
    },true);
    function element(tag,text) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        return node;
    }
    function action(key,fn) {
        const b = element('button',tr(key)); b.type = 'button'; b.onclick = fn; return b;
    }
    function modal(title) {
        const dialog = element('dialog'); dialog.className = 'gt-dialog'; dialog.setAttribute('aria-label',tr(title));
        dialog.append(element('h2',tr(title)));
        document.body.append(dialog);
        dialog.addEventListener('close',() => dialog.remove(),{once:true});
        return dialog;
    }
    function confirmDocument(file,signal) {
        check(signal);
        return new Promise(resolve => {
            const dialog = modal('upload');
            dialog.dataset.pending = 'true';
            const close = () => dialog.close();
            signal.addEventListener('abort',close,{once:true});
            dialog.addEventListener('close',() => {
                signal.removeEventListener('abort',close);
                resolve(dialog.returnValue === 'upload');
            });
            dialog.append(element('p',file.name),action('cancel',close),action('upload',() => dialog.close('upload')));
            dialog.showModal();
        });
    }
    async function imageFile(file) {
        try {
            const bitmap = await createImageBitmap(file);
            try {
                if (/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
                const canvas = element('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
                canvas.getContext('2d').drawImage(bitmap,0,0);
                const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
                if (!blob) throw Error();
                return new File([blob],'paste.png',{type:'image/png'});
            } finally { bitmap.close(); }
        } catch { throw Error('file'); }
    }
    async function deliverFile(mode,file,signal) {
        check(signal);
        let input = fileInput(mode);
        const transfer = new DataTransfer(); transfer.items.add(file);
        let backup;
        if (!input && mode === 'docs') throw Error('file');
        if (!input && mode === 'images') {
            // The result view consumes drops without replacing the image. Keep a local recovery copy.
            const original = document.querySelector('.CMhTbb.eHJoHd img[src^="blob:"]');
            const clear = button('X5DuWc');
            if (!original || !clear || new URL(original.src).origin !== location.origin) throw Error('file');
            const response = await fetch(original.src,{signal});
            backup = await response.blob();
            check(signal);
            if (!backup.size || !backup.type.startsWith('image/') || !original.isConnected || !visible(clear)) throw Error('file');
            clear.click();
        }
        try {
            if (!input) input = await wait(signal, () => fileInput(mode));
            check(signal);
            input.files = transfer.files;
            if (!input.files.length) throw Error('file');
            input.dispatchEvent(new Event('change',{bubbles:true}));
            if (backup) await wait(signal, () => button('X5DuWc'),10000);
        } catch (err) {
            if (backup && !signal.aborted) {
                const dialog = modal('file');
                const link = element('a',tr('save'));
                link.href = URL.createObjectURL(backup); link.download = 'original';
                dialog.addEventListener('close',() => URL.revokeObjectURL(link.href),{once:true});
                dialog.append(link,action('cancel',()=>dialog.close())); dialog.showModal();
                return;
            }
            throw err;
        }
        if (mode === 'docs') {
            const submit = await wait(signal,() => {
                const b = button('vSSGHe'); return b && !b.disabled && b;
            });
            check(signal); submit.click();
        }
    }
    async function deliver({mode,text,caret,editing:insert,file},signal) {
        if (file && !file.size) throw Error('file');
        if (mode === 'images') file = await imageFile(file);
        if (mode === 'docs') {
            const types = {
                pdf: 'application/pdf',
                docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            };
            const ext = file.name.split('.').pop().toLowerCase();
            if (file.size > 10 * 1024 * 1024 || !Object.hasOwn(types,ext) ||
                (file.type && file.type !== 'application/octet-stream' && types[ext] !== file.type)) throw Error('file');
        }
        await switchMode(mode,signal);
        check(signal);
        if (mode === 'translate') {
            const previous = prefs.smart && !manual ? detected(languageNames()) : null;
            const el = source();
            el.focus({preventScroll:true}); setValue(el,text);
            el.setSelectionRange(caret,caret); editing = insert;
            await languages(signal,text,previous);
            return;
        }
        editing = false;
        if (mode === 'docs' && !prefs.sendDocs && !await confirmDocument(file,signal)) return;
        check(signal);
        await languages(signal); check(signal);
        await wait(signal, () => receiver(mode)); check(signal);
        if (file) return deliverFile(mode,file,signal);
        const el = site(); setValue(el,text);
        if (prefs.websites && prefs.openSites) {
            const submit = await wait(signal,() => {
                const b = button('nCAJed'); return b && !b.disabled && b;
            });
            check(signal);
            if (site()?.value !== text) return;
            submit.click();
            setTimeout(() => {
                if (!signal.aborted && document.hasFocus() && site()?.value === text) report(Error('blocked'));
            },700);
        }
    }
    const style = element('style', `
        #gt-tools,.gt-dialog,#gt-toast { font: 14px/1.5 system-ui,sans-serif; color-scheme:light dark; --gt-accent:light-dark(#135aba,#adccff); }
        #gt-tools { display:inline-flex; flex-wrap:wrap; gap:5px; margin:4px 0 4px auto; vertical-align:middle; }
        nav:has(#gt-tools) { display:flex; align-items:center; flex-wrap:wrap; }
        #gt-tools button,.gt-dialog button,.gt-dialog select { color:var(--gt-accent); background:Canvas; border:1px solid color-mix(in srgb,CanvasText 25%,transparent); border-radius:18px; font:inherit; padding:6px 12px; cursor:pointer; }
        #gt-tools button:hover,.gt-dialog button:hover { background:color-mix(in srgb,var(--gt-accent) 12%,Canvas); }
        #gt-tools .gt-settings { display:grid; place-items:center; padding:0; width:36px; height:36px; border:0; color:inherit; background:transparent; }
        #gt-tools [data-state=manual] {color:light-dark(#904200,#ffbd8a)}
        #gt-tools [data-state=off] {color:GrayText}
        .gt-dialog { margin:auto; box-sizing:border-box; width:min(440px,94vw); max-height:90dvh; overflow:auto; overflow-wrap:anywhere; padding:22px; border:0; border-radius:20px; background:Canvas; color:CanvasText; box-shadow:0 8px 40px #0003; }
        .gt-dialog::backdrop { background:#15182070; }
        .gt-dialog h2 { font-size:20px; margin:0 0 14px; }
        .gt-dialog label { display:flex; gap:8px; justify-content:space-between; align-items:center; margin:9px 0; }
        .gt-dialog select { width:62%; min-width:0; color:CanvasText; }
        .gt-dialog input { width:18px; height:18px; accent-color:var(--gt-accent); }
        .gt-dialog :disabled {opacity:.5}
        .gt-dialog button { margin:6px 5px 0 0; }
        .gt-dialog button:last-child { background:var(--gt-accent);color:Canvas; }
        .gt-dialog [role=alert] { color:light-dark(#ac2119,#ffa89e); }
        #gt-toast { position:fixed; inset:auto 12px 20px auto; z-index:2147483647; max-width:min(360px,80vw); background:#303134;color:white; border-radius:12px; padding:12px 16px; pointer-events:none; }
    `);
    document.head.append(style);
    let menuId, menuLabel;
    function openSettings() {
        if (find('dialog.gt-dialog')) return;
        const dialog = modal('settings');
        const fields = {};
        const names = languageNames();
        for (const code of [prefs.primary,prefs.secondary]) if (code !== 'auto' && !names.has(code)) names.set(code,code);
        const langs = [['auto',tr('auto')],...[...names].map(([code,name]) => [code,`${name} (${code})`])];
        const choices = {primary:langs,secondary:langs,replace:['adaptive','always','disabled'].map(key => [key,tr(key)]),
            locale:[['auto',tr('auto')],...locales.map((lang,i)=>[lang,['English','繁體中文','简体中文','日本語','한국어'][i]])]};
        const error = element('div'); error.setAttribute('role','alert');
        function dependencies() {
            // Preview each Auto option even when the current selection is manual.
            const [primary] = directions(names, {primary:'auto', secondary:'auto'});
            const [,secondary] = directions(names, {primary:fields.primary.value, secondary:'auto'});
            for (const [field,code] of [[fields.primary,primary],[fields.secondary,secondary]]) {
                const result = code ? names.get(code) : tr('keepTarget');
                field.options[0].text = `${tr('auto')} · ${result}`;
                field.title = field.selectedOptions[0].text;
            }
            fields.primary.disabled = fields.secondary.disabled = !fields.smart.checked;
            for (const [key,base] of [['sendDocs','docs'],['openSites','websites']]) {
                fields[key].disabled = !fields[base].checked;
                if (fields[key].disabled) fields[key].checked = false;
            }
        }
        function populate(values) {
            for (const [key,el] of Object.entries(fields)) {
                if (choices[key]) el.value = String(values[key]); else el.checked = values[key];
            }
            error.textContent = ''; dependencies();
        }
        for (const key of ['smart','primary','secondary','replace','images','docs','sendDocs','websites','openSites','escape','errors','locale']) {
            const label = element('label',tr(key));
            const el = element(choices[key] ? 'select' : 'input');
            if (choices[key]) for (const [v,text] of choices[key]) el.add(new Option(text,v));
            else el.type = 'checkbox';
            fields[key] = el; el.name = key; el.onchange = dependencies;
            label.append(el); dialog.append(label);
        }
        populate(prefs);
        dialog.append(error,action('reset',()=>populate(defaults)),action('cancel',()=>dialog.close()),action('save',()=>{
            const draft = {};
            for (const [key,el] of Object.entries(fields)) draft[key] = choices[key] ? el.value : el.checked;
            try {
                const next = normalize(draft);
                GM_setValue(KEY,next);
                if (prefs.smart !== next.smart) manual = null;
                prefs = next; languageRevision++;
            } catch (err) { error.textContent = tr(err.message === 'duplicate' ? 'duplicate' : 'storage'); return; }
            dialog.close(); updateTools(); notify('saved');
        }));
        dialog.showModal();
    }
    function toggleLanguage() {
        if (!prefs.smart) return openSettings();
        if (!manual) return takeover();
        manual = null; languageRevision++; updateTools();
        const signal = current?.signal || begin();
        languages(signal,source()?.value || '').catch(err => { if (!signal.aborted) report(err); });
    }
    function settingsButton() {
        const gear = element('button');
        gear.type = 'button';
        gear.className = 'gt-settings';
        gear.onclick = openSettings;
        gear.setAttribute('aria-haspopup','dialog');
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns,'svg');
        svg.setAttribute('viewBox','0 0 24 24');
        svg.setAttribute('width','22');
        svg.setAttribute('height','22');
        svg.setAttribute('aria-hidden','true');
        const path = document.createElementNS(ns,'path');
        path.setAttribute('fill','currentColor');
        path.setAttribute('fill-rule','evenodd');
        path.setAttribute('d','M10 2h4l.6 2.5 1.2.5L18 3.7l2.8 2.8-1.3 2.2.5 1.2 2 .6v3l-2 .6-.5 1.2 1.3 2.2-2.8 2.8-2.2-1.3-1.2.5L14 22h-4l-.6-2.5-1.2-.5L6 20.3l-2.8-2.8 1.3-2.2-.5-1.2-2-.6v-3l2-.6.5-1.2-1.3-2.2L6 3.7 8.2 5l1.2-.5Z M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8');
        svg.append(path);
        gear.append(svg);
        return gear;
    }
    function updateTools() {
        if (menuLabel !== tr('settings')) {
            if (menuId != null && typeof GM_unregisterMenuCommand === 'function') GM_unregisterMenuCommand(menuId);
            menuLabel = tr('settings'); menuId = GM_registerMenuCommand(menuLabel,openSettings);
        }
        const nav = button('bl4nBb')?.closest('nav');
        if (!nav) return;
        let tools = document.getElementById('gt-tools');
        if (!tools) {
            tools = element('div'); tools.id = 'gt-tools';
            tools.append(action('smart',toggleLanguage),settingsButton());
        }
        if (tools.parentElement !== nav) nav.append(tools);
        const [toggle,settings] = tools.children;
        const state = !prefs.smart ? 'off' : manual ? 'manual' : 'smart';
        toggle.dataset.state = state; toggle.textContent = tr(state);
        toggle.title = tr(!prefs.smart ? 'settings' : manual ? 'resume' : 'pause');
        toggle.setAttribute('aria-description',toggle.title);
        settings.title = tr('settings');
        settings.setAttribute('aria-label',settings.title);
    }
    updateTools();
    new MutationObserver(() => {
        if (!document.getElementById('gt-tools') && button('bl4nBb')) updateTools();
    }).observe(document.body,{childList:true,subtree:true});
    if (startupMessage) notify(startupMessage);
})();

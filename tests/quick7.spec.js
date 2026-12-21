import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test.beforeEach(async ({page, baseURL}) => {
    expect(new URL(baseURL).hostname).toBe('127.0.0.1');
    await page.route('**/*', r => new URL(r.request().url()).origin === baseURL ? r.continue() : r.abort());
    await page.route('https://www.gstatic.com/firebasejs/**', r => r.fulfill({
        contentType:'application/javascript',
        body: 'export function onAuthStateChanged(a,cb){queueMicrotask(()=>cb(null))}\n' +
            'initializeApp getAuth createUserWithEmailAndPassword signInWithEmailAndPassword GoogleAuthProvider signInWithPopup signOut deleteUser EmailAuthProvider reauthenticateWithCredential reauthenticateWithPopup sendEmailVerification sendPasswordResetEmail getFirestore doc setDoc getDoc updateDoc deleteDoc collection getDocs query orderBy limit addDoc'.split(' ').map(name=>'export function '+name+'(){return {}}').join('\n')
    }));
    await page.addInitScript(()=>localStorage.setItem('fenupx_cookie_consent','accepted'));
    page.on('pageerror',e=>{ throw e; });
    page.on('dialog', d => d.accept());
    await page.goto('/index.html');
    await page.click('#btn-yazili-modulu');
});
async function scope(page, grade='7', scenario='2') {
    await page.selectOption('#exam-select-grade', grade);
    await page.selectOption('#exam-select-scenario', scenario);
    await page.click('#btn-scope-continue');
}
test('Öğrenme çıktıları ve PDF', async ({page}, info) => {
    await scope(page);
    await page.click('#btn-choice-go-study');
    await page.click('#btn-chooser-quick');
    const sections = page.locator('.quick-section');
    const select = page.locator('#quick-outcome');
    await expect(select).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:info.outputPath('entry.png'),scale:'css'});
    console.log(info.project.name, 'entry', await page.evaluate(()=>['.exam-study-toolbar','#quick-outcome','.quick-section .exam-lead'].map(selector=>document.querySelector(selector).getBoundingClientRect().top)));
    const fs = page.locator('#btn-study-fullscreen');
    await expect(fs).toHaveAccessibleName('Tam ekran');
    expect(await fs.evaluate(el=>getComputedStyle(el,'::after').content)).toContain('Tam ekran');
    const outline = sections.first().locator('details.quick-topics');
    await expect(outline.locator('ul')).toBeHidden();
    await expect(sections.first().locator('h2,h3')).toHaveCount(1);
    const spacing = await outline.evaluate(el => {
        const next = el.closest('.quick-section').nextElementSibling;
        const panel = el.closest('#exam-card-article');
        const title = next.querySelector('.exam-card-title');
        const bottom = next.querySelector('.exam-body-p:last-of-type').getBoundingClientRect().bottom;
        return {
            gap: title.getBoundingClientRect().top - el.querySelector('summary').getBoundingClientRect().bottom,
            remaining: Math.min(innerHeight, panel.getBoundingClientRect().bottom) - bottom
        };
    });
    console.log(info.project.name, 'spacing', spacing);
    expect(spacing.gap).toBeGreaterThanOrEqual(0);
    expect(spacing.gap).toBeLessThanOrEqual(48);
    if (page.viewportSize().width >= 1366) expect(spacing.remaining).toBeGreaterThanOrEqual(0);
    await expect(page.locator('.quick-section .exam-lead').first()).toBeInViewport();
    if (page.viewportSize().width < 768) {
        const toolbar = page.locator('.exam-study-toolbar');
        expect((await toolbar.boundingBox()).height).toBeLessThan(65);
        expect((await select.boundingBox()).y).toBeLessThan(200);
    }
    await outline.locator('summary').press('Enter');
    await expect(outline.locator('li')).toHaveCount(6);
    await expect(outline.locator('ul')).toBeVisible();
    await outline.locator('summary').press('Enter');
    await expect(outline.locator('ul')).toBeHidden();
    const total = await sections.count();
    await expect(page.locator('#exam-card-next,#exam-card-prev')).toHaveCount(0);
    await select.selectOption({index:2});
    expect(new Set(await sections.evaluateAll(nodes => nodes.map(n => n.dataset.outcome)))).toEqual(new Set([await select.inputValue()]));
    await select.selectOption('');
    await expect(sections).toHaveCount(total);
    await page.locator('.quick-section img').first().evaluate(img=>img.decode());
    await page.screenshot({path:info.outputPath('quick.png')});
    const dimensions = await page.locator('#exam-card-article').evaluate(el => [innerWidth,el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight,el.getBoundingClientRect().top]);
    console.log(info.project.name, total, dimensions);
    expect(dimensions[2]).toBeLessThanOrEqual(dimensions[1]+1);
    expect(dimensions[3]).toBeGreaterThan(200);
    expect(dimensions[4]).toBeGreaterThan(dimensions[3]);
    await select.focus();
    await expect(select).toBeFocused();
    await page.click('#btn-study-fullscreen');
    await expect(page.locator('#exam-view-study')).toHaveClass(/fullscreen-study-active/);
    await expect(fs).toHaveAccessibleName('Tam Ekrandan Çık');
    await expect(page.locator('#btn-study-toggle-plan')).toBeHidden();
    await expect(select).toBeVisible();
    await page.screenshot({path:info.outputPath('full.png')});
    await page.click('#btn-study-fullscreen');
    await expect(page.locator('#exam-view-study')).not.toHaveClass(/fullscreen-study-active/);
    await page.locator('.quick-section [data-lightbox-src]').first().press('Enter');
    await expect(page.locator('#exam-lightbox-modal')).toBeVisible();
    await page.click('#btn-lightbox-close');
    await sections.last().scrollIntoViewIfNeeded();
    await page.click('#btn-study-pdf-download');
    await expect(page.locator('#exam-print-preview-modal')).toBeVisible();
    await expect(page.locator('.study-print-quick-group')).toHaveCount(4);
    if (info.project.name === 'desktop-1366') {
        const pdf = await page.pdf({format:'A4',path:info.outputPath('quick.pdf')});
        expect(pdf.toString('ascii',0,4)).toBe('%PDF');
    }
    await page.click('#btn-print-preview-close');
    await page.click('#btn-study-mode-deep');
    await expect(page.locator('.comp-outcome-doc')).toBeVisible();
    await page.click('#btn-study-mode-quick');
    await expect(select).toBeVisible();
});
test('Prova çözümüne dönüş', async ({page},info) => {
    test.setTimeout(60000);
    await scope(page);
    await page.click('#btn-choice-go-practice');
    await page.click('#exam-start-practice');
    await page.locator('#practice-single-question-container textarea').first().fill('Deneme');
    if (await page.locator('[data-nav-q]').last().isVisible()) await page.locator('[data-nav-q]').last().click();
    else {
        await page.click('#btn-practice-q-picker');
        await page.locator('[data-picker-q]').last().click();
    }
    await page.click('#btn-practice-finish');
    const nav = page.locator('[data-eval-q]');
    await nav.first().waitFor();
    const read = () => page.evaluate(()=>JSON.parse(localStorage.fenupx_exam_pilot_v1));
    for (const i of [0,Math.floor(await nav.count()/2),await nav.count()-1]) {
        await nav.nth(i).click();
        const before = await read();
        const outcome = await page.locator('.eval-card .exam-qmeta span').nth(1).innerText();
        await page.click('#eval-topic');
        await expect(page.locator('#quick-outcome')).toHaveValue(outcome);
        if (!i) await page.screenshot({path:info.outputPath('review.png')});
        if (i === 0) await page.goBack();
        else await page.click('#btn-study-back-choice');
        await expect(nav.nth(i)).toHaveClass(/active/);
        const after = await read();
        expect(after.attempt.answers).toEqual(before.attempt.answers);
        expect(after.savedStudy).toEqual(before.savedStudy);
        expect(after.attempt.evaluations).toEqual(before.attempt.evaluations);
    }
    const final = await read();
    await page.reload();
    if (!await page.locator('#exam-select-grade').isVisible()) await page.click('#btn-yazili-modulu');
    await scope(page);
    await page.click('#btn-resume-saved-work');
    await expect(nav.last()).toHaveClass(/active/);
    expect((await read()).attempt.answers).toEqual(final.attempt.answers);
    await nav.first().click();
    for (let i=0;i<await nav.count();i++) {
        await expect(nav.nth(i)).toHaveClass(/active/);
        await page.click('#btn-eval-zero');
    }
    await page.click('#btn-eval-to-summary');
    const topic = page.locator('[data-return-card]').first();
    await expect(topic).toContainText('İlgili konuya dön');
    const code = await topic.locator('.return-card-code').innerText();
    await topic.click();
    await expect(page.locator('#quick-outcome')).toHaveValue(code);
    await page.click('#btn-study-back-choice');
    await expect(topic).toBeVisible();
    expect((await read()).attempt.score).toBe(0);
});
for (const grade of ['5','6']) test('Kartlar '+grade, async ({page})=>{
    await scope(page,grade,'1');
    await page.click('#btn-choice-go-study');
    await page.click('#exam-card-next');
    await expect(page.locator('#exam-card-prev')).toBeEnabled();
});

test('Senaryo değişince yalnız dağılımdaki çıktılar gösterilir', async ({page},info)=>{
    test.setTimeout(60000);
    const data = name => JSON.parse(readFileSync('data/exam/content-v6/'+name+'.json','utf8'));
    const scenarios = data('senaryo_kayitlari').scenarios;
    const cards = [...data('pilot_7_senaryo2').cards,
        ...Object.values(data('ek_icerik').cards)];
    const all = new Set();
    for (const sc of scenarios) {
        await scope(page,'7',sc.code.slice(1));
        await page.click('#btn-choice-go-study');
        await page.click('#btn-chooser-quick');
        const expected = cards.filter(c=>sc.distribution.some(d=>d.outcome_id===c.outcome_id));
        const actual = await page.locator('.quick-section').evaluateAll(nodes=>nodes.map(n=>n.dataset.card));
        expect(actual.sort()).toEqual(expected.map(c=>c.id).sort());
        actual.forEach(id=>all.add(id));
        await page.locator('.quick-section img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{ img.loading='eager'; return img.decode(); })));
        const overflows = await page.locator('.quick-section img').evaluateAll(imgs=>imgs.filter(img=>img.getBoundingClientRect().right > innerWidth+1).map(img=>img.src));
        expect(overflows).toEqual([]);
        await page.click('#btn-study-back-choice');
        await page.click('#btn-exam-step-back');
    }
    expect(all.size).toBe(52);
    expect(cards.filter(c=>!all.has(c.id)).every(c=>c.outcome_id==='FB.7.1.2')).toBe(true);
});

test('Eski konumda senaryo uyuşmazlığı güvenli listeye döner',async ({page})=>{
    await scope(page);
    await page.click('#btn-choice-go-study');
    await page.click('#btn-chooser-quick');
    await page.selectOption('#quick-outcome',{index:2});
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.fenupx_exam_pilot_v1).savedStudy?.cardIdx)).toBeGreaterThan(0);
    await page.click('#btn-study-back-choice');
    await page.click('#btn-exam-step-back');
    await scope(page,'7','1');
    const warning = page.waitForEvent('dialog');
    await page.click('#btn-resume-saved-work');
    expect((await warning).message()).toContain('eşleşmedi');
    await expect(page.locator('#quick-outcome')).toHaveValue('');
    await expect(page.locator('.quick-section')).toHaveCount(48);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    expect(await page.evaluate(()=>JSON.parse(localStorage.fenupx_exam_pilot_v1).savedStudy.scenarioNumber)).toBe(2);
});


// R8 • S3 ve S2 birlikte dört etkin uzay çıktısını kapsar.
test('Uzay Çağı R8 • iki mod ve baskı', async ({page},info)=>{
    test.setTimeout(100000);
    for (const [scenario, entries] of [
        ['3', [[1,'tubitak','fb711-turkiye','yüksek çözünürlüklü keşif'],[3,'enkaz','fb713-cozum','yakın geçiş'],[4,'proxima','fb714-renk','4,24 yıl önce']]],
        ['2', [[5,'adres','fb715-adres','Avcı (Orion)']]]
    ]) {
        await scope(page,'7',scenario);
        await page.click('#btn-choice-go-study');
        await page.click('#btn-chooser-quick');
        for(const [num,asset,section,phrase] of entries) {
            const id='FB.7.1.'+num;
            await page.selectOption('#quick-outcome',id);
            if (num===4) {
                const starText=page.locator('#exam-card-article');
                await expect(starText).toContainText('Güneş’ten sonra bize en yakın yıldız Proxima Centauri');
                await expect(starText).not.toContainText(/(?:8|sekiz) Güneş kütlesi|Güneş kadar veya daha az/i);
                await expect(starText).toContainText('nötron yıldızı ya da kara delik');
            }
            const img=page.locator('.quick-section img[src*="uzay-r8-'+asset+'.webp"]');
            await img.scrollIntoViewIfNeeded();
            await img.evaluate(i=>i.decode());
            expect((await img.getAttribute('alt')).length).toBeGreaterThan(25);
            await expect(img).toBeVisible();
            const gap=await img.evaluate(el=>el.nextElementSibling.getBoundingClientRect().top-el.getBoundingClientRect().bottom);
            expect(gap).toBeGreaterThanOrEqual(0);
            const card=img.locator('xpath=ancestor::section[1]');
            await expect(card).toHaveAttribute('data-outcome',id);
            expect(await card.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
            const paragraph=await card.locator('.exam-body-p').first().innerText();
            await img.click();
            await expect(page.locator('#exam-lightbox-modal')).toBeVisible();
            await page.screenshot({path:info.outputPath(asset+'-zoom.png'),scale:'css'});
            await page.click('#btn-lightbox-close');
            await card.screenshot({path:info.outputPath(asset+'-quick.png'),scale:'css'});
            await page.click('#btn-study-pdf-download');
            const modal=page.locator('#exam-print-preview-modal');
            await expect(modal).toContainText(paragraph);
            await modal.locator('img[src*="uzay-r8-'+asset+'.webp"]').first().evaluate(i=>i.decode());
            if (info.project.name==='desktop-1366' && num===4) {
                await modal.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
                await page.pdf({format:'A4',path:info.outputPath('quick-s3.pdf')});
            }
            await page.click('#btn-print-preview-close');
            await page.click('#btn-study-mode-deep');
            const sel=page.locator('#comp-outcome-select');
            if(await sel.isVisible()) await sel.selectOption(id);
            else await page.locator('[data-comp-outcome="'+id+'"]:visible').first().click();
            const block=page.locator('.comp-outcome-doc #'+section);
            await expect(block).toContainText(phrase);
            if (num===5) await expect(block).toContainText('Kozmik Kapsama Sırası');
            if (num===4) {
                const deep=page.locator('.comp-outcome-doc');
                await expect(deep).toContainText('Güneş’ten sonra bize en yakın yıldız Proxima Centauri');
                await expect(deep).not.toContainText(/(?:8|sekiz) Güneş kütlesi|Güneş kadar veya daha az/i);
                await expect(deep).toContainText('Nötron Yıldızı VEYA Kara Delik');
            }
            await block.locator('h3').scrollIntoViewIfNeeded();
            await block.getByText(phrase,{exact:false}).first().evaluate(el=>el.scrollIntoView({block:'center'}));
            await page.screenshot({path:info.outputPath(asset+'-detail.png'),scale:'css'});
            await block.screenshot({path:info.outputPath(asset+'-deep.png'),scale:'css'});
            expect(await block.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
            await page.click('#btn-study-pdf-download');
            await expect(modal).toContainText(phrase);
            if (info.project.name==='desktop-1366' && num===4) await page.pdf({format:'A4',path:info.outputPath('deep.pdf')});
            await page.click('#btn-print-preview-close');
            await page.click('#btn-study-mode-quick');
        }
        await page.click('#btn-study-back-choice');
        await page.click('#btn-exam-step-back');
    }
});



test('Başlık hizası', async ({page},info)=>{
    test.setTimeout(65000);
    async function check(key, selector) {
        await page.waitForTimeout(850);
        const m=await page.locator(selector).first().evaluate(el=>{
            const r=el.getBoundingClientRect();
            const blockers=[...document.querySelectorAll('.quick-filter,#exam-cardnav,header,.exam-study-toolbar')].filter(n=>!n.contains(el)).map(n=>n.getBoundingClientRect()).filter(b=>b.width && b.left<r.right && b.right>r.left && b.top<innerHeight);
            const top=Math.max(0,...blockers.map(b=>b.bottom));
            const hit=document.elementFromPoint(r.left+r.width/2,r.top+2);
            return [Math.round(r.top),Math.round(top),Math.round(r.top-top),el.contains(hit),r.bottom<=innerHeight];
        });
        console.log(info.project.name,key,JSON.stringify(m));
        await page.screenshot({path:info.outputPath(key+'.png'),scale:'css'});
        expect(m.slice(2),key).toEqual([expect.any(Number),true,true]);
        expect(m[2],key).toBeGreaterThanOrEqual(0);
    }
    await scope(page,'7','3');
    await page.click('#btn-choice-go-study');
    await page.click('#btn-chooser-quick');
    await page.selectOption('#quick-outcome','FB.7.1.4');
    await check('quick','.quick-section h3');
    await page.click('.quick-topics summary');
    await check('outline','.quick-section h3');
    await page.click('#btn-study-mode-deep');
    const sel=page.locator('#comp-outcome-select');
    if(await sel.isVisible()) await sel.selectOption('FB.7.1.3');
    else await page.locator('[data-comp-outcome="FB.7.1.3"]:visible').first().click();
    await check('deep','.comp-outcome-title');
    await page.click('[data-roadmap-target="fb713-cozum"]');
    await check('jump','#fb713-cozum h3');
    await page.click('#btn-study-jump-practice');
    await page.click('#exam-start-practice');
    await page.locator('#practice-single-question-container textarea').first().fill('Kontrol');
    if(await page.locator('[data-nav-q]').last().isVisible()) await page.locator('[data-nav-q]').last().click();
    else {await page.click('#btn-practice-q-picker');await page.locator('[data-picker-q]').last().click();}
    await page.click('#btn-practice-finish');
    await page.locator('[data-eval-q]').first().click();
    await page.click('#eval-topic');
    await check('return','.quick-section h3');
    await page.click('#btn-study-back-choice');
    await expect(page.locator('.eval-card')).toContainText('Kontrol');
});

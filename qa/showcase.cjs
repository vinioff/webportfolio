const assert = require('node:assert/strict');
const { mkdtemp } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4173/';
const sizes = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];

function land(page, selector, index, line) {
    return page.locator(selector).nth(index).evaluate((el, fraction) => {
        window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight * fraction, behavior: 'instant' });
    }, line);
}

const focusInside = page => page.evaluate(() => document.querySelector('#project-dialog').contains(document.activeElement));

async function test(page, mobile) {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.url().startsWith(url) && response.status() >= 400) errors.push(response.url()); });

    await page.goto(url);
    assert.equal(await page.locator('html').getAttribute('data-motion'), 'on');
    const cards = page.locator('.project-card');
    const line = mobile ? .52 : .105;
    await land(page, '.project-marker', 1, line);
    await page.waitForFunction(() => document.querySelectorAll('.project-card')[1].hasAttribute('data-highlighted'));
    const receded = await cards.first().evaluate(el => Number(el.style.getPropertyValue('--recede')));
    assert.ok(receded > .7);
    const position = await cards.nth(1).evaluate(el => getComputedStyle(el).position);
    assert.equal(position, mobile ? 'relative' : 'sticky');

    await land(page, '.project-marker', 0, line);
    await page.waitForFunction(() => document.querySelector('.project-card').hasAttribute('data-highlighted'));
    assert.ok(await cards.first().evaluate(el => Number(el.style.getPropertyValue('--recede'))) < receded);

    const link = cards.first().locator('[data-project-open]');
    if (mobile) await link.tap();
    else { await link.focus(); await page.keyboard.press('Enter'); }
    const dialog = page.getByRole('dialog', { name: 'CAT-Assist' });
    assert.ok(await dialog.isVisible());
    assert.ok(await focusInside(page));
    assert.match(await dialog.locator('.project-dialog-role').innerText(), /Desenvolvi/);
    const repository = dialog.getByRole('link', { name: 'Abrir repositório' });
    assert.equal(await repository.getAttribute('href'), 'https://github.com/vinioff/CAT-Assist-Web.git');
    assert.equal(await repository.getAttribute('aria-haspopup'), null);
    assert.equal(await repository.getAttribute('aria-describedby'), 'new-tab');
    assert.equal(await dialog.getByRole('link', { name: /Repositório mobile/i }).getAttribute('href'), 'https://github.com/vinioff/CAT-Assist-Mobile.git');
    assert.equal(await dialog.locator('video').getAttribute('preload'), 'none');
    await dialog.locator('summary').click();
    assert.equal(await dialog.locator('.gallery-grid img:visible').count(), 6);
    if (mobile) await dialog.getByRole('button', { name: 'Fechar projeto' }).tap();
    else {
        for (let i = 0; i < 18; i++) {
            await page.keyboard.press('Tab');
            assert.ok(await focusInside(page), 'Tab permanece dentro do diálogo');
        }
        await page.keyboard.press('Escape');
    }
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await link.evaluate(el => document.activeElement === el));

    const timeline = page.locator('.timeline');
    const progress = () => timeline.evaluate(el => Number(el.style.getPropertyValue('--timeline-progress')));
    await land(page, '.timeline-item', 0, .57);
    await page.waitForFunction(() => !!document.querySelector('.timeline').style.getPropertyValue('--timeline-progress'));
    const start = await progress();
    await land(page, '.timeline-item', 2, .40);
    await page.waitForFunction(() => document.querySelectorAll('.timeline-item[data-reached]').length === 3);
    assert.equal(await progress(), 1);
    await land(page, '.timeline-item', 0, .57);
    await page.waitForFunction(() => Number(document.querySelector('.timeline').style.getPropertyValue('--timeline-progress')) < .45);
    assert.equal(await progress(), start);

    await page.getByRole('button', { name: /Animações:/ }).click();
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-motion'), 'off');
    assert.equal(await cards.first().evaluate(el => getComputedStyle(el).position), 'relative');
    assert.equal(await timeline.evaluate(el => getComputedStyle(el, '::after').scale), 'none');
    await cards.nth(1).locator('[data-project-open]').click();
    const senai = page.getByRole('dialog', { name: /Faculdade SENAI/ });
    assert.ok(await senai.isVisible());
    assert.equal(await senai.getByRole('link', { name: 'Abrir site' }).getAttribute('href'), 'https://faculdade.sn123.com.br/');
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await senai.getByRole('button', { name: 'Fechar projeto' }).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    assert.deepEqual(errors, []);
}

async function smoothScroll(page, selector, index, line, duration) {
    await page.locator(selector).nth(index).evaluate((el, { line, duration }) => new Promise(resolve => {
        const from = scrollY;
        const distance = el.getBoundingClientRect().top - innerHeight * line;
        const start = performance.now();
        function frame(time) {
            const progress = Math.min(1, (time - start) / duration);
            window.scrollTo({ top: from + distance * progress, behavior: 'instant' });
            if (progress < 1) requestAnimationFrame(frame);
            else resolve();
        }
        requestAnimationFrame(frame);
    }), { line, duration });
}

async function record(browser, viewport, mobile, raw) {
    const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'no-preference',
        recordVideo: { dir: raw, size: viewport } });
    const page = await context.newPage();
    const video = page.video();
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1200);
        const top = mobile ? .38 : .11;
        await smoothScroll(page, '.project-marker', 0, top, 850);
        await page.waitForTimeout(400);
        await smoothScroll(page, '.project-marker', 2, top, 1600);
        await page.waitForTimeout(400);
        await smoothScroll(page, '.project-marker', 0, top, 1400);
        const link = page.locator('[data-project-open]').first();
        if (mobile) await link.tap();
        else { await link.hover(); await page.waitForTimeout(420); await link.click(); }
        await page.waitForTimeout(1100);
        const dialog = page.getByRole('dialog', { name: 'CAT-Assist' });
        await dialog.locator('.project-dialog-panel').evaluate(el => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
        await page.waitForTimeout(650);
        if (mobile) await dialog.getByRole('button', { name: 'Fechar projeto' }).tap();
        else await page.keyboard.press('Escape');
        await smoothScroll(page, '.timeline-item', 0, .67, 1500);
        await smoothScroll(page, '.timeline-item', 2, .37, 1050);
        await page.waitForTimeout(500);
        await smoothScroll(page, '.timeline-item', 0, .55, 850);
        await page.waitForTimeout(550);
    } finally {
        await context.close();
    }
    await video.saveAs(`evidencias/showcase-${mobile ? 'mobile' : 'desktop'}.webm`);
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || chromium.executablePath(), args: ['--no-sandbox'] });
    try {
        for (const viewport of sizes) {
            const mobile = viewport.width === 390;
            const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'no-preference' });
            await test(await context.newPage(), mobile);
            await context.close();
            console.log(`${viewport.width}px: pilha e timeline reversíveis; diálogo, foco e preferência verificados.`);
        }
        const reduced = await browser.newPage({ reducedMotion: 'reduce' });
        await reduced.goto(url);
        assert.equal(await reduced.locator('html').getAttribute('data-motion'), 'off');
        await reduced.close();
        if (process.argv.includes('--record')) {
            const raw = await mkdtemp(join(tmpdir(), 'portfolio-showcase-'));
            for (const viewport of sizes) await record(browser, viewport, viewport.width === 390, raw);
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });

const assert = require('node:assert/strict');
const { mkdtemp } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4173/';
const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };
const settle = page => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
const scrollTo = target => target.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

async function reach(page, locator) {
    await scrollTo(page.locator(locator).first());
}

async function assertCardEntrance(page, enabled) {
    const card = page.locator('.experience-card').last();
    const history = await card.evaluate(async el => {
        const snapshot = () => {
            const style = getComputedStyle(el);
            return [style.opacity, style.transform, style.translate].join(' ');
        };
        const samples = [snapshot()];
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const until = performance.now() + 750;
        while (performance.now() < until) {
            await new Promise(requestAnimationFrame);
            samples.push(snapshot());
        }
        return samples;
    });
    assert.equal(history.some(value => value !== history[0]), enabled, 'rolagem altera o estilo somente no modo ligado');
    assert.equal(history.at(-1), history[0], 'card retorna ao estilo final');
    assert.equal(await card.evaluate(el => el.classList.contains('is-in')), enabled);
}

async function assertPageContract(page) {
    const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        lang: document.documentElement.lang,
        credentials: document.querySelector('.credentials ul')?.children.length,
        missingAlt: [...document.querySelectorAll('.portrait img, .contact-photo, .project-card img')]
            .filter(img => !img.alt.trim()).length,
        smallTargets: [...document.querySelectorAll('.project-links a, .credentials a, .footer-links a, .motion-toggle')]
            .filter(link => link.getBoundingClientRect().height < 44).length,
    }));
    assert.deepEqual(layout, { overflow: false, lang: 'pt-BR', credentials: 9, missingAlt: 0, smallTargets: 0 });
}

async function verify(browser) {
    const page = await browser.newPage({ viewport: desktop, reducedMotion: 'no-preference' });
    await page.goto(url);
    const control = page.getByRole('button', { name: /^Animações:/ });
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    await assertCardEntrance(page, true);
    await assertPageContract(page);

    const focused = page.locator('.project-links a').last();
    await focused.focus();
    await page.waitForFunction(link => getComputedStyle(link.closest('.project-card')).transform !== 'none', await focused.elementHandle());
    const chip = page.locator('.skill-card li').first();
    await chip.focus();
    await page.waitForFunction(item => getComputedStyle(item.querySelector('img')).transform !== 'none', await chip.elementHandle());

    const metricsPage = await browser.newPage({ viewport: desktop, reducedMotion: 'no-preference' });
    await metricsPage.goto(url);
    const animatedCounter = metricsPage.locator('.motion-count span').last();
    await scrollTo(animatedCounter);
    await metricsPage.waitForFunction(node => Number.parseInt(node.textContent) < 60, await animatedCounter.elementHandle());
    await metricsPage.waitForFunction(node => node.textContent === '60%', await animatedCounter.elementHandle());
    await metricsPage.close();

    await control.focus();
    await page.keyboard.press('Enter');
    assert.equal(await control.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => localStorage.getItem('motion')), 'off');
    await settle(page);
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-motion'), 'off');
    await assertCardEntrance(page, false);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    assert.equal(await page.locator('.motion-count span').last().textContent(), '60%');
    for (const width of [360, 390, 640, 768, 1024]) {
        await page.setViewportSize({ width, height: 900 });
        await assertPageContract(page);
    }
    await page.close();

    const reduced = await browser.newPage({ viewport: mobile, reducedMotion: 'reduce' });
    await reduced.goto(url);
    assert.equal(await reduced.locator('html').getAttribute('data-motion'), 'off');
    await reduced.getByRole('button', { name: /^Animações:/ }).click();
    await reduced.reload();
    assert.equal(await reduced.locator('html').getAttribute('data-motion'), 'on', 'escolha explícita prevalece');
    await reduced.close();

    const saveData = await browser.newPage();
    await saveData.addInitScript(() => Object.defineProperty(navigator, 'connection',
        { value: Object.assign(new EventTarget(), { saveData: true }) }));
    await saveData.goto(url);
    assert.equal(await saveData.locator('html').getAttribute('data-motion'), 'off');
    await saveData.close();

    const noJs = await browser.newPage({ javaScriptEnabled: false });
    await noJs.goto(url);
    assert.equal(await noJs.locator('.project-card').last().evaluate(el => getComputedStyle(el).opacity), '1');
    assert.equal(await noJs.locator('.motion-toggle').isVisible(), false);
    await noJs.close();
    console.log('Modo ligado/desligado, contadores, foco, preferências, persistência e alvos verificados.');
}

async function record(browser) {
    const raw = await mkdtemp(join(tmpdir(), 'portfolio-motion-'));
    async function clip(name, viewport, action) {
        const touch = viewport.width === mobile.width;
        const context = await browser.newContext({ viewport, reducedMotion: 'no-preference',
            isMobile: touch, hasTouch: touch, recordVideo: { dir: raw, size: viewport } });
        const page = await context.newPage();
        const video = page.video();
        try {
            await page.goto(url, { waitUntil: 'domcontentloaded' });
            await action(page);
        } finally {
            await context.close();
        }
        await video.saveAs(join('evidencias', name + '.webm'));
        console.log('Gravado', name);
    }

    async function tour(page) {
        await page.waitForTimeout(1150);
        const pages = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight / (innerHeight * .68)));
        for (let step = 1; step <= pages; step++) {
            await page.evaluate(n => window.scrollTo({ top: n * innerHeight * .68, behavior: 'instant' }), step);
            await page.waitForTimeout(780);
        }
        await page.waitForTimeout(650);
    }

    await clip('hero-desktop', desktop, page => page.waitForTimeout(1700));
    await clip('scroll-desktop', desktop, tour);
    await clip('scroll-mobile', mobile, tour);
    await clip('hover-card', desktop, async page => {
        await reach(page, '.project-card');
        await page.waitForTimeout(550);
        await page.locator('.project-card').first().hover();
        await page.waitForTimeout(850);
        await page.mouse.move(8, 150);
        await page.waitForTimeout(280);
        await reach(page, '.skill-card li');
        await page.waitForTimeout(600);
        await page.locator('.skill-card li').first().hover();
        await page.waitForTimeout(850);
    });
    await clip('motion-off', mobile, async page => {
        await reach(page, '.motion-toggle');
        await page.waitForTimeout(550);
        await page.getByRole('button', { name: /^Animações:/ }).tap();
        assert.equal(await page.locator('html').getAttribute('data-motion'), 'off');
        await page.waitForTimeout(650);
        await settle(page);
        await tour(page);
        assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    });
}

(async () => {
    const browser = await chromium.launch({ executablePath: chromium.executablePath(), args: ['--no-sandbox'] });
    try {
        await verify(browser);
        if (process.argv.includes('--record')) await record(browser);
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });

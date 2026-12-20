const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4173/';
const widths = [1440, 390];
const companies = ['RVInfo', 'Labelt Instrumentação Ltda', 'RC Promoções e Marketing (RNPC)'];
const results = ['60 sites', '24 horas', '50%'];

async function assertDialog(page, button, heading, mobile) {
    if (mobile) await button.tap();
    else {
        await button.focus();
        await page.keyboard.press('Enter');
    }
    const dialog = page.getByRole('dialog', { name: heading, exact: true });
    await dialog.waitFor();
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));

    return {
        dialog,
        async close() {
            if (mobile) await dialog.getByRole('button', { name: /^Fechar/ }).tap();
            else await page.keyboard.press('Escape');
            await dialog.waitFor({ state: 'hidden' });
            await page.waitForFunction(el => el === document.activeElement, await button.elementHandle());
        },
    };
}

async function assertCover(page, width) {
    const card = page.locator('#catAssistCarousel');
    const cover = card.locator('.project-cover');
    const properties = () => cover.evaluate(el => ({
        width: el.offsetWidth, height: el.offsetHeight, fit: getComputedStyle(el.querySelector('img')).objectFit,
        transform: getComputedStyle(el.querySelector('img')).transform,
    }));
    const closed = await properties();
    assert.equal(closed.fit, 'contain');
    await cover.locator('img').evaluate(img => img.decode());
    await card.evaluate(el => {
        const top = document.querySelector('.site-header').getBoundingClientRect().bottom + 32;
        window.scrollBy({ top: el.previousElementSibling.getBoundingClientRect().top - top, behavior: 'instant' });
    });
    if (width === 1440) await cover.hover();
    if (process.argv.includes('--capture')) await card.screenshot({ path: `evidencias/cat-assist-fechada-${width}.png` });
    await card.locator('summary').click();
    assert.deepEqual(await properties(), closed);
    await card.locator('.gallery-grid img').first().evaluate(img => img.decode());
    if (process.argv.includes('--capture')) await card.screenshot({ path: `evidencias/cat-assist-aberta-${width}.png` });
    await card.locator('summary').click();
    assert.deepEqual(await properties(), closed);
}

async function verify(browser, width, mode) {
    const mobile = width === 390;
    const context = await browser.newContext({
        viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile,
        reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', res => { if (res.url().startsWith(url) && res.status() >= 400) errors.push(res.url()); });
    await page.addInitScript(() => localStorage.setItem('motion', 'off'));
    if (mode === 'slow') {
        await page.route(/\/img\/portrait(?:-\d+)?\.webp$/, async route => {
            await new Promise(resolve => setTimeout(resolve, 3600));
            await route.continue();
        });
    }
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('html').getAttribute('data-motion'), mode === 'reduced' ? 'off' : 'on');
    assert.ok(await page.locator('#hero-title').isVisible());

    if (mode === 'slow') {
        const metrics = page.locator('.motion-count span').last();
        await page.locator('.experience-card').nth(2).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForFunction(el => parseInt(el.textContent) < 60, await metrics.elementHandle());
        await page.waitForFunction(() => document.documentElement.dataset.motion === 'off');
        assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventEnd), 0);
        assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    }
    await page.waitForLoadState('load');
    await page.waitForFunction(() => (performance.getEntriesByType('navigation')[0]?.loadEventEnd || 0) > 0);
    if (mode === 'slow') await page.waitForFunction(() => document.documentElement.dataset.motion === 'off');
    const measured = await page.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventEnd);
    if (mode === 'slow') assert.ok(measured > 3000, String(measured));
    if (mode === 'fast') assert.ok(measured <= 3000, String(measured));
    assert.equal(await page.locator('html').getAttribute('data-motion'), mode === 'fast' ? 'on' : 'off');
    assert.equal(await page.getByRole('button', { name: /^Animações/ }).count(), 0);
    if (mode !== 'fast') {
        assert.equal(await page.locator('.motion-count span').last().textContent(), '60%');
        assert.equal(await page.locator('.timeline').evaluate(el => getComputedStyle(el, '::after').scale), 'none');
        // CSS and the dialog's own Web Animation are checked below.
    }

    const cards = page.locator('.experience-card');
    assert.deepEqual(await cards.locator('.organization').allTextContents(), companies);
    assert.equal(await page.locator('.experience-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), mobile ? 1 : 3);
    for (let i = 0; i < companies.length; i++) {
        const button = cards.nth(i).getByRole('button', { name: /^Ver experiência:/ });
        assert.equal(await cards.nth(i).evaluate(el => el.querySelector('.experience-points').children.length), 4);
        const { dialog, close } = await assertDialog(page, button, companies[i], mobile);
        for (const label of ['Meu papel', 'O que entreguei', 'Resultados', 'Tecnologias']) {
            assert.ok(await dialog.getByRole('heading', { name: label, exact: true }).isVisible());
        }
        assert.ok((await dialog.innerText()).includes(results[i]));
        if (mobile) {
            const panel = dialog.locator('.detail-panel');
            assert.ok(await panel.evaluate(el => el.scrollHeight > el.clientHeight));
            await panel.evaluate(el => el.scrollTop = el.scrollHeight);
            const visibleClose = await dialog.locator('.detail-close').evaluate(el => el.getBoundingClientRect().top >= 0);
            assert.ok(visibleClose);
        }
        if (mode !== 'fast') assert.equal(await dialog.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
        await close();
    }

    if (mode === 'fast') {
        await page.evaluate(() => {
            const buttons = document.querySelectorAll('.experience-action');
            buttons[0].click();
            document.querySelector('#experience-dialog').close();
            buttons[1].click();
        });
        const reopened = page.getByRole('dialog', { name: companies[1], exact: true });
        assert.ok(await reopened.getByRole('heading', { name: 'Resultados' }).isVisible());
        await reopened.getByRole('button', { name: 'Fechar experiência' }).click();
        await assertCover(page, width);
    }
    for (const [index, heading, href] of [
        [0, 'CAT-Assist', 'https://github.com/vinioff/CAT-Assist-Web.git'],
        [2, 'GBL Elétrica', 'https://gbl-app.com.br/'],
        [3, 'Febox Vidros', 'https://feboxsvidro.com.br/'],
    ]) {
        const link = page.locator('.project-card').nth(index).locator('[data-project-open]');
        const { dialog, close } = await assertDialog(page, link, heading, mobile);
        assert.equal(await dialog.locator('.project-dialog-media img').evaluate(el => getComputedStyle(el).objectFit), 'contain');
        assert.equal(await dialog.locator('.project-links a').first().getAttribute('href'), href);
        if (heading === 'Febox Vidros') {
            assert.ok(await dialog.getByRole('heading', { name: 'Resultados' }).isVisible());
            const text = await dialog.locator('.project-dialog-results').innerText();
            for (const metric of ['100 em SEO, Desempenho e Acessibilidade', '700 acessos em um único dia',
                'Dois leads em uma semana', 'Contrato médio de R$ 15 mil']) {
                assert.ok(text.replace(/\s+/g, ' ').includes(metric), metric);
            }
        }
        if (mode !== 'fast') assert.equal(await dialog.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
        await close();
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    assert.deepEqual(errors, []);
    console.log(`${width}px ${mode} (${Math.round(measured)} ms): três experiências, três projetos, foco e enquadramento OK`);
    await context.close();
}

(async () => {
    const browser = await chromium.launch({ executablePath: chromium.executablePath(), args: ['--no-sandbox'] });
    try {
        for (const width of widths) for (const mode of ['fast', 'slow', 'reduced']) await verify(browser, width, mode);
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });

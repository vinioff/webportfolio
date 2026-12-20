const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
    const browser = await chromium.launch({ executablePath: chromium.executablePath(), args: ['--no-sandbox'] });
    try {
        for (const reducedMotion of ['no-preference', 'reduce']) {
            const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion });
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
            await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
            const enabled = reducedMotion === 'no-preference';
            assert.equal(await page.locator('html').getAttribute('data-motion'), enabled ? 'on' : 'off');
            const experienceGrid = await page.locator('.experience-card').evaluateAll(cards =>
                cards.map(card => {
                    const bounds = card.getBoundingClientRect();
                    const landmarks = ['.organization', 'h3', '.period', '.experience-points', '.tags', '.experience-action'];
                    return [bounds.width, bounds.height, ...landmarks.map(selector =>
                        card.querySelector(selector).getBoundingClientRect().top - bounds.top)].map(Math.round);
                }));
            assert.ok(experienceGrid.every(card => JSON.stringify(card) === JSON.stringify(experienceGrid[0])),
                JSON.stringify(experienceGrid));
            const card = page.locator('.project-card').nth(1);
            await card.evaluate(el => {
                const marker = el.previousElementSibling;
                const header = document.querySelector('.site-header').getBoundingClientRect();
                window.scrollBy({ top: marker.getBoundingClientRect().top - header.bottom - 20, behavior: 'instant' });
            });
            if (enabled) {
                await page.waitForFunction(el => el.hasAttribute('data-highlighted'), await card.elementHandle());
                assert.ok(Number(await card.evaluate(el => el.style.getPropertyValue('--arrival'))) > 0);
            } else {
                assert.equal(await card.evaluate(el => getComputedStyle(el).position), 'relative');
                assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
            }

            await card.locator('[data-project-open]').click();
            const project = page.getByRole('dialog', { name: /Faculdade SENAI/ });
            assert.ok(await project.getByRole('link', { name: 'Abrir site' }).isVisible());
            await page.keyboard.press('Escape');
            await project.waitFor({ state: 'hidden' });

            await page.getByRole('button', { name: /Ver experiência:.*RVInfo/ }).click();
            const experience = page.getByRole('dialog', { name: 'RVInfo', exact: true });
            assert.ok(await experience.getByRole('heading', { name: 'Resultados' }).isVisible());
            await experience.getByRole('button', { name: 'Fechar experiência' }).click();
            assert.deepEqual(errors, []);
            console.log(`file:// ${reducedMotion}: estado, rolagem, diálogos e console OK`);
            await page.close();
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });

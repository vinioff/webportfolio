import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { logos } from '../src/data/logos.ts';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const { projects } = JSON.parse(read('./projects.json'));
const gallery = read('./cat-gallery.html').trim();
const certifications = JSON.parse(read('./certifications.json'));
const experiences = JSON.parse(read('./experiences.json'));
function escape(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function card(project) {
    const { featured, category, year, title, tags, description, links, role, video, results } = project;
    return `                <span class="project-marker" aria-hidden="true"></span>
                <article class="card project-card${featured ? ' project-feature' : ''}"${project.gallery ? ' id="catAssistCarousel"' : ''}${role ? ` data-role="${escape(role)}"` : ''}${video ? ` data-video="img/${escape(video)}"` : ''}>
                    <div class="project-cover${project.illustration ? ' illustration' : ''}">
                        <img src="img/${escape(project.cover)}" width="${project.width}" height="${project.height}" alt="${escape(project.alt)}" loading="lazy">
                    </div>
                    <div class="project-content">
                        <p class="project-type">${escape(category)}${year ? ` <span>${escape(year)}</span>` : ''}</p>
                        <h3>${escape(title)}</h3>
                        <p>${escape(description)}</p>
                        <ul class="tags" aria-label="Tecnologias e práticas">${tags.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>
                        <div class="project-links">
                            ${links.map((link, index) => `<a${index === 0 ? ' data-project-open' : ''} href="${escape(link.href)}" target="_blank" aria-describedby="new-tab" title="Abre em nova aba" rel="noopener noreferrer" aria-label="${escape(link.name)}">${escape(link.label)} <span aria-hidden="true">↗</span></a>`).join('\n                            ')}
                        </div>
                        ${project.gallery ? gallery : ''}${results ? `\n                        <template class="project-results">
                            <section class="project-dialog-results">
                                <h3>Resultados</h3>
                                <ul class="experience-points">${results.map(({ value, detail }) => `<li><strong>${escape(value)}</strong>${detail ? ` ${escape(detail)}` : '.'}</li>`).join('')}</ul>
                            </section>
                        </template>` : ''}
                    </div>
                </article>`;
}
function experiencePoints(items, counters = false) {
    return items.map(item => {
        const formatted = escape(item).replace(/\*\*(.+?)\*\*/g, (_, value) => {
            const percent = counters && /^(\d+)%$/.exec(value);
            return percent
                ? `<strong><span class="sr-only">${value}</span><span class="motion-count" data-enter="count" data-count="${percent[1]}" aria-hidden="true"><span>${value}</span></span></strong>`
                : `<strong>${value}</strong>`;
        });
        return `<li>${formatted}</li>`;
    }).join('');
}

function experience(item, index) {
    const { company, position, period, current, logo, summary, role, deliveries, results, badges, technologies } = item;
    const tags = list => `<ul class="tags" aria-label="Tecnologias">${list.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>`;
    return `                <article class="card experience-card" data-enter="rise" style="--i:${index}">
                    <header class="experience-header${logo ? '' : ' experience-header-text'}">
                        ${logo ? `<img src="img/${escape(logo)}" width="48" height="48" alt="" loading="lazy">\n                        ` : ''}<div><p class="organization">${escape(company)}</p><h3>${escape(position)}</h3></div>
                    </header>
                    <p class="period${current ? ' period-current' : ''}">${escape(period)}</p>
                    <ul class="experience-points">${experiencePoints(summary, item.counters)}</ul>
                    ${tags(badges)}
                    <button class="experience-action" type="button" aria-label="Ver experiência: ${escape(position)} — ${escape(company)}" aria-haspopup="dialog" hidden>Ver experiência <span aria-hidden="true">↗</span></button>
                    <template>
                        <div class="detail-content">
                            <p class="experience-meta">${escape(position)} · ${escape(period)}</p>
                            <section><h3>Meu papel</h3><p>${escape(role)}</p></section>
                            <section><h3>O que entreguei</h3><ul class="experience-points">${experiencePoints(deliveries)}</ul></section>
                            <section><h3>Resultados</h3><ul class="experience-points">${experiencePoints(results)}</ul></section>
                            <section><h3>Tecnologias</h3>${tags(technologies)}</section>
                        </div>
                    </template>
                </article>`;
}
function certification({ issuer, title, details, href }, index) {
    const logo = Object.hasOwn(logos, issuer) && existsSync(new URL(`../${logos[issuer].src}`, import.meta.url))
        ? `<img class="credential-logo" data-logo="${escape(issuer)}" alt="">`
        : '';
    return `                        <li data-enter="certificate" style="--i:${index}">
                            <a href="${escape(href)}" target="_blank" aria-describedby="new-tab" title="Abre em nova aba" rel="noopener noreferrer">
                                ${logo}
                                <span class="credential-label"><strong>${escape(title)}</strong><small>${escape(issuer)} · ${escape(details)}</small></span>
                                <span aria-hidden="true">↗</span>
                            </a>
                        </li>`;
}
function renderLogo(tag, label) {
    const key = label.replaceAll('&amp;', '&').replaceAll('&quot;', '"');
    let logo = logos[key];
    if (!logo) throw new Error(`Logo sem configuração: ${key}`);
    if (logo.preferred && existsSync(new URL(`../${logo.preferred.src}`, import.meta.url))) {
        const png = readFileSync(new URL(`../${logo.preferred.src}`, import.meta.url));
        if (png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.toString('ascii', 12, 16) !== 'IHDR') {
            throw new Error(`PNG inválido: ${logo.preferred.src}`);
        }
        logo = { src: logo.preferred.src, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
    }
    const { src, width, height } = logo;
    if (!existsSync(new URL(`../${src}`, import.meta.url))) throw new Error(`Logo ausente: ${src}`);
    const attributes = tag.slice(0, -1).replace(/ (?:src|width|height|loading)="[^"]*"/g, '');
    return `${attributes} src="${escape(src)}" width="${width}" height="${height}" loading="lazy">`;
}

const html = read('../index.html').replace(/<!-- projects:start -->[^]*?<!-- projects:end -->/,
    () => ['<!-- projects:start -->', ...projects.map(card), '<!-- projects:end -->'].join('\n'))
    .replace(/<!-- experience:start -->[^]*?<!-- experience:end -->/,
        () => ['<!-- experience:start -->', ...experiences.map(experience), '<!-- experience:end -->'].join('\n'))
    .replace(/<!-- certifications:start -->[^]*?<!-- certifications:end -->/,
        () => ['<!-- certifications:start -->', ...certifications.map(certification), '<!-- certifications:end -->'].join('\n'))
    .replace(/<img\b[^>]* data-logo="([^"]+)"[^>]*>/g, renderLogo);
writeFileSync(new URL('../index.html', import.meta.url), html);

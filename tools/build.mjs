// Render project data at build time so every card also works without JavaScript.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { logos } from '../src/data/logos.ts';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const { projects } = JSON.parse(read('./projects.json'));
const gallery = read('./cat-gallery.html').trim();
const certifications = JSON.parse(read('./certifications.json'));
function escape(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function card(project) {
    const { featured, category, year, title, tags, description, links, role, video } = project;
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
                        ${project.gallery ? gallery : ''}
                    </div>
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
    .replace(/<!-- certifications:start -->[^]*?<!-- certifications:end -->/,
        () => ['<!-- certifications:start -->', ...certifications.map(certification), '<!-- certifications:end -->'].join('\n'))
    .replace(/<img\b[^>]* data-logo="([^"]+)"[^>]*>/g, renderLogo);
writeFileSync(new URL('../index.html', import.meta.url), html);

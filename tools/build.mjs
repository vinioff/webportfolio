// Render project data at build time so every card also works without JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const { projects } = JSON.parse(read('./projects.json'));
const gallery = read('./cat-gallery.html').trim();
function escape(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function card(project) {
    const { featured, category, year, title, tags, description, links } = project;
    return `                <article class="card project-card${featured ? ' project-feature' : ''}"${project.gallery ? ' id="catAssistCarousel"' : ''} data-reveal>
                    <div class="project-cover${project.illustration ? ' illustration' : ''}">
                        <img src="img/${escape(project.cover)}" width="${project.width}" height="${project.height}" alt="${escape(project.alt)}" loading="lazy">
                    </div>
                    <div class="project-content">
                        <p class="project-type">${escape(category)} <span>${escape(year)}</span></p>
                        <h3>${escape(title)}</h3>
                        <p>${escape(description)}</p>
                        <ul class="tags" aria-label="Tecnologias e práticas">${tags.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>
                        <div class="project-links">
                            ${links.map(link => `<a href="${escape(link.href)}" target="_blank" aria-describedby="new-tab" title="Abre em nova aba" rel="noopener noreferrer" aria-label="${escape(link.name)}">${escape(link.label)} <span aria-hidden="true">↗</span></a>`).join('\n                            ')}
                        </div>
                        ${project.gallery ? gallery : ''}
                    </div>
                </article>`;
}
const html = read('../index.html').replace(/<!-- projects:start -->[^]*?<!-- projects:end -->/,
    () => ['<!-- projects:start -->', ...projects.map(card), '<!-- projects:end -->'].join('\n'));
writeFileSync(new URL('../index.html', import.meta.url), html);

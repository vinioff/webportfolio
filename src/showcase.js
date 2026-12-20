(() => {
    const root = document.documentElement;
    const header = document.querySelector('.site-header');
    const deck = document.querySelector('.project-grid');
    const cards = [...deck.querySelectorAll('.project-card')];
    const markers = [...deck.querySelectorAll('.project-marker')];
    const timeline = document.querySelector('.timeline');
    const milestones = [...timeline.querySelectorAll('.timeline-item')];
    const dialog = document.querySelector('#project-dialog');
    const panel = dialog.querySelector('.project-dialog-panel');
    const content = dialog.querySelector('.project-dialog-content');
    const closeButton = dialog.querySelector('.project-dialog-close');
    const desktop = matchMedia('(min-width: 900px) and (min-height: 600px)');
    const pointer = matchMedia('(hover: hover) and (pointer: fine)');
    const motionEnabled = () => root.dataset.motion === 'on';
    const clamp = value => Math.min(1, Math.max(0, value));
    const visible = new Set();
    let frame;
    let trigger;
    let modalAnimation;
    let glowFrame;
    let glow;

    function paintScroll() {
        frame = undefined;
        if (!motionEnabled() || dialog.open) return;
        const readingLine = innerHeight * .53;
        if (visible.has(deck)) {
            const top = desktop.matches ? header.getBoundingClientRect().bottom + 20 : readingLine;
            const positions = markers.map(marker => marker.getBoundingClientRect().top);
            const active = Math.max(0, positions.findLastIndex(position => position <= top + 16));
            cards.forEach((card, index) => {
                const takeover = index + 1 < cards.length
                    ? clamp((top + 140 - positions[index + 1]) / 140)
                    : 0;
                card.style.setProperty('--recede', takeover.toFixed(3));
                card.toggleAttribute('data-highlighted', index === active);
            });
        }
        if (visible.has(timeline)) {
            const start = timeline.getBoundingClientRect().top + parseFloat(getComputedStyle(timeline, '::after').top);
            const distances = milestones.map(item => item.offsetTop);
            const length = distances.at(-1);
            const position = readingLine - start;
            timeline.style.setProperty('--timeline-length', `${length}px`);
            timeline.style.setProperty('--timeline-progress', clamp(position / Math.max(1, length)).toFixed(3));
            milestones.forEach((item, index) => item.toggleAttribute('data-reached', position >= distances[index]));
        }
    }

    function scheduleScroll() {
        if (motionEnabled() && visible.size && frame === undefined) frame = requestAnimationFrame(paintScroll);
    }

    if ('IntersectionObserver' in window) {
        const visibility = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) {
                if (isIntersecting) visible.add(target);
                else visible.delete(target);
            }
            scheduleScroll();
        });
        visibility.observe(deck);
        visibility.observe(timeline);
        window.addEventListener('scroll', scheduleScroll, { passive: true });
        window.addEventListener('resize', scheduleScroll);
        if ('ResizeObserver' in window) new ResizeObserver(scheduleScroll).observe(timeline);
        root.classList.add('scroll-effects');
    }

    deck.addEventListener('pointermove', event => {
        const card = event.target.closest('.project-card');
        if (!card || !motionEnabled() || !pointer.matches) return;
        glow = { card, x: event.clientX, y: event.clientY };
        if (glowFrame !== undefined) return;
        glowFrame = requestAnimationFrame(() => {
            glowFrame = undefined;
            const bounds = glow.card.getBoundingClientRect();
            glow.card.style.setProperty('--glow-x', `${glow.x - bounds.left}px`);
            glow.card.style.setProperty('--glow-y', `${glow.y - bounds.top}px`);
        });
    }, { passive: true });

    function openProject(link) {
        const card = link.closest('.project-card');
        const cover = card.querySelector('.project-cover');
        const origin = cover.getBoundingClientRect();
        const image = cover.querySelector('img').cloneNode();
        image.removeAttribute('loading');
        const media = document.createElement('div');
        media.className = 'project-dialog-media';
        if (cover.classList.contains('illustration')) media.classList.add('illustration');
        media.append(image);

        const details = document.createElement('div');
        details.className = 'project-dialog-details';
        const role = document.createElement('p');
        role.className = 'project-dialog-role';
        const roleLabel = document.createElement('strong');
        roleLabel.textContent = 'Meu papel';
        role.append(roleLabel, document.createTextNode(card.dataset.role || 'Participação ainda não detalhada no portfólio.'));
        const stack = card.querySelector('.tags').cloneNode(true);
        const stackLabel = document.createElement('h3');
        stackLabel.textContent = 'Stack';
        const links = card.querySelector('.project-links').cloneNode(true);
        const primary = links.querySelector('[data-project-open]');
        const label = primary.hostname === 'github.com' ? 'Abrir repositório ↗' : 'Abrir site ↗';
        primary.textContent = label;
        primary.removeAttribute('aria-label');
        primary.removeAttribute('aria-haspopup');
        primary.setAttribute('aria-describedby', 'new-tab');
        primary.title = 'Abre em nova aba';
        primary.removeAttribute('data-project-open');
        details.append(card.querySelector('.project-content > p:not(.project-type)').cloneNode(true),
            role, stackLabel, stack, links);

        const gallery = card.querySelector('.project-gallery');
        if (gallery) {
            const copy = gallery.cloneNode(true);
            copy.open = false;
            details.append(copy);
        }
        if (card.dataset.video) {
            const videoLabel = document.createElement('h3');
            videoLabel.textContent = 'Demonstração da Luna';
            const video = document.createElement('video');
            video.src = card.dataset.video;
            video.controls = true;
            video.preload = 'none';
            video.playsInline = true;
            video.width = 1920;
            video.height = 960;
            video.poster = image.getAttribute('src');
            video.setAttribute('aria-label', 'Demonstração da assistente Luna no CAT-Assist');
            const openVideo = document.createElement('a');
            openVideo.href = card.dataset.video;
            openVideo.className = 'gallery-animation';
            openVideo.target = '_blank';
            openVideo.rel = 'noopener noreferrer';
            openVideo.setAttribute('aria-describedby', 'new-tab');
            openVideo.textContent = 'Abrir vídeo da Luna ↗';
            details.append(videoLabel, video, openVideo);
        }

        dialog.querySelector('h2').textContent = card.querySelector('h3').textContent;
        content.replaceChildren(media, details);
        trigger = link;
        dialog.showModal();
        panel.scrollTop = 0;

        if (motionEnabled() && origin.width > 0) {
            const destination = media.getBoundingClientRect();
            modalAnimation = panel.animate([
                { transform: `translate(${origin.left - destination.left}px, ${Math.max(0, origin.top) - destination.top}px)
                    scale(${origin.width / destination.width}, ${origin.height / destination.height})` },
                { transform: 'none' },
            ], { duration: 360, easing: 'cubic-bezier(.2,.7,.2,1)' });
        }
    }

    if (typeof dialog.showModal === 'function') {
        for (const link of deck.querySelectorAll('[data-project-open]')) {
            link.setAttribute('aria-haspopup', 'dialog');
            link.setAttribute('aria-label', `Ver projeto: ${link.closest('.project-card').querySelector('h3').textContent}`);
            link.removeAttribute('aria-describedby');
            link.removeAttribute('title');
        }
        deck.addEventListener('click', event => {
            const link = event.target.closest('[data-project-open]');
            if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openProject(link);
        });
        closeButton.addEventListener('click', () => dialog.close());
        dialog.addEventListener('keydown', event => {
            if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
            const stops = [...dialog.querySelectorAll('button, a[href], summary, video[controls]')]
                .filter(el => el.getClientRects().length && (!el.closest('details:not([open])') || el.matches('summary')));
            const first = stops[0], last = stops.at(-1);
            const boundary = event.shiftKey ? first : last;
            if (document.activeElement !== boundary) return;
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        });
        dialog.addEventListener('close', () => {
            modalAnimation?.cancel();
            content.replaceChildren();
            trigger?.focus({ preventScroll: true });
            scheduleScroll();
        });
    }

    new MutationObserver(() => {
        if (!motionEnabled()) modalAnimation?.cancel();
        scheduleScroll();
    }).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
})();

const menuButton = document.querySelector('.menu-button');
const drawer = document.querySelector('#mobile-menu');
const drawerPanel = drawer.querySelector('.drawer-panel');
const navigation = document.querySelector('#site-nav');
const desktop = window.matchMedia('(min-width: 768px)');

if (typeof drawer.showModal === 'function') {
    const header = menuButton.parentElement;
    let linkDestination;

    function updateNavigation() {
        if (desktop.matches) {
            if (drawer.open) drawer.close();
            header.insertBefore(navigation, menuButton);
        } else {
            drawerPanel.append(navigation);
        }
        menuButton.hidden = desktop.matches;
    }

    menuButton.addEventListener('click', () => {
        drawer.showModal();
        menuButton.setAttribute('aria-expanded', 'true');
    });

    drawer.querySelector('.drawer-close').addEventListener('click', () => drawer.close());

    drawer.addEventListener('click', event => {
        if (event.target === drawer) drawer.close();

        const link = event.target.closest('a[href^="#"]');
        if (link) {
            linkDestination = document.getElementById(link.hash.slice(1));
            drawer.close();
            linkDestination?.focus({ preventScroll: true });
        }
    });

    drawer.addEventListener('close', () => {
        if (drawer.open) return;
        menuButton.setAttribute('aria-expanded', 'false');
        if (!desktop.matches && !linkDestination) menuButton.focus({ preventScroll: true });
        linkDestination = undefined;
    });

    desktop.addEventListener('change', updateNavigation);
    updateNavigation();
    document.body.classList.add('menu-ready');
}

const backToTop = document.querySelector('.back-to-top');

function updateBackToTop() {
    backToTop.hidden = window.scrollY <= 300;
}

window.addEventListener('scroll', updateBackToTop, { passive: true });
updateBackToTop();

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!motion.matches && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('revealing');
            observer.unobserve(entry.target);
            entry.target.addEventListener('animationend', () => {
                entry.target.classList.remove('revealing');
            }, { once: true });
        }
    }, { threshold: .06 });

    document.querySelectorAll('[data-reveal]').forEach(target => revealObserver.observe(target));

    const timeline = document.querySelector('.timeline');
    const items = [...timeline.querySelectorAll('.timeline-item')];
    timeline.style.setProperty('--timeline-progress', '0%');

    const timelineObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.dataset.visited = '';
            observer.unobserve(entry.target);
        }

        const lastVisited = items.filter(item => 'visited' in item.dataset).pop();
        if (!lastVisited) return;

        const progress = lastVisited === items[items.length - 1]
            ? 100
            : (lastVisited.offsetTop + 12) / timeline.offsetHeight * 100;
        timeline.style.setProperty('--timeline-progress', `${progress}%`);
    }, { threshold: .3 });

    items.forEach(item => timelineObserver.observe(item));
}

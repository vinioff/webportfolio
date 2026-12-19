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

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reducedData = window.matchMedia('(prefers-reduced-data: reduce)');
const connection = navigator.connection;
let observer;

function updateMotionPreference() {
    const disabled = reducedMotion.matches || reducedData.matches || connection?.saveData === true;
    root.classList.toggle('motion-disabled', disabled);
    if (disabled) {
        root.classList.remove('motion-ready');
        observer?.disconnect();
        observer = undefined;
        return;
    }
    if (observer || !('IntersectionObserver' in window)) return;

    root.classList.add('motion-ready');
    observer = new IntersectionObserver((entries, revealObserver) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target;
            revealObserver.unobserve(target);
            target.dataset.revealed = '';
            target.classList.add('revealing');
            window.setTimeout(() => target.classList.remove('revealing'), 550);
        }
    }, { threshold: .08 });

    document.querySelectorAll('.section-heading, .project-card, .skill-card, .timeline')
        .forEach(target => {
            if (!('revealed' in target.dataset)) observer.observe(target);
        });
}

reducedMotion.addEventListener('change', updateMotionPreference);
reducedData.addEventListener('change', updateMotionPreference);
connection?.addEventListener('change', updateMotionPreference);
updateMotionPreference();

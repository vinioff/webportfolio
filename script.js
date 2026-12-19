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

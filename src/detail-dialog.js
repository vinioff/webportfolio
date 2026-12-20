export function createDetailDialog(dialog, onClose = () => {}) {
    if (typeof dialog.showModal !== 'function') return null;

    const panel = dialog.querySelector('.detail-panel');
    const content = dialog.querySelector('.detail-body');
    const title = dialog.querySelector('h2');
    let opener;
    let animation;

    dialog.querySelector('.detail-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
        const stops = [...dialog.querySelectorAll('button, a[href], summary, video[controls]')]
            .filter(el => el.getClientRects().length && (!el.closest('details:not([open])') || el.matches('summary')));
        const first = stops[0];
        const last = stops.at(-1);
        if (document.activeElement !== (event.shiftKey ? first : last)) return;
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    });

    dialog.addEventListener('close', () => {
        if (dialog.open) return;
        animation?.cancel();
        content.replaceChildren();
        opener?.focus({ preventScroll: true });
        onClose();
    });

    const root = document.documentElement;
    new MutationObserver(() => {
        if (root.dataset.motion !== 'on') animation?.cancel();
    }).observe(root, { attributes: true, attributeFilter: ['data-motion'] });

    return ({ heading, trigger, body, source, destination }) => {
        animation?.cancel();
        title.textContent = heading;
        content.replaceChildren(...body);
        opener = trigger;
        dialog.showModal();
        panel.scrollTop = 0;

        if (root.dataset.motion !== 'on') return;

        const end = destination?.getBoundingClientRect();
        const transform = source?.width > 0 && end?.width > 0 && end.height > 0
            ? `translate(${source.left - end.left}px, ${Math.max(0, source.top) - end.top}px)
                scale(${source.width / end.width}, ${source.height / end.height})`
            : 'translateY(18px)';
        animation = panel.animate([{ transform }, { transform: 'none' }], {
            duration: 360, easing: 'cubic-bezier(.2,.7,.2,1)',
        });
    };
}

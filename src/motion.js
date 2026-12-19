(() => {
    const root = document.documentElement;
    const button = document.querySelector('.motion-toggle');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const reducedData = matchMedia('(prefers-reduced-data: reduce)');
    const connection = navigator.connection;
    const entered = new WeakSet();
    const counters = new Map();
    let choice;
    let observer;
    try { choice = localStorage.getItem('motion'); } catch {}

    function count(target) {
        const output = target.firstElementChild;
        const final = Number(target.dataset.count);
        const start = performance.now();
        let frame;

        function tick(now) {
            const progress = Math.min(1, (now - start) / 900);
            output.textContent = `${Math.round(final * (1 - (1 - progress) ** 2))}%`;
            if (progress < 1) frame = requestAnimationFrame(tick);
            else counters.delete(target);
        }

        counters.set(target, () => {
            cancelAnimationFrame(frame);
            output.textContent = `${final}%`;
        });
        output.textContent = '0%';
        frame = requestAnimationFrame(tick);
    }

    function updateMotion() {
        const usesMotion = choice === 'on' || (choice !== 'off'
            && !reducedMotion.matches && !reducedData.matches && !connection?.saveData);
        root.dataset.motion = usesMotion ? 'on' : 'off';
        button.setAttribute('aria-pressed', String(usesMotion));
        button.textContent = usesMotion ? 'Animações: ligadas' : 'Animações: desligadas';

        if (!usesMotion) {
            observer?.disconnect();
            observer = undefined;
            root.classList.remove('motion-intro');
            counters.forEach(stop => stop());
            counters.clear();
            document.querySelectorAll('.is-in').forEach(target => target.classList.remove('is-in'));
            return;
        }

        if (observer || !('IntersectionObserver' in window)) return;
        observer = new IntersectionObserver((entries, currentObserver) => {
            if (observer !== currentObserver) return;
            for (const { target, intersectionRatio } of entries) {
                if (intersectionRatio < .15) continue;
                entered.add(target);
                target.classList.add('is-in');
                currentObserver.unobserve(target);
                if (target.dataset.enter === 'count') count(target);
            }
        }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });

        document.querySelectorAll('[data-enter]').forEach(target => {
            if (!entered.has(target)) observer.observe(target);
        });
    }

    button.addEventListener('click', () => {
        choice = root.dataset.motion === 'on' ? 'off' : 'on';
        try { localStorage.setItem('motion', choice); } catch {}
        updateMotion();
    });

    [reducedMotion, reducedData, connection].forEach(source =>
        source?.addEventListener('change', updateMotion));
    updateMotion();
    button.hidden = false;
})();

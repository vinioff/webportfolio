(() => {
    const root = document.documentElement;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const entered = new WeakSet();
    const counters = new Map();
    let slowLoad = false;
    let observer;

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
        const usesMotion = !slowLoad && !reducedMotion.matches;
        root.dataset.motion = usesMotion ? 'on' : 'off';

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

    const budget = 3000;
    const loadEnd = () => performance.getEntriesByType('navigation')[0]?.loadEventEnd;

    function markSlow() {
        if (slowLoad) return;
        slowLoad = true;
        updateMotion();
    }

    const deadline = window.setTimeout(() => {
        const elapsed = loadEnd();
        if (!elapsed || elapsed > budget) markSlow();
    }, Math.max(0, budget - performance.now()));

    function finishLoad() {
        window.clearTimeout(deadline);
        // loadEventEnd is available after the load event handlers return.
        setTimeout(() => {
            if ((loadEnd() || performance.now()) > budget) markSlow();
        }, 0);
    }

    if (document.readyState === 'complete') finishLoad();
    else window.addEventListener('load', finishLoad, { once: true });

    reducedMotion.addEventListener('change', updateMotion);
    updateMotion();
})();

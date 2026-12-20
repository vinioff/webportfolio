(() => {
    const openDetails = createDetailDialog(document.querySelector('#experience-dialog'));

    if (openDetails) {
        for (const button of document.querySelectorAll('.experience-action')) {
            button.hidden = false;
            button.addEventListener('click', () => {
                const card = button.closest('.experience-card');
                openDetails({
                    heading: card.querySelector('.organization').textContent,
                    trigger: button,
                    body: [card.querySelector('template').content.cloneNode(true)],
                });
            });
        }
    }
})();

const infoLines = Array.from(document.querySelectorAll('.info-line'));
const searchInput = document.getElementById('searchInput');

searchInput.addEventListener('input', () => {
    const search = searchInput.value.toLowerCase();

    infoLines.forEach(el => {
        const id = el.querySelector('.column.id').textContent.toLowerCase();
        const coinbase = el.querySelector('.column.coinbase').textContent.toLowerCase();
        const email = el.querySelector('.column.email').textContent.toLowerCase();
        const date = el.querySelector('.column.date').textContent.toLowerCase();
        const amount = el.querySelector('.column.amount').textContent.toLowerCase();
        const traffic = el.querySelector('.column.traffic').textContent.toLowerCase();

        if (!id.includes(search) && !coinbase.includes(search) && !email.includes(search) && 
        !date.includes(search) && !amount.includes(search) && !traffic.includes(search)) {
            el.classList.add('hidden');
        } else {
            if (!el.classList.contains('hidden')) return;
            el.classList.remove('hidden');
        }
    })
})

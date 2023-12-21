const addCouponButtons = Array.from(document.querySelectorAll('.button-add-coupon'));
const infoLines = Array.from(document.querySelectorAll('.info-line'));
const searchInput = document.getElementById('searchInput');
const infoLinesContainer = document.querySelector('.info-lines');
const changeCouponInput = document.getElementById('changeCouponInput');
const changeDiscountInput = document.getElementById('changeDiscountInput');
const changeLimitInput = document.getElementById('changeLimitInput');
const popupAdd = document.querySelector('.popup-add');
const popupChange = document.querySelector('.popup-change');

searchInput.addEventListener('input', () => {
    const search = searchInput.value.toLowerCase();

    infoLines.forEach(el => {
        const id = el.querySelector('.column.id').textContent.toLowerCase();
        const coupon = el.querySelector('.column.coupon').textContent.toLowerCase();
        const percentFlat = el.querySelector('.column.percent-flat').textContent.toLowerCase();
        const limit = el.querySelector('.column.limit').textContent.toLowerCase();

        if (!id.includes(search) && !coupon.includes(search) && !percentFlat.includes(search) && 
         !limit.includes(search)) {
            el.classList.add('hidden');
        } else {
            if (!el.classList.contains('hidden')) return;
            el.classList.remove('hidden');
        }
    })
});

const togglePopup = (popup) => {
    popup.classList.toggle('closed');
    popup.classList.toggle('opened');
};

addCouponButtons.forEach(button => {
    button.addEventListener('click', () => {
        togglePopup(popupAdd);
    });
});

infoLinesContainer.addEventListener('click', (event) => {
    const target = event.target;
    if (target.classList.contains('button-edit')) {
        togglePopup(popupChange);

        const infoLine = target.closest('.info-line');
        changeCouponInput.value = infoLine.querySelector('.column.coupon').textContent;
        changeDiscountInput.value = +infoLine.querySelector('.column.percent-flat').textContent.slice(0, -1);
        changeLimitInput.value = infoLine.querySelector('.column.limit').textContent;
    }
});

popupAdd.addEventListener('click', (event) => {
    const target = event.target.classList;
    if (!target.contains('button-back') && !target.contains('popup-add')) return;
    event.preventDefault();
    togglePopup(popupAdd);
});

popupChange.addEventListener('click', (event) => {
    const target = event.target.classList;
    if (!target.contains('button-back') && !target.contains('popup-change')) return;
    event.preventDefault();
    togglePopup(popupChange);
});

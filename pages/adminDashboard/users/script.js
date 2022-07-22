const infoLines = Array.from(document.querySelectorAll('.info-line'));
const searchInput = document.getElementById('searchInput');
const infoLinesContainer = document.querySelector('.info-lines');
const usernameInput = document.getElementById('usernameInput');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const popupChange = document.querySelector('.popup-change');
const popupAddRemove = document.querySelector('.popup-add-remove');

searchInput.addEventListener('input', () => {
    const search = searchInput.value.toLowerCase();

    infoLines.forEach(el => {
        const id = el.querySelector('.column.id').textContent.toLowerCase();
        const email = el.querySelector('.column.email').textContent.toLowerCase();
        const usernamePassword = el.querySelector('.column.username-password').textContent.toLowerCase();
        const lastLogin = el.querySelector('.column.last-login').textContent.toLowerCase();
        const traffic = el.querySelector('.column.traffic').textContent.toLowerCase();

        if (!id.includes(search) && !email.includes(search) && !usernamePassword.includes(search) && 
        !lastLogin.includes(search) && !traffic.includes(search)) {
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

infoLinesContainer.addEventListener('click', (event) => {
    const target = event.target;
    if (target.classList.contains('button-edit')) {
        togglePopup(popupChange);

        const infoLine = target.closest('.info-line');
        const passwordUsernameColumnText = infoLine.querySelector('.column.username-password').textContent;
        const indexOfColon = passwordUsernameColumnText.indexOf(':');
        usernameInput.value = passwordUsernameColumnText.slice(0, indexOfColon);
        emailInput.value = infoLine.querySelector('.column.email').textContent;
        passwordInput.value = passwordUsernameColumnText.slice(indexOfColon + 1, passwordUsernameColumnText.length);

    } else if (target.classList.contains('button-plus') || target.classList.contains('button-minus')) {
        togglePopup(popupAddRemove);
    }
});

popupChange.addEventListener('click', (event) => {
    const target = event.target.classList;
    if (!target.contains('button-back') && !target.contains('popup-change')) return;
    event.preventDefault();
    togglePopup(popupChange);
});

popupAddRemove.addEventListener('click', (event) => {
    const target = event.target.classList;
    if (!target.contains('button-back') && !target.contains('popup-add-remove')) return;
    event.preventDefault();
    togglePopup(popupAddRemove);
});


const rangeInput = document.getElementById('rangeInput');
const rangeInputValueContainer = document.querySelector('.input-range-group .value');
let rangeValue = 1;

rangeInput.addEventListener('input', (event) => {
    rangeValue = +rangeInput.value;
    rangeInputValueContainer.textContent = rangeValue;
    changeRangeLength();
});

const min = 1;
const max = 500;

const changeRangeLength = () => {
    rangeInput.style.backgroundSize = (rangeValue - min) * 100 / (max - min) + '% 100%';
};
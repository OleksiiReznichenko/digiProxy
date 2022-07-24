///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// MY GIGABYTES CIRCLE APPEARENCE
const waveContainers = Array.from(document.querySelectorAll('.wave-container'));
const currentGigabyteValue = document.getElementById('currentGigabyteValue');
const maximalGigabyteValue = document.getElementById('maximalGigabyteValue');

let maximalTranslateValue = 100;

const setWavesTraslate = () => {
    if (window.outerWidth < 1000) {
        maximalTranslateValue = 80;
    } else {
        maximalTranslateValue = 90;
    }
    
    let waveContainerTranslateY = Math.floor(+currentGigabyteValue.textContent / +maximalGigabyteValue.textContent * maximalTranslateValue);
    
    if (waveContainerTranslateY < 10) {
        waveContainerTranslateY = 10;
    } else if (waveContainerTranslateY > maximalTranslateValue) {
        waveContainerTranslateY = maximalTranslateValue;
    }
    
    waveContainers.forEach(el => {
        el.style.transform = `translateY(${maximalTranslateValue - waveContainerTranslateY}%)`;
    });
};

setWavesTraslate()

window.addEventListener('resize', setWavesTraslate);


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// CIRCLE PROGRESS
const circle = document.querySelector('.circle-filling');
const radius = circle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
const progress = Math.floor(+currentGigabyteValue.textContent / +maximalGigabyteValue.textContent * 100);

circle.style.strokeDasharray = `${circumference} ${circumference}`;
circle.style.strokeDashoffset = `${circumference}`;

const setProgress = (percent) => {
    const offset = circumference - percent / 100 * circumference;
    circle.style.strokeDashoffset = offset;
};

setProgress(progress);

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COUPON INPUT BUTTON FUNCTIONAL
const couponInput = document.getElementById('couponInput');
const buttonClearCoupon = document.getElementById('buttonClearCoupon');

couponInput.addEventListener('input', () => {
    if (couponInput.value.length < 1) {
        buttonClearCoupon.classList.add('hidden');
    } else if (couponInput.value.length >= 1 && buttonClearCoupon.classList.contains('hidden')) {
        buttonClearCoupon.classList.remove('hidden');
    }
});

buttonClearCoupon.addEventListener('click', (event) => {
    event.preventDefault();
    couponInput.value = '';
    buttonClearCoupon.classList.add('hidden');
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DROPDOWNS FUNCTIONAL
const dropdowns = Array.from(document.querySelectorAll('.select .options'));
const portSelect = document.getElementById('portSelect');
const rotationSelect = document.getElementById('rotationSelect');
const portInput = document.getElementById('portInput');
const rotationInput = document.getElementById('rotationInput');
const portDropdownOpener = document.getElementById('portDropdownOpener');
const rotationDropdownOpener = document.getElementById('rotationDropdownOpener');

const toggleDropdown = (dropdownContainer) => {
    dropdownContainer.classList.toggle('active');

    const dropdown = dropdownContainer.querySelector('.options');
    dropdown.classList.toggle('closed');
};

const selectOption = (event, input, dropdownContainer) => {
    if (!event.target.classList.contains('option')) return;
    input.value = event.target.textContent;
    toggleDropdown(dropdownContainer);
};

portDropdownOpener.addEventListener('click', () => toggleDropdown(portSelect));
portSelect.addEventListener('click', (event) => selectOption(event, portInput, portSelect));

rotationDropdownOpener.addEventListener('click', () => toggleDropdown(rotationSelect));
rotationSelect.addEventListener('click', (event) => selectOption(event, rotationInput, rotationSelect));

const closeDropdowns = (event) => {
    const isClickInsidePort = portSelect.contains(event.target);
    const isClickInsideRotation = rotationSelect.contains(event.target);

    if (isClickInsidePort || isClickInsideRotation) return;

    dropdowns.forEach(el => {
        el.classList.add('closed');
        el.parentElement.classList.remove('active');
    });
};

window.addEventListener('click', (event) => closeDropdowns(event));
// window.addEventListener('touchend', (event) => closeDropdowns(event));


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// LIFETIME RANGE INPUT BUTTONS FUNCTIONAL
const formParameters = document.querySelector('.form-parameters');
const lifetimeHoursRangeInputGroup = document.getElementById('lifetimeHoursRangeGroup');
const lifetimeMinutesRangeInputGroup = document.getElementById('lifetimeMinutesRangeGroup');
const lifetimeSecondsRangeInputGroup = document.getElementById('lifetimeSecondsRangeGroup');

formParameters.addEventListener('click', (event) => {
    event.preventDefault();
    const target = event.target.classList;

    if (target.contains('button-hour')) {
        lifetimeHoursRangeInputGroup.classList.remove('hidden');
        lifetimeMinutesRangeInputGroup.classList.add('hidden');
        lifetimeSecondsRangeInputGroup.classList.add('hidden');
    } else if (target.contains('button-min')) {
        lifetimeMinutesRangeInputGroup.classList.remove('hidden');
        lifetimeHoursRangeInputGroup.classList.add('hidden');
        lifetimeSecondsRangeInputGroup.classList.add('hidden');
    } else if (target.contains('button-sec')) {
        lifetimeSecondsRangeInputGroup.classList.remove('hidden');
        lifetimeHoursRangeInputGroup.classList.add('hidden');
        lifetimeMinutesRangeInputGroup.classList.add('hidden');
    }
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RANGE INPUTS FUNCTIONAL
const paymentRangeInput = document.getElementById('paymentRangeInput');
const paymentRangeInputValueContainer = document.querySelector('#paymentRangeGroup .value');
const paymentPrice = document.querySelector('.payment-form .price');
const priceForOneGB = 4.25;
let paymentRangeValue = null;

paymentRangeInput.addEventListener('input', () => {
    if (+paymentRangeInput.value > 1 && +paymentRangeInput.value <= 5) {
        paymentRangeInput.setAttribute('max', 40);
        paymentRangeInput.value = 5;
    } else if (+paymentRangeInput.value > 5 && +paymentRangeInput.value <= 10) {
        paymentRangeInput.setAttribute('max', 40);
        paymentRangeInput.value = 10;
    } else if (+paymentRangeInput.value > 10 && +paymentRangeInput.value <= 25) {
        paymentRangeInput.setAttribute('max', 67);
        paymentRangeInput.value = 25;
    } else if (+paymentRangeInput.value > 25 && +paymentRangeInput.value <= 50) {
        paymentRangeInput.setAttribute('max', 100);
        paymentRangeInput.value = 50;
    } else if (+paymentRangeInput.value > 50 && +paymentRangeInput.value <= 100) {
        paymentRangeInput.setAttribute('max', 160);
        paymentRangeInput.value = 100;
    } else if (+paymentRangeInput.value > 100 && +paymentRangeInput.value <= 200) {
        paymentRangeInput.setAttribute('max', 267);
        paymentRangeInput.value = 200;
    } else if (+paymentRangeInput.value > 200 && +paymentRangeInput.value <= 300) {
        paymentRangeInput.setAttribute('max', 343);
        paymentRangeInput.value = 300;
    } else if (+paymentRangeInput.value > 300) {
        paymentRangeInput.setAttribute('max', 500);
        paymentRangeInput.value = 500;
    }

    paymentRangeValue = +paymentRangeInput.value;
    paymentRangeInputValueContainer.textContent = paymentRangeValue;
    paymentPrice.textContent = `$ ${(paymentRangeValue * priceForOneGB).toFixed(2)}`;
    changePaymentRangeLength(paymentRangeInput.getAttribute('max'));
});

const paymentRangeMin = 1;
// const paymentRangeMax = 500;

const changePaymentRangeLength = (paymentRangeMax) => {
    paymentRangeInput.style.backgroundSize = (paymentRangeValue - paymentRangeMin) * 100 / (paymentRangeMax - paymentRangeMin) + '% 100%';
};


// COUNT RANGE
const countRangeInput = document.getElementById('countRangeInput');
const countRangeInputValueContainer = document.querySelector('#countRangeGroup .value');
let countRangeValue = null;

countRangeInput.addEventListener('input', () => {
    countRangeValue = +countRangeInput.value;
    countRangeInputValueContainer.textContent = countRangeValue;
    changeCountRangeLength();
});

const countRangeMin = 100;
const countRangeMax = 1000;

const changeCountRangeLength = () => {
    countRangeInput.style.backgroundSize = (countRangeValue - countRangeMin) * 100 / (countRangeMax - countRangeMin) + '% 100%';
};


// LIFETIME HOURS RANGE
const lifetimeHoursRangeInput = document.getElementById('lifetimeHoursRangeInput');
const lifetimeHoursRangeInputValueContainer = document.querySelector('#lifetimeHoursRangeGroup .value');
const lifetimeHoursRangeInputUnitContainer = document.querySelector('#lifetimeHoursRangeGroup .unit');
let lifetimeHoursRangeValue = null;

lifetimeHoursRangeInput.addEventListener('input', () => {
    lifetimeHoursRangeValue = +lifetimeHoursRangeInput.value;
    lifetimeHoursRangeInputValueContainer.textContent = lifetimeHoursRangeValue;
    
    if (lifetimeHoursRangeValue === 1) {
        lifetimeHoursRangeInputUnitContainer.textContent = 'hour';
    } else {
        lifetimeHoursRangeInputUnitContainer.textContent = 'hours';
    }
    
    if (lifetimeHoursRangeValue < 10) {
        lifetimeHoursRangeInputValueContainer.style.width = '1.1rem';
    } else {
        lifetimeHoursRangeInputValueContainer.style.width = '1.85rem';
    }
    
    changeLiftimeHoursRangeLength();
});

const lifetimeHoursRangeMin = 1;
const lifetimeHoursRangeMax = 24;

const changeLiftimeHoursRangeLength = () => {
    lifetimeHoursRangeInput.style.backgroundSize = (lifetimeHoursRangeValue - lifetimeHoursRangeMin) * 100 / (lifetimeHoursRangeMax - lifetimeHoursRangeMin) + '% 100%';
};


// LIFETIME MINUTES RANGE
const lifetimeMinutesRangeInput = document.getElementById('lifetimeMinutesRangeInput');
const lifetimeMinutesRangeInputValueContainer = document.querySelector('#lifetimeMinutesRangeGroup .value');
const lifetimeMinutesRangeInputUnitContainer = document.querySelector('#lifetimeMinutesRangeGroup .unit');
let lifetimeMinutesRangeValue = null;

lifetimeMinutesRangeInput.addEventListener('input', () => {
    lifetimeMinutesRangeValue = +lifetimeMinutesRangeInput.value;
    lifetimeMinutesRangeInputValueContainer.textContent = lifetimeMinutesRangeValue;
    
    if (lifetimeMinutesRangeValue === 1) {
        lifetimeMinutesRangeInputUnitContainer.textContent = 'minute';
    } else {
        lifetimeMinutesRangeInputUnitContainer.textContent = 'minutes';
    }
    
    if (lifetimeMinutesRangeValue < 10) {
        lifetimeMinutesRangeInputValueContainer.style.width = '1.1rem';
    } else {
        lifetimeMinutesRangeInputValueContainer.style.width = '1.85rem';
    }
    
    changeLiftimeMinutesRangeLength();
});

const lifetimeMinutesRangeMin = 1;
const lifetimeMinutesRangeMax = 60;

const changeLiftimeMinutesRangeLength = () => {
    lifetimeMinutesRangeInput.style.backgroundSize = (lifetimeMinutesRangeValue - lifetimeMinutesRangeMin) * 100 / (lifetimeMinutesRangeMax - lifetimeMinutesRangeMin) + '% 100%';
};


// LIFETIME SECONDS RANGE
const lifetimeSecondsRangeInput = document.getElementById('lifetimeSecondsRangeInput');
const lifetimeSecondsRangeInputValueContainer = document.querySelector('#lifetimeSecondsRangeGroup .value');
const lifetimeSecondsRangeInputUnitContainer = document.querySelector('#lifetimeSecondsRangeGroup .unit');
let lifetimeSecondsRangeValue = null;

lifetimeSecondsRangeInput.addEventListener('input', () => {
    lifetimeSecondsRangeValue = +lifetimeSecondsRangeInput.value;
    lifetimeSecondsRangeInputValueContainer.textContent = lifetimeSecondsRangeValue;
    
    if (lifetimeSecondsRangeValue === 1) {
        lifetimeSecondsRangeInputUnitContainer.textContent = 'second';
    } else {
        lifetimeSecondsRangeInputUnitContainer.textContent = 'seconds';
    }
    
    if (lifetimeSecondsRangeValue < 10) {
        lifetimeSecondsRangeInputValueContainer.style.width = '1.1rem';
    } else {
        lifetimeSecondsRangeInputValueContainer.style.width = '1.85rem';
    }

    changeLiftimeSecondsRangeLength();
});

const lifetimeSecondsRangeMin = 1;
const lifetimeSecondsRangeMax = 60;

const changeLiftimeSecondsRangeLength = () => {
    lifetimeSecondsRangeInput.style.backgroundSize = (lifetimeSecondsRangeValue - lifetimeSecondsRangeMin) * 100 / (lifetimeSecondsRangeMax - lifetimeSecondsRangeMin) + '% 100%';
};


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COPY PROXIES BUTTON FUNCTIONAL
const buttonCopy = document.getElementById('buttonCopy');
const notification = document.getElementById('notification');
const proxies = document.getElementById('proxies');

const copyData = (containerid) => {
    const range = document.createRange();
    range.selectNode(containerid);
    window.getSelection().removeAllRanges(); 
    window.getSelection().addRange(range); 
    document.execCommand("copy");
    window.getSelection().removeAllRanges();

    notification.classList.remove('closed');

    setTimeout(() => {
        notification.classList.add('closed');
    }, 1500);
};

buttonCopy.addEventListener('click', (event) => {
    event.preventDefault();
    copyData(proxies);
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ANNOUNCEMENTS ANIMATION FUNCTIONAL
const announcemets = Array.from(document.getElementsByClassName('announcement'));
let currentIndex = 0;

const announcementsAnimation = () => {

    announcemets.forEach((el, index) => {
        if (index === currentIndex) {
            setTimeout(() => {
                el.classList.remove('closed');
            }, 1000);
        } else {
            el.classList.add('closed');
        }
    });

    if (currentIndex === announcemets.length - 1) {
        currentIndex = 0;
    } else {
        currentIndex++;
    }

    setTimeout(() => {
        requestAnimationFrame(announcementsAnimation);
    }, 10000);
};

requestAnimationFrame(announcementsAnimation);


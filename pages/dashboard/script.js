const store = DigiProxyDemo.store;
const dashboardPage = document.querySelector('.dashboard-page');
const reducedMotion = DigiProxyUI.prefersReducedMotion();

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// MY GIGABYTES CIRCLE APPEARENCE
const waveContainers = Array.from(document.querySelectorAll('.wave-container'));
const currentGigabyteValue = document.getElementById('currentGigabyteValue');
const maximalGigabyteValue = document.getElementById('maximalGigabyteValue');
const noGigabytesLine = document.querySelector('.no-gigabytes-line');

let maximalTranslateValue = 100;
let balance = { traffic: 0, total: 0 };

const setWavesTraslate = () => {
    if (window.innerWidth < 1000) {
        maximalTranslateValue = 80;
    } else {
        maximalTranslateValue = 90;
    }

    const ratio = balance.total > 0 ? balance.traffic / balance.total : 0;
    let waveContainerTranslateY = Math.floor(ratio * maximalTranslateValue);

    if (waveContainerTranslateY < 10) {
        waveContainerTranslateY = 10;
    } else if (waveContainerTranslateY > maximalTranslateValue) {
        waveContainerTranslateY = maximalTranslateValue;
    }

    waveContainers.forEach(el => {
        el.style.transform = `translateY(${maximalTranslateValue - waveContainerTranslateY}%)`;
    });
};

window.addEventListener('resize', setWavesTraslate);


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// CIRCLE PROGRESS
const circle = document.querySelector('.circle-filling');
const radius = circle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;

circle.style.strokeDasharray = `${circumference} ${circumference}`;
circle.style.strokeDashoffset = `${circumference}`;

const setProgress = (percent) => {
    const offset = circumference - percent / 100 * circumference;
    circle.style.strokeDashoffset = offset;
};

// Counts the balance up or down when it changes, e.g. after a purchase.
let countFrame;
const animateNumber = (element, from, to) => {
    cancelAnimationFrame(countFrame);
    if (reducedMotion || from === to) {
        element.textContent = DigiProxyDemo.formatGb(to);
        return;
    }
    const started = performance.now();
    const step = (time) => {
        const progress = Math.min(1, (time - started) / 900);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = DigiProxyDemo.formatGb(from + (to - from) * eased);
        if (progress < 1) countFrame = requestAnimationFrame(step);
    };
    countFrame = requestAnimationFrame(step);
};

const renderBalance = (user) => {
    const previous = balance.traffic;
    balance = { traffic: user.trafficGb, total: user.totalGb };
    animateNumber(currentGigabyteValue, previous, balance.traffic);
    maximalGigabyteValue.textContent = DigiProxyDemo.formatGb(balance.total);
    noGigabytesLine.textContent = balance.total > 0 ? 'No traffic left' : 'You have no traffic yet';
    dashboardPage.classList.toggle('no-gigabytes', balance.traffic <= 0);
    setWavesTraslate();
    setProgress(balance.total > 0 ? Math.floor(balance.traffic / balance.total * 100) : 0);
};


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COUPON INPUT BUTTON FUNCTIONAL
const couponInput = document.getElementById('couponInput');
const buttonClearCoupon = document.getElementById('buttonClearCoupon');
const discountLabel = document.querySelector('.discount-line .white');
const discountValue = document.getElementById('discountValue');

couponInput.addEventListener('input', () => {
    if (couponInput.value.length < 1) {
        buttonClearCoupon.classList.add('hidden');
    } else if (couponInput.value.length >= 1 && buttonClearCoupon.classList.contains('hidden')) {
        buttonClearCoupon.classList.remove('hidden');
    }
    updatePrice();
});

buttonClearCoupon.addEventListener('click', (event) => {
    event.preventDefault();
    couponInput.value = '';
    buttonClearCoupon.classList.add('hidden');
    updatePrice();
    couponInput.focus();
});

document.getElementById('couponForm').addEventListener('submit', (event) => {
    event.preventDefault();
    paymentRangeInput.focus();
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DROPDOWNS FUNCTIONAL
const portSelect = DigiProxyUI.select({ container: document.getElementById('portSelect'), label: 'Protocol', onSelect: () => {} });
const rotationSelect = DigiProxyUI.select({
    container: document.getElementById('rotationSelect'),
    label: 'Rotation',
    onSelect: () => updateLifetimeAvailability(),
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// LIFETIME RANGE INPUT BUTTONS FUNCTIONAL
const formParameters = document.querySelector('.form-parameters');
const lifetimeGroups = {
    hour: document.getElementById('lifetimeHoursRangeGroup'),
    min: document.getElementById('lifetimeMinutesRangeGroup'),
    sec: document.getElementById('lifetimeSecondsRangeGroup'),
};
let lifetimeUnit = 'hour';

const showLifetimeUnit = (unit, moveFocus = false) => {
    lifetimeUnit = unit;
    Object.entries(lifetimeGroups).forEach(([key, group]) => group.classList.toggle('hidden', key !== unit));
    if (moveFocus) lifetimeGroups[unit].querySelector(`.button-period[data-unit="${unit}"]`).focus();
};

formParameters.addEventListener('click', (event) => {
    const button = event.target.closest('.button-period');
    if (!button || button.disabled) return;
    event.preventDefault();
    showLifetimeUnit(button.dataset.unit, true);
});

// Lifetime only applies to sticky sessions; rotating proxies change IP on every request.
const updateLifetimeAvailability = () => {
    const disabled = rotationSelect.getValue() === 'rotating';
    Object.values(lifetimeGroups).forEach((group) => {
        group.classList.toggle('is-disabled', disabled);
        group.querySelectorAll('input, button').forEach((control) => {
            control.disabled = disabled;
        });
    });
};


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RANGE INPUTS FUNCTIONAL
const fillRange = (input) => {
    const min = +input.min;
    const max = +input.max;
    input.style.backgroundSize = (+input.value - min) * 100 / (max - min) + '% 100%';
};

// The traffic slider moves between the plan amounts (1, 5, 10 ... 500 GB),
// which keeps the steps evenly spaced like in the original design.
const trafficOptions = DigiProxyDemo.TRAFFIC_OPTIONS;
const paymentRangeInput = document.getElementById('paymentRangeInput');
const paymentRangeInputValueContainer = document.querySelector('#paymentRangeGroup .value');
const paymentPrice = document.querySelector('.payment-form .price');
const buttonPay = document.querySelector('.button-pay');

const selectedGb = () => trafficOptions[+paymentRangeInput.value];

const setSelectedGb = (gb) => {
    const index = trafficOptions.indexOf(gb);
    if (index >= 0) paymentRangeInput.value = index;
    updatePrice();
};

let currentQuote = null;
const updatePrice = () => {
    const gb = selectedGb();
    paymentRangeInputValueContainer.textContent = gb;
    paymentRangeInput.setAttribute('aria-valuetext', `${gb} GB`);
    fillRange(paymentRangeInput);

    currentQuote = store.quote(gb, couponInput.value);
    paymentPrice.textContent = `$ ${DigiProxyDemo.formatMoney(currentQuote.totalCents)}`;

    discountLabel.textContent = 'Discount';
    if (!couponInput.value.trim()) discountValue.textContent = '0%';
    else if (currentQuote.ok) discountValue.textContent = DigiProxyDemo.formatDiscount(currentQuote.coupon);
    else discountValue.textContent = currentQuote.error;
};

paymentRangeInput.addEventListener('input', updatePrice);

const countRangeInput = document.getElementById('countRangeInput');
const countRangeInputValueContainer = document.querySelector('#countRangeGroup .value');

const updateCount = () => {
    countRangeInputValueContainer.textContent = countRangeInput.value;
    fillRange(countRangeInput);
};

countRangeInput.addEventListener('input', updateCount);

const lifetimeUnits = {
    hour: ['hour', 'hours'],
    min: ['minute', 'minutes'],
    sec: ['second', 'seconds'],
};

const updateLifetime = (unit) => {
    const group = lifetimeGroups[unit];
    const input = group.querySelector('.input-range');
    const value = +input.value;
    const valueContainer = group.querySelector('.value');
    valueContainer.textContent = value;
    group.querySelector('.unit').textContent = lifetimeUnits[unit][value === 1 ? 0 : 1];
    valueContainer.style.minWidth = value < 10 ? '1.1rem' : '1.85rem';
    input.setAttribute('aria-valuetext', `${value} ${lifetimeUnits[unit][value === 1 ? 0 : 1]}`);
    fillRange(input);
};

Object.entries(lifetimeGroups).forEach(([unit, group]) => {
    group.querySelector('.input-range').addEventListener('input', () => updateLifetime(unit));
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// SIMULATED CHECKOUT
const checkoutPopup = document.querySelector('.popup-checkout');
const checkoutConfirm = document.getElementById('checkoutConfirm');
const checkoutFailure = document.getElementById('checkoutFailure');
const checkoutFields = {
    gb: document.getElementById('checkoutGb'),
    subtotal: document.getElementById('checkoutSubtotal'),
    discountRow: document.getElementById('checkoutDiscountRow'),
    coupon: document.getElementById('checkoutCoupon'),
    discount: document.getElementById('checkoutDiscount'),
    total: document.getElementById('checkoutTotal'),
};
let checkout = null;
let checkoutTimer;
let refreshAfterCheckout = false;

const checkoutDialog = DigiProxyUI.popup(checkoutPopup, {
    onClose: () => {
        clearTimeout(checkoutTimer);
        checkout = null;
        buttonPay.disabled = false;
        // Changes made in other tabs while the dialog was open.
        if (refreshAfterCheckout) {
            refreshAfterCheckout = false;
            renderDashboard();
            renderAnnouncements();
        }
    },
});

const openCheckout = (trigger) => {
    updatePrice();
    if (!currentQuote.ok && currentQuote.field === 'coupon') {
        DigiProxyUI.notify(`${currentQuote.error}. Clear the coupon or try another one.`, 'error');
        couponInput.focus();
        return;
    }
    if (!currentQuote.ok) {
        DigiProxyUI.notify(currentQuote.error, 'error');
        return;
    }
    // The checkout is tied to the account and session that opened it.
    const started = store.startCheckout();
    if (!started.ok) {
        DigiProxyUI.notify(started.error, 'error');
        return;
    }
    checkout = { session: started.checkout, quote: currentQuote, couponCode: couponInput.value };
    const money = (cents) => `$ ${DigiProxyDemo.formatMoney(cents)}`;
    checkoutFields.gb.textContent = `${currentQuote.gb} GB`;
    checkoutFields.subtotal.textContent = money(currentQuote.subtotalCents);
    checkoutFields.discountRow.classList.toggle('hidden', !currentQuote.coupon);
    checkoutFields.coupon.textContent = currentQuote.coupon ? currentQuote.coupon.code : '';
    checkoutFields.discount.textContent = `- ${money(currentQuote.discountCents)}`;
    checkoutFields.total.textContent = money(currentQuote.totalCents);
    checkoutConfirm.textContent = `Pay ${money(currentQuote.totalCents)}`;
    checkoutConfirm.disabled = false;
    checkoutFailure.checked = false;
    buttonPay.disabled = true;
    checkoutDialog.open(trigger, checkoutConfirm);
};

document.getElementById('paymentForm').addEventListener('submit', (event) => {
    event.preventDefault();
    openCheckout(buttonPay);
});

checkoutPopup.querySelector('.button-back').addEventListener('click', () => checkoutDialog.close());

checkoutConfirm.addEventListener('click', () => {
    if (!checkout || checkoutConfirm.disabled) return;
    // A single click starts the payment; the button stays disabled so it can't be paid twice.
    checkoutConfirm.disabled = true;
    checkoutConfirm.textContent = 'Processing...';
    const order = checkout;
    const outcome = checkoutFailure.checked ? 'failure' : 'success';

    checkoutTimer = setTimeout(() => {
        const result = store.completePurchase({
            checkout: order.session,
            gb: order.quote.gb,
            couponCode: order.couponCode,
            expectedTotalCents: order.quote.totalCents,
            outcome,
        });
        // Rendered once below, so the balance count-up animation isn't interrupted.
        const missedChanges = refreshAfterCheckout;
        refreshAfterCheckout = false;
        checkoutDialog.close();
        if (missedChanges) renderAnnouncements();

        if (result.ok) {
            couponInput.value = '';
            buttonClearCoupon.classList.add('hidden');
            renderDashboard();
            DigiProxyUI.notify(`${result.payment.gb} GB added to your balance.`);
        } else if (result.code === 'declined') {
            window.location.href = DigiProxyDemo.url('paymentError');
        } else {
            renderDashboard();
            DigiProxyUI.notify(result.error, 'error');
        }
    }, reducedMotion ? 300 : 1100);
});

document.querySelector('.button-need-to-buy').addEventListener('click', () => {
    document.getElementById('buyTraffic').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    paymentRangeInput.focus({ preventScroll: true });
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// PROXY CONFIGURATION (illustrative entries only)
const proxies = document.getElementById('proxies');
const proxiesSummary = document.getElementById('proxiesSummary');
const buttonDownload = document.getElementById('buttonDownload');
const buttonCopy = document.getElementById('buttonCopy');

const describeList = (list, count) => {
    const protocol = list.protocol === 'http' ? 'HTTP(S)' : 'SOCKS5';
    const rotation = list.rotation === 'sticky' ? `sticky, ${DigiProxyDemo.lifetimeLabel(list.lifetime)}` : 'rotating';
    return `${count} demo entries · ${protocol} · ${rotation}`;
};

const renderProxies = () => {
    const saved = store.proxyList();
    proxies.replaceChildren();
    if (!saved) {
        proxiesSummary.textContent = 'Example entries for this demo. They don’t connect anywhere.';
        proxies.append(DigiProxyUI.el('p', 'proxy proxy-empty', 'Choose your settings and press Generate.'));
        return null;
    }
    proxiesSummary.textContent = describeList(saved.list, saved.entries.length);
    const fragment = document.createDocumentFragment();
    saved.entries.forEach((entry) => fragment.append(DigiProxyUI.el('strong', 'proxy', entry)));
    proxies.append(fragment);
    return saved;
};

const applyProxySettings = (list) => {
    const settings = list || { protocol: 'http', rotation: 'sticky', lifetime: { unit: 'hour', value: 1 }, count: 100 };
    portSelect.setValue(settings.protocol);
    rotationSelect.setValue(settings.rotation);
    showLifetimeUnit(settings.lifetime.unit);
    lifetimeGroups[settings.lifetime.unit].querySelector('.input-range').value = settings.lifetime.value;
    countRangeInput.value = settings.count;
    Object.keys(lifetimeGroups).forEach(updateLifetime);
    updateCount();
    updateLifetimeAvailability();
};

formParameters.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = store.generateProxies({
        protocol: portSelect.getValue(),
        rotation: rotationSelect.getValue(),
        lifetime: { unit: lifetimeUnit, value: +lifetimeGroups[lifetimeUnit].querySelector('.input-range').value },
        count: +countRangeInput.value,
    });
    if (!result.ok) {
        DigiProxyUI.notify(result.error, 'error');
        return;
    }
    renderProxies();
    proxies.scrollTop = 0;
    DigiProxyUI.notify(`${result.entries.length} demo proxies generated.`);
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COPY AND DOWNLOAD PROXIES BUTTONS FUNCTIONAL
const currentList = () => {
    const saved = store.proxyList();
    if (!saved) DigiProxyUI.notify('Generate a proxy list first.', 'error');
    return saved;
};

buttonCopy.addEventListener('click', async (event) => {
    event.preventDefault();
    const saved = currentList();
    if (!saved) return;
    const copied = await DigiProxyUI.copyText(saved.entries.join('\n'));
    if (copied) DigiProxyUI.notify('Copied to clipboard');
    else DigiProxyUI.notify('Couldn’t copy. Select the list and copy it manually.', 'error');
});

buttonDownload.addEventListener('click', (event) => {
    event.preventDefault();
    const saved = currentList();
    if (!saved) return;
    if (DigiProxyUI.downloadText('digiproxy-demo-proxies.txt', saved.text)) DigiProxyUI.notify('Download started');
    else DigiProxyUI.notify('Couldn’t create the file. Try copying the list instead.', 'error');
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ANNOUNCEMENTS ANIMATION FUNCTIONAL
const announcementsContainer = document.querySelector('.announcements');
let announcemets = [];
let currentIndex = 0;
let announcementsTimer;

const createAnnouncement = (item) => {
    const announcement = DigiProxyUI.el('div', 'announcement closed');
    const info = DigiProxyUI.el('div', 'announcement-info');
    info.append(DigiProxyUI.el('h3', 'announcement-title', item.title), DigiProxyUI.el('p', 'announcement-description', item.description));
    const image = DigiProxyUI.el('img', 'default-image');
    image.src = '../../assets/img/coinsBanner.png';
    image.alt = '';
    announcement.append(info, image);
    if (item.image) {
        announcement.classList.add('announcement-with-background');
        announcement.style.backgroundImage = `url("${item.image}")`;
    }
    return announcement;
};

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

    announcementsTimer = setTimeout(() => {
        requestAnimationFrame(announcementsAnimation);
    }, 10000);
};

const renderAnnouncements = () => {
    clearTimeout(announcementsTimer);
    const active = store.activeAnnouncements();
    announcemets = active.map(createAnnouncement);
    announcementsContainer.replaceChildren(...announcemets);
    announcementsContainer.classList.toggle('hidden', !announcemets.length);
    currentIndex = 0;
    if (!announcemets.length) return;
    announcemets[0].classList.remove('closed');
    if (announcemets.length > 1) {
        currentIndex = 1;
        announcementsTimer = setTimeout(() => requestAnimationFrame(announcementsAnimation), 10000);
    }
};


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// TRANSACTION HISTORY
const transactionsContainer = document.querySelector('.transactions');

const renderTransactions = (user) => {
    const payments = store.load().payments
        .filter((payment) => payment.userId === user.id)
        .sort((a, b) => b.date - a.date);
    dashboardPage.classList.toggle('no-transactions', !payments.length);

    transactionsContainer.replaceChildren(...payments.map((payment) => {
        const line = DigiProxyUI.el('div', 'transaction-line');
        const transaction = DigiProxyUI.el('div', 'transaction');
        const info = DigiProxyUI.el('div', 'transaction-info');
        const gb = DigiProxyUI.el('strong', 'item gb');
        gb.append(DigiProxyUI.el('span', 'blue', payment.gb), ' ', DigiProxyUI.el('span', 'white', 'GB'));
        info.append(
            DigiProxyUI.el('strong', 'item id', `№${payment.id}`),
            DigiProxyUI.el('strong', 'item price', `$ ${DigiProxyDemo.formatMoney(payment.amountCents)}`),
            DigiProxyUI.el('strong', 'item date', DigiProxyDemo.formatDate(payment.date)),
            gb,
        );
        const repeat = DigiProxyUI.el('button', 'btn-primary button-repeat', 'Buy again');
        repeat.type = 'button';
        repeat.dataset.gb = payment.gb;
        repeat.setAttribute('aria-label', `Buy ${payment.gb} GB again`);
        transaction.append(info, repeat);

        const status = DigiProxyUI.el('div', 'desktop coming-soon');
        const icon = DigiProxyUI.el('div', 'icon-container');
        icon.append(DigiProxyUI.el('span', 'icon', '✓'));
        icon.setAttribute('aria-hidden', 'true');
        status.append(icon, DigiProxyUI.el('span', 'span-coming-soon', `Paid · ${payment.coupon ? `${payment.coupon} · ` : ''}Ref. ${payment.reference}`));
        line.append(transaction, status);
        return line;
    }));
};

transactionsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('.button-repeat');
    if (!button) return;
    setSelectedGb(+button.dataset.gb);
    openCheckout(button);
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RENDER FROM THE SHARED DEMO STATE
let renderedUserId = null;

const renderDashboard = () => {
    const user = store.currentUser();
    if (!user) return;
    // Another tab signed in with a different customer: start from that account's settings.
    if (renderedUserId !== null && renderedUserId !== user.id) {
        couponInput.value = '';
        buttonClearCoupon.classList.add('hidden');
        applyProxySettings(store.proxyList() && store.proxyList().list);
    }
    renderedUserId = user.id;
    renderBalance(user);
    renderAccount();
    updatePrice();
    renderProxies();
    renderTransactions(user);
};

if (!DigiProxyDemo.redirecting) {
    applyProxySettings(store.proxyList() && store.proxyList().list);
    renderDashboard();
    renderAnnouncements();

    // An amount chosen on the landing page is carried over to the slider.
    try {
        const pendingGb = Number(sessionStorage.getItem('digiproxy-demo-pending-gb'));
        sessionStorage.removeItem('digiproxy-demo-pending-gb');
        if (trafficOptions.includes(pendingGb)) {
            setSelectedGb(pendingGb);
            requestAnimationFrame(() => document.getElementById('buyTraffic').scrollIntoView({ block: 'center' }));
        }
    } catch {
        // Storage blocked: keep the default amount.
    }

    // Changes from other tabs (for example the admin panel) or a restored page.
    window.addEventListener('digiproxy:change', () => {
        if (checkoutDialog.isOpen()) {
            // Same session: keep the dialog open, the price is checked again at payment.
            if (checkout && store.isCurrentCheckout(checkout.session)) {
                refreshAfterCheckout = true;
                return;
            }
            refreshAfterCheckout = false;
            checkoutDialog.close();
            DigiProxyUI.notify('Your account changed in another tab, so this checkout was cancelled.', 'error');
        }
        renderDashboard();
        renderAnnouncements();
    });
}

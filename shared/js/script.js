// Touch-first devices (phones, tablets) get native scrolling and lighter
// animations. A laptop with a touchscreen still has a mouse or trackpad as its
// primary pointer, so it keeps the desktop behaviour.
const isTouchDevice = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// SmoothScroll eases mouse-wheel scrolling (trackpads keep native scrolling).
// It attaches itself on load, so it is switched off explicitly where it
// shouldn't run.
if (typeof window.SmoothScroll === 'function') {
    if (isTouchDevice() || prefersReducedMotion()) {
        window.SmoothScroll.destroy();
    } else {
        SmoothScroll({
            animationTime    : 700,
            stepSize         : 75,
            accelerationDelta : 20,
            accelerationMax   : 2,
            keyboardSupport   : true,
            arrowScroll       : 50,
            pulseAlgorithm   : true,
            pulseScale       : 4,
            pulseNormalize   : 1,
            touchpadSupport   : true,
        });
    }
}

const navigationMenuOpener = document.getElementById('menu-opener');
const navigationMenu = document.querySelector('.navigation-menu');
const menuContainer = document.querySelector('.menu-container');

const toggleNavigationMenu = (open = navigationMenu.classList.contains('closed')) => {
    if (window.innerWidth < 850) return;
    navigationMenu.classList.toggle('closed', !open);
    navigationMenuOpener.classList.toggle('active', open);
    navigationMenuOpener.setAttribute('aria-expanded', String(open));
};

if (navigationMenu && navigationMenuOpener && menuContainer) {
    navigationMenuOpener.addEventListener('click', () => toggleNavigationMenu());

    window.addEventListener('click', (event) => {
        const isClickInsideMenu = menuContainer.contains(event.target);
        if (isClickInsideMenu || navigationMenu.classList.contains('closed')) return;
        toggleNavigationMenu(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || navigationMenu.classList.contains('closed')) return;
        toggleNavigationMenu(false);
        navigationMenuOpener.focus();
    });

    // Links to sections of the current page close the menu after use.
    navigationMenu.addEventListener('click', (event) => {
        if (event.target.closest('a[href^="#"]')) toggleNavigationMenu(false);
    });
}

// IF TOUCHPAD DEVICE'S HEIGHT CHANGES - CHANGE BASE 100VH HEIGHT
const appHeight = () => {
    const doc = document.documentElement;
    if (isTouchDevice()) {
        doc.style.setProperty('--app-height', `${window.innerHeight * 1.05}px`);
    } else {
        doc.style.setProperty('--app-height', `${window.innerHeight}px`);
    }
};

appHeight();
window.addEventListener('resize', appHeight);


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DEMO ACCOUNT DATA SHARED BY THE NAVIGATION ELEMENTS
// Elements marked with data-account="email|traffic|total" show the signed-in
// demo account, and data-action buttons handle logout and unavailable links.
const renderAccount = () => {
    const demo = window.DigiProxyDemo;
    const user = demo && demo.store.currentUser();
    if (!user) return;
    document.querySelectorAll('[data-account="email"]').forEach((el) => {
        el.textContent = user.email;
    });
    document.querySelectorAll('[data-account="traffic"]').forEach((el) => {
        el.textContent = `${demo.formatGb(user.trafficGb)} GB`;
    });
    document.querySelectorAll('[data-account="total"]').forEach((el) => {
        el.textContent = `/ ${demo.formatGb(user.totalGb)} GB`;
    });
};

if (window.DigiProxyDemo && window.DigiProxyUI) {
    renderAccount();
    window.addEventListener('digiproxy:change', renderAccount);

    document.addEventListener('click', (event) => {
        const target = event.target.closest('[data-action]');
        if (!target) return;

        if (target.dataset.action === 'logout') {
            event.preventDefault();
            DigiProxyDemo.store.signOut();
            DigiProxyUI.flash('You’ve been logged out.');
            window.location.href = DigiProxyDemo.url('home');
        } else if (target.dataset.action === 'community') {
            event.preventDefault();
            DigiProxyUI.notify('Community channels aren’t part of this portfolio demo.');
        }
    });

    DigiProxyUI.showFlash();
    // The landing page shows the notice after its preloader; the login page has its own demo section.
    if (!['manual', 'off'].includes(document.body.dataset.demoNotice)) DigiProxyUI.mountDemoNotice();
}

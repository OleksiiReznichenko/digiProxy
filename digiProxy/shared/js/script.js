const isTouchDevice = () => {  
    return (('ontouchstart' in window) ||  
      (navigator.maxTouchPoints > 0) ||  
      (navigator.msMaxTouchPoints > 0));  
};

if (!isTouchDevice()) {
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

const navigationMenuOpener = document.getElementById('menu-opener');
const navigationMenu = document.querySelector('.navigation-menu');
const menuContainer = document.querySelector('.menu-container');

const toggleNavigationMenu = () => {
    if (window.outerWidth < 850) return;
    navigationMenu.classList.toggle('closed');
    navigationMenuOpener.classList.toggle('active');
};

navigationMenuOpener?.addEventListener('click', toggleNavigationMenu);

window.addEventListener('click', (event) => {
    if (!menuContainer) return;
    const isClickInsideMenu = menuContainer.contains(event.target);
    if (isClickInsideMenu || navigationMenu.classList.contains('closed')) return;
    toggleNavigationMenu();
});

// IF TOUCHPAD DEVICE'S HEIGHT CHANGES - CHANGE BASE 100VH HEIGHT
const appHeight = () => {
    const doc = document.documentElement;
    if (isTouchDevice()) {
        doc.style.setProperty('--app-height', `${window.innerHeight * 1.05}px`);
    } else {
        doc.style.setProperty('--app-height', `${window.innerHeight}px`);
    }
};

window.addEventListener('resize', appHeight);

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
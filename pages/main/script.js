let percent = 0;
let html = document.querySelector('html');
const preloader = document.querySelector('.preloader');
const preloaderPercent = document.querySelector('.preloader .percent');

// ADD PRELOADER PERCENT
const addToPercent = () => {
    setTimeout(() => {
        // IF PERCENT IS 100% - VANISH PRELOADER AND REMOVE OVERFLOW Y FROM HTML
        if (percent >= 100) {
            html.style.overflowY = 'visible';
            preloader.classList.add('closed');

            return;
        }
        percent += 1;
        preloaderPercent.textContent = `${percent}%`;

        requestAnimationFrame(addToPercent);
    }, 13);
};

addToPercent();
///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COPY PROXIES BUTTON FUNCTIONAL
const buttonCopy = document.getElementById('buttonCopy');
const notification = document.getElementById('notification');
const proxies = document.getElementById('proxies');

const copyData = (containerid) => {
    var range = document.createRange();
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
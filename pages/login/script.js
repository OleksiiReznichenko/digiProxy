///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// LOGIN (simulated: only demo accounts exist, and passwords are never checked or stored)
const loginForm = document.getElementById('loginForm');
const loginEmailInput = document.getElementById('emailInput');
const loginPasswordInput = document.getElementById('passwordInput');

const params = new URLSearchParams(window.location.search);
const requestedPage = params.get('next');
const adminPages = DigiProxyDemo.ADMIN_PAGES;

// Only known pages are accepted as a redirect target.
const destinationFor = (user) => {
    const known = Object.prototype.hasOwnProperty.call(DigiProxyDemo.PAGES, requestedPage);
    const forAdmin = adminPages.includes(requestedPage);
    if (known && (requestedPage === 'menu' || forAdmin === (user.role === 'admin')) && !['login', 'home'].includes(requestedPage)) {
        return DigiProxyDemo.url(requestedPage);
    }
    return DigiProxyDemo.url(user.role === 'admin' ? 'users' : 'dashboard');
};

if (requestedPage) {
    const message = DigiProxyUI.el('p', 'form-message success',
        adminPages.includes(requestedPage) ? 'Log in with the admin demo account to open the admin panel.' : 'Log in to open your dashboard.');
    message.setAttribute('role', 'status');
    loginForm.prepend(message);
}

DigiProxyUI.clearOnInput(loginForm);

loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    DigiProxyUI.clearErrors(loginForm);
    const result = DigiProxyDemo.store.login({ email: loginEmailInput.value, password: loginPasswordInput.value });
    loginPasswordInput.value = '';

    if (!result.ok) {
        const field = result.field === 'password' ? loginPasswordInput : loginEmailInput;
        DigiProxyUI.fieldError(field, result.error);
        field.focus();
        return;
    }
    window.location.href = destinationFor(result.user);
});

document.querySelectorAll('[data-demo]').forEach((button) => {
    button.addEventListener('click', () => {
        const result = DigiProxyDemo.store.signInAs(button.dataset.demo);
        if (result.ok) window.location.href = destinationFor(result.user);
        else DigiProxyUI.notify(result.error, 'error');
    });
});

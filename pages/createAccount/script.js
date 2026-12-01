///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// CREATE ACCOUNT (simulated registration with a fictional example.com address)
const registerForm = document.getElementById('registerForm');
const registerFields = {
    email: document.getElementById('emailInput'),
    password: document.getElementById('passwordInput'),
    repeatPassword: document.getElementById('repeatPasswordInput'),
};

DigiProxyUI.clearOnInput(registerForm);

registerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    DigiProxyUI.clearErrors(registerForm);
    const result = DigiProxyDemo.store.register({
        email: registerFields.email.value,
        password: registerFields.password.value,
        repeatPassword: registerFields.repeatPassword.value,
    });

    if (!result.ok) {
        const field = registerFields[result.field] || registerFields.email;
        DigiProxyUI.fieldError(field, result.error);
        field.focus();
        return;
    }
    registerFields.password.value = '';
    registerFields.repeatPassword.value = '';
    DigiProxyUI.flash('Your demo account is ready. Buy some traffic to get started.');
    window.location.href = DigiProxyDemo.url('dashboard');
});

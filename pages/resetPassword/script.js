///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RESET PASSWORD (step 3: the new password is validated, never stored)
const resetForm = document.getElementById('resetForm');
const resetFields = {
    password: document.getElementById('passwordInput'),
    repeatPassword: document.getElementById('repeatPasswordInput'),
};

const recoveryInProgress = DigiProxyDemo.store.getRecovery();
if (!recoveryInProgress || !recoveryInProgress.verified) {
    const message = DigiProxyUI.el('p', 'form-message', 'Confirm your email first, then choose a new password.');
    message.setAttribute('role', 'alert');
    resetForm.prepend(message);
}

DigiProxyUI.clearOnInput(resetForm);

resetForm.addEventListener('submit', (event) => {
    event.preventDefault();
    DigiProxyUI.clearErrors(resetForm);
    const result = DigiProxyDemo.store.completeRecovery({
        password: resetFields.password.value,
        repeatPassword: resetFields.repeatPassword.value,
    });

    if (!result.ok && !result.field) {
        DigiProxyUI.notify(result.error, 'error');
        return;
    }
    if (!result.ok) {
        const field = resetFields[result.field] || resetFields.password;
        DigiProxyUI.fieldError(field, result.error);
        field.focus();
        return;
    }
    resetFields.password.value = '';
    resetFields.repeatPassword.value = '';
    // Demo accounts have no stored passwords, so the message says what actually happened.
    DigiProxyUI.flash('Password reset complete. This demo doesn’t store passwords, so any password of 8 or more characters will work.');
    window.location.href = DigiProxyDemo.url('login');
});

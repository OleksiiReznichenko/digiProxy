///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// CONFIRM EMAIL (step 2: the demo shows the code instead of emailing it)
const confirmForm = document.getElementById('confirmForm');
const codeInput = document.getElementById('confirmationCodeInput');
const codeHint = document.getElementById('codeHint');

const showRecovery = () => {
    const recovery = DigiProxyDemo.store.getRecovery();
    codeHint.textContent = '';
    if (!recovery) {
        codeHint.textContent = 'Request a code first. Enter your email on the previous step.';
        return null;
    }
    const code = `${recovery.code.slice(0, 3)} ${recovery.code.slice(3)}`;
    codeHint.append(`We would normally email a code to ${recovery.email}. Your demo code is `, DigiProxyUI.el('strong', '', code), '.');
    return recovery;
};

showRecovery();
DigiProxyUI.clearOnInput(confirmForm);

confirmForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = DigiProxyDemo.store.verifyRecoveryCode(codeInput.value);
    if (!result.ok) {
        DigiProxyUI.fieldError(codeInput, result.error);
        if (result.code === 'expired') showRecovery();
        codeInput.focus();
        return;
    }
    window.location.href = DigiProxyDemo.url('pages/resetPassword/index.html');
});

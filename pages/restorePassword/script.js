///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RESTORE PASSWORD (step 1 of the simulated recovery flow)
const restoreForm = document.getElementById('restoreForm');
const restoreEmailInput = document.getElementById('emailInput');

const signedInUser = DigiProxyDemo.store.currentUser();
if (signedInUser) restoreEmailInput.value = signedInUser.email;

DigiProxyUI.clearOnInput(restoreForm);

restoreForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = DigiProxyDemo.store.startRecovery(restoreEmailInput.value);
    if (!result.ok) {
        DigiProxyUI.fieldError(restoreEmailInput, result.error);
        restoreEmailInput.focus();
        return;
    }
    window.location.href = DigiProxyDemo.url('pages/confirmEmail/index.html');
});

const store = DigiProxyDemo.store;
const usernameInput = document.getElementById('usernameInput');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const popupChange = document.querySelector('.popup-change');
const popupAddRemove = document.querySelector('.popup-add-remove');
const editUserForm = document.getElementById('editUserForm');
const trafficForm = document.getElementById('trafficForm');

const customers = () => store.load().users
    .filter((user) => user.role === 'customer')
    .sort((a, b) => b.id - a.id);

const findUser = (id) => customers().find((user) => user.id === id);

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// USERS TABLE (desktop rows and mobile cards come from the same records)
const usersTable = DigiProxyAdmin.table({
    rowClass: 'four-mobile-inner-lines',
    emptyText: 'No users match your search.',
    records: customers,
    columns: [
        { key: 'id', className: 'column-one', label: 'ID', value: (user) => user.id },
        { key: 'email', className: 'column-two', label: 'Email', value: (user) => user.email },
        // Proxy passwords are never shown or stored in the demo.
        { key: 'username-password', className: 'column-three', label: 'Proxy login', value: (user) => `${user.proxyUsername}:••••••••` },
        { key: 'last-login', className: 'column-four', label: 'Last login', value: (user) => DigiProxyDemo.formatDate(user.lastLogin) },
        { key: 'traffic', className: 'column-five', label: 'Traffic', value: (user) => `${DigiProxyDemo.formatGb(user.trafficGb)} GB` },
    ],
    mobileLines: [['email', 'traffic'], ['username-password', 'last-login']],
    buttons: [
        { className: 'button-edit', icon: 'penBlue.svg', label: (user) => `Edit ${user.email}` },
        { className: 'button-plus', icon: 'plusBlue.svg', label: (user) => `Add traffic for ${user.email}` },
        { className: 'button-minus', icon: 'minusBlue.svg', label: (user) => `Remove traffic from ${user.email}` },
        { className: 'button-delete', icon: 'crossBlue.svg', label: (user) => `Remove ${user.email}` },
    ],
});

let selectedUserId = null;

const changeDialog = DigiProxyAdmin.popup(popupChange, {
    onClose: () => {
        passwordInput.value = '';
        DigiProxyUI.clearErrors(editUserForm);
    },
});
const trafficDialog = DigiProxyAdmin.popup(popupAddRemove);

usersTable.container.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    const user = findUser(+button.dataset.id);
    if (!user) {
        DigiProxyUI.notify('This user no longer exists.', 'error');
        usersTable.render();
        return;
    }
    selectedUserId = user.id;

    if (button.classList.contains('button-edit')) {
        DigiProxyUI.clearErrors(editUserForm);
        usernameInput.value = user.proxyUsername;
        emailInput.value = user.email;
        passwordInput.value = '';
        changeDialog.open(button);
    } else if (button.classList.contains('button-plus') || button.classList.contains('button-minus')) {
        openTrafficDialog(user, button.classList.contains('button-plus') ? 'add' : 'remove', button);
    } else if (button.classList.contains('button-delete')) {
        if (user.protected) {
            DigiProxyUI.notify('The main demo account can’t be removed.', 'error');
            return;
        }
        const confirmed = await DigiProxyUI.confirm({
            title: 'Remove user',
            text: `Remove ${user.email}? Their payment history stays in the Payments section.`,
        });
        if (!confirmed) return;
        const result = store.deleteUser(user.id);
        usersTable.render();
        DigiProxyUI.notify(result.ok ? 'User removed.' : result.error, result.ok ? 'success' : 'error');
    }
});

DigiProxyUI.clearOnInput(editUserForm);

editUserForm.addEventListener('submit', (event) => {
    event.preventDefault();
    DigiProxyUI.clearErrors(editUserForm);
    const result = store.updateUser(selectedUserId, {
        proxyUsername: usernameInput.value,
        email: emailInput.value,
        password: passwordInput.value,
    });
    if (!result.ok) {
        DigiProxyAdmin.showError(editUserForm, { username: usernameInput, email: emailInput, password: passwordInput }, result);
        return;
    }
    changeDialog.close();
    usersTable.render();
    DigiProxyUI.notify(result.passwordChanged ? 'User and proxy password updated.' : 'User updated.');
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ADD / REMOVE TRAFFIC
const rangeInput = document.getElementById('rangeInput');
const rangeInputValueContainer = document.querySelector('.popup-add-remove .input-range-group .value');
const rangeMax = popupAddRemove.querySelector('.min-max .max');
const trafficTitle = popupAddRemove.querySelector('.title');
const trafficBalance = document.getElementById('trafficBalance');
const trafficSubmit = popupAddRemove.querySelector('.button-change');
let trafficMode = 'add';
let removableGb = 0;

// When removing, the last step of the slider takes the whole remaining balance.
const selectedAmount = () => (trafficMode === 'remove' ? Math.min(+rangeInput.value, removableGb) : +rangeInput.value);

const changeRangeLength = () => {
    const min = +rangeInput.min;
    const max = +rangeInput.max;
    rangeInput.style.backgroundSize = max > min ? (+rangeInput.value - min) * 100 / (max - min) + '% 100%' : '100% 100%';
};

const updateTrafficAmount = () => {
    const amount = DigiProxyDemo.formatGb(selectedAmount());
    rangeInputValueContainer.textContent = amount;
    rangeInput.setAttribute('aria-valuetext', `${amount} GB`);
    trafficSubmit.textContent = `${trafficMode === 'add' ? 'Add' : 'Remove'} ${amount} GB`;
    changeRangeLength();
};

const openTrafficDialog = (user, mode, trigger) => {
    if (mode === 'remove' && user.trafficGb <= 0) {
        DigiProxyUI.notify('This user has no traffic to remove.', 'error');
        return;
    }
    trafficMode = mode;
    removableGb = user.trafficGb;
    const max = mode === 'add' ? 500 : Math.max(1, Math.min(500, Math.ceil(user.trafficGb)));
    rangeInput.max = max;
    rangeInput.value = 1;
    rangeMax.textContent = `${mode === 'add' ? max : DigiProxyDemo.formatGb(Math.min(500, user.trafficGb))} GB`;
    trafficTitle.textContent = mode === 'add' ? 'Add traffic' : 'Remove traffic';
    trafficBalance.textContent = `${user.email} has ${DigiProxyDemo.formatGb(user.trafficGb)} GB left.`;
    updateTrafficAmount();
    trafficDialog.open(trigger, rangeInput);
};

rangeInput.addEventListener('input', updateTrafficAmount);

trafficForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const amount = selectedAmount();
    const result = store.adjustTraffic(selectedUserId, trafficMode === 'add' ? amount : -amount);
    if (!result.ok) {
        DigiProxyUI.notify(result.error, 'error');
        return;
    }
    trafficDialog.close();
    usersTable.render();
    DigiProxyUI.notify(`${DigiProxyDemo.formatGb(amount)} GB ${trafficMode === 'add' ? 'added to' : 'removed from'} ${result.user.email}.`);
});

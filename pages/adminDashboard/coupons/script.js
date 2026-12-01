const store = DigiProxyDemo.store;
const popupAdd = document.querySelector('.popup-add');
const popupChange = document.querySelector('.popup-change');
const addCouponForm = document.getElementById('addCouponForm');
const changeCouponForm = document.getElementById('changeCouponForm');

const formFields = (prefix) => ({
    code: document.getElementById(`${prefix}CouponInput`),
    discount: document.getElementById(`${prefix}DiscountInput`),
    limit: document.getElementById(`${prefix}LimitInput`),
});
const addFields = formFields('add');
const changeFields = formFields('change');

const coupons = () => store.load().coupons.sort((a, b) => b.id - a.id);

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COUPONS TABLE
const couponsTable = DigiProxyAdmin.table({
    rowClass: 'three-mobile-inner-lines',
    emptyText: 'No coupons match your search.',
    records: coupons,
    columns: [
        { key: 'id', className: 'column-one', label: 'ID', value: (coupon) => coupon.id },
        { key: 'coupon', className: 'column-two', label: 'Coupon', value: (coupon) => coupon.code },
        { key: 'percent-flat', className: 'column-three', label: 'Discount', value: (coupon) => DigiProxyDemo.formatDiscount(coupon) },
        { key: 'limit', className: 'column-four', label: 'Used / limit', value: (coupon) => `${coupon.used} / ${coupon.limit}` },
    ],
    mobileLines: [['percent-flat', 'limit', 'coupon']],
    buttons: [
        { className: 'button-edit', icon: 'penBlue.svg', label: (coupon) => `Edit coupon ${coupon.code}` },
        { className: 'button-delete', icon: 'crossBlue.svg', label: (coupon) => `Remove coupon ${coupon.code}` },
    ],
});

const resetForm = (form) => () => {
    form.reset();
    DigiProxyUI.clearErrors(form);
};
const addDialog = DigiProxyAdmin.popup(popupAdd, { onClose: resetForm(addCouponForm) });
const changeDialog = DigiProxyAdmin.popup(popupChange, { onClose: resetForm(changeCouponForm) });
let selectedCouponId = null;

document.querySelectorAll('.button-add-coupon').forEach((button) => {
    button.addEventListener('click', () => addDialog.open(button));
});

couponsTable.container.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    const coupon = coupons().find((item) => item.id === +button.dataset.id);
    if (!coupon) {
        DigiProxyUI.notify('This coupon no longer exists.', 'error');
        couponsTable.render();
        return;
    }

    if (button.classList.contains('button-edit')) {
        selectedCouponId = coupon.id;
        changeFields.code.value = coupon.code;
        changeFields.discount.value = DigiProxyDemo.formatDiscount(coupon);
        changeFields.limit.value = coupon.limit;
        changeDialog.open(button);
    } else if (button.classList.contains('button-delete')) {
        const confirmed = await DigiProxyUI.confirm({
            title: 'Remove coupon',
            text: `Remove ${coupon.code}? Customers won’t be able to use it anymore. Past payments keep their discount.`,
        });
        if (!confirmed) return;
        const result = store.deleteCoupon(coupon.id);
        couponsTable.render();
        DigiProxyUI.notify(result.ok ? 'Coupon removed.' : result.error, result.ok ? 'success' : 'error');
    }
});

const submitCoupon = (form, fields, save, dialog, message) => {
    DigiProxyUI.clearOnInput(form);
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        DigiProxyUI.clearErrors(form);
        const result = save({ code: fields.code.value, discount: fields.discount.value, limit: fields.limit.value });
        if (!result.ok) {
            DigiProxyAdmin.showError(form, fields, result);
            return;
        }
        dialog.close();
        couponsTable.render();
        DigiProxyUI.notify(message(result.coupon));
    });
};

submitCoupon(addCouponForm, addFields, (input) => store.addCoupon(input), addDialog, (coupon) => `Coupon ${coupon.code} added.`);
submitCoupon(changeCouponForm, changeFields, (input) => store.updateCoupon(selectedCouponId, input), changeDialog, (coupon) => `Coupon ${coupon.code} saved.`);

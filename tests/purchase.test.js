const test = require('node:test');
const assert = require('node:assert/strict');
const { demo, MemoryStorage, setup, asCustomer } = require('./helpers.js');

const buy = (store, gb, couponCode = '', extra = {}) => {
    const price = store.quote(gb, couponCode);
    const started = store.startCheckout();
    if (!started.ok) return started;
    return store.completePurchase({ checkout: started.checkout, gb, couponCode, expectedTotalCents: price.totalCents, ...extra });
};

test('a successful purchase updates balance, history, coupon usage and admin payments', () => {
    const { store, storage } = asCustomer();
    const before = store.load();
    const user = store.currentUser();
    const coupon = before.coupons.find((item) => item.code === '20OFF');

    const result = buy(store, 25, '20OFF');
    assert.equal(result.ok, true);
    assert.equal(result.payment.amountCents, 8500);
    assert.equal(result.payment.coupon, '20OFF');
    assert.match(result.payment.reference, /^[A-Z0-9]{6}$/);

    const after = store.load();
    const updated = after.users.find((item) => item.id === user.id);
    assert.equal(updated.trafficGb, Math.round((user.trafficGb + 25) * 100) / 100);
    assert.equal(updated.totalGb, user.totalGb + 25);
    assert.equal(after.coupons.find((item) => item.code === '20OFF').used, coupon.used + 1);
    assert.equal(after.payments.length, before.payments.length + 1);

    // The admin panel reads the same record.
    const admin = setup({ storage }).store;
    admin.signInAs('admin');
    const payment = admin.load().payments.find((item) => item.id === result.payment.id);
    assert.equal(payment.email, user.email);
    assert.equal(payment.gb, 25);
});

test('declined and cancelled payments change nothing and keep coupon uses', () => {
    const { store } = asCustomer();
    const before = store.load();
    for (const outcome of ['failure', 'cancelled']) {
        const result = buy(store, 50, '20OFF', { outcome });
        assert.equal(result.ok, false);
        assert.equal(result.code, outcome === 'failure' ? 'declined' : 'cancelled');
    }
    assert.deepEqual(store.load(), before);
});

test('the same checkout cannot be paid twice', () => {
    const { store } = asCustomer();
    const price = store.quote(10, '');
    const order = { checkout: store.startCheckout().checkout, gb: 10, couponCode: '', expectedTotalCents: price.totalCents };
    assert.equal(store.completePurchase(order).ok, true);
    const traffic = store.currentUser().trafficGb;
    const second = store.completePurchase(order);
    assert.equal(second.ok, false);
    assert.equal(second.code, 'duplicate');
    assert.equal(store.currentUser().trafficGb, traffic);
});

test('a price change between quote and payment is rejected', () => {
    const { store, storage } = asCustomer();
    const price = store.quote(100, '20OFF');
    const admin = setup({ storage }).store;
    admin.signInAs('admin');
    const id = admin.load().coupons.find((item) => item.code === '20OFF').id;
    assert.ok(admin.updateCoupon(id, { code: '20OFF', discount: '10%', limit: 200 }).ok);

    store.signInAs('customer');
    const result = store.completePurchase({ checkout: store.startCheckout().checkout, gb: 100, couponCode: '20OFF', expectedTotalCents: price.totalCents });
    assert.equal(result.code, 'price-changed');
});

test('coupon limits are enforced at payment time', () => {
    const { store, storage } = asCustomer();
    const admin = setup({ storage }).store;
    admin.signInAs('admin');
    assert.ok(admin.addCoupon({ code: 'ONCE', discount: '50%', limit: 1 }).ok);

    store.signInAs('customer');
    assert.equal(buy(store, 5, 'ONCE').ok, true);
    const second = buy(store, 5, 'ONCE');
    assert.equal(second.ok, false);
    assert.equal(second.code, 'coupon-limit');
});

test('only signed-in customers can buy traffic', () => {
    const signedOut = setup().store;
    assert.equal(buy(signedOut, 5).code, 'signed-out');
    const forged = { id: 'co-forged-1', userId: demo.DEMO_CUSTOMER_ID, sessionId: 'abcdefgh12345678' };
    assert.equal(signedOut.completePurchase({ checkout: forged, gb: 5, couponCode: '', expectedTotalCents: 2125 }).code, 'signed-out');
    const admin = setup().store;
    admin.signInAs('admin');
    assert.equal(buy(admin, 5).code, 'forbidden');
    assert.equal(admin.completePurchase({ checkout: forged, gb: 5, couponCode: '', expectedTotalCents: 2125 }).code, 'session-changed');
    assert.equal(admin.completePurchase({ gb: 5, couponCode: '', expectedTotalCents: 2125 }).code, 'invalid-checkout');
});

test('a checkout stays with its customer when another tab switches accounts', () => {
    const storage = new MemoryStorage();
    const tabA = setup({ storage }).store;
    const tabB = setup({ storage }).store;
    tabA.signInAs('customer');
    const customer = tabA.currentUser();
    const price = tabA.quote(10, '20OFF');
    const { checkout } = tabA.startCheckout();
    assert.equal(checkout.userId, customer.id);
    assert.equal(tabA.isCurrentCheckout(checkout), true);

    // Another tab signs in as a different customer before the payment completes.
    assert.ok(tabB.register({ email: 'second.customer@example.com', password: 'password1', repeatPassword: 'password1' }).ok);
    assert.equal(tabA.isCurrentCheckout(checkout), false);
    const before = tabA.load();

    const result = tabA.completePurchase({ checkout, gb: 10, couponCode: '20OFF', expectedTotalCents: price.totalCents });
    assert.equal(result.ok, false);
    assert.equal(result.code, 'session-changed');
    // Neither customer is charged or credited and the coupon use is not spent.
    assert.deepEqual(tabA.load(), before);
    assert.equal(tabB.currentUser().trafficGb, 0);

    // A checkout started in the new session belongs to the new customer.
    const own = buy(tabB, 5);
    assert.equal(own.ok, true);
    assert.equal(own.payment.email, 'second.customer@example.com');
});

test('signing out, switching to the admin or signing in again ends a pending checkout', () => {
    const cases = [
        ['sign out', (other) => other.signOut(), 'signed-out'],
        ['admin demo', (other) => other.signInAs('admin'), 'session-changed'],
        ['customer demo again', (other) => other.signInAs('customer'), 'session-changed'],
        ['login form', (other) => other.login({ email: 'demo.customer@example.com', password: 'anything-8' }), 'session-changed'],
    ];
    for (const [label, change, code] of cases) {
        const storage = new MemoryStorage();
        const tab = setup({ storage }).store;
        const other = setup({ storage }).store;
        tab.signInAs('customer');
        const price = tab.quote(5, '');
        const { checkout } = tab.startCheckout();
        change(other);
        const before = tab.load();
        const result = tab.completePurchase({ checkout, gb: 5, couponCode: '', expectedTotalCents: price.totalCents });
        assert.equal(result.code, code, label);
        assert.deepEqual(tab.load(), before, label);
    }
});

test('a checkout from an earlier session cannot be reused after signing in again', () => {
    const { store } = asCustomer();
    const price = store.quote(5, '');
    const { checkout } = store.startCheckout();
    store.signOut();
    store.signInAs('customer');
    const result = store.completePurchase({ checkout, gb: 5, couponCode: '', expectedTotalCents: price.totalCents });
    assert.equal(result.code, 'session-changed');
});

test('purchases cannot push a balance past the limit that stored data accepts', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    const state = store.load();
    const customer = state.users.find((user) => user.id === demo.DEMO_CUSTOMER_ID);
    customer.totalGb = demo.LIMITS.balanceGb - 5;
    storage.setItem(demo.STATE_KEY, JSON.stringify(state));
    store.signInAs('customer');

    const before = store.load();
    assert.equal(buy(store, 10).code, 'balance-limit');
    assert.deepEqual(store.load(), before);
    assert.equal(buy(store, 5).ok, true);
    // The account is still valid on the next load instead of being dropped.
    const reloaded = setup({ storage }).store.load().users.find((user) => user.id === customer.id);
    assert.equal(reloaded.totalGb, demo.LIMITS.balanceGb);
});

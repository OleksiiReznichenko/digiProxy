const test = require('node:test');
const assert = require('node:assert/strict');
const { demo, MemoryStorage, START, setup } = require('./helpers.js');

test('initial demo data is internally consistent', () => {
    const { store } = setup();
    const state = store.load();
    const customers = state.users.filter((user) => user.role === 'customer');

    assert.ok(customers.length >= 10);
    assert.ok(state.users.some((user) => user.id === demo.DEMO_ADMIN_ID && user.role === 'admin'));
    for (const user of state.users) {
        assert.match(user.email, /@(?:[a-z0-9-]+\.)*(example\.(com|net|org)|[a-z0-9-]+\.example)$/, `${user.email} is a reserved example address`);
        assert.ok(user.trafficGb >= 0 && user.trafficGb <= user.totalGb, `${user.email} balance stays within purchases`);
        const purchased = state.payments.filter((payment) => payment.userId === user.id).reduce((sum, payment) => sum + payment.gb, 0);
        assert.equal(user.totalGb, purchased, `${user.email} total matches payment history`);
    }
    for (const payment of state.payments) {
        const price = demo.quote({ coupons: state.coupons.map((coupon) => ({ ...coupon, used: 0 })) }, payment.gb, payment.coupon);
        assert.equal(payment.amountCents, price.totalCents, `payment ${payment.id} amount follows the pricing rules`);
    }
    for (const coupon of state.coupons) {
        const uses = state.payments.filter((payment) => payment.coupon === coupon.code).length;
        assert.ok(coupon.used >= uses && coupon.used <= coupon.limit, `${coupon.code} usage is consistent`);
    }
    assert.equal(new Set(state.payments.map((payment) => payment.id)).size, state.payments.length);
    assert.equal(new Set(state.payments.map((payment) => payment.reference)).size, state.payments.length);
    assert.ok(state.nextIds.user > Math.max(...state.users.map((user) => user.id)));
    assert.ok(state.nextIds.payment > Math.max(...state.payments.map((payment) => payment.id)));
});

test('state persists between page loads', () => {
    const storage = new MemoryStorage();
    const first = setup({ storage });
    first.store.signInAs('admin');
    first.store.addCoupon({ code: 'PERSIST', discount: '15%', limit: 10 });

    const second = setup({ storage });
    assert.equal(second.store.currentUser().role, 'admin');
    assert.ok(second.store.load().coupons.some((coupon) => coupon.code === 'PERSIST'));
});

test('corrupted storage falls back to fresh demo data', () => {
    for (const raw of ['{not json', '[]', '{"version":2}', JSON.stringify({ version: 1, createdAt: START, users: [] })]) {
        const storage = new MemoryStorage();
        storage.setItem(demo.STATE_KEY, raw);
        const { store } = setup({ storage });
        const state = store.load();
        assert.ok(state.users.length > 5, `recovers from ${raw.slice(0, 20)}`);
        assert.doesNotThrow(() => JSON.parse(storage.getItem(demo.STATE_KEY)));
    }
});

test('malformed records are dropped instead of trusted', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    const state = store.load();
    state.users.push({ id: 'x', role: 'customer', email: 'bad' });
    state.users.push({ ...state.users[3], id: 5000 }); // duplicate email
    state.users[2].trafficGb = -10;
    state.coupons.push({ id: 99, code: 'free all', type: 'percent', value: 100, limit: 1, used: 0 });
    state.payments[0].amountCents += 1; // doesn't match the pricing rules
    state.announcements.push({ id: 77, title: '<b>x</b>', description: 'ok', start: '2026-02-30', end: '2026-03-01' });
    state.nextIds.user = 1;
    storage.setItem(demo.STATE_KEY, JSON.stringify(state));

    const restored = setup({ storage }).store.load();
    assert.equal(restored.users.length, state.users.length - 3);
    assert.ok(!restored.coupons.some((coupon) => coupon.id === 99));
    assert.equal(restored.payments.length, state.payments.length - 1);
    assert.ok(!restored.announcements.some((item) => item.id === 77));
    assert.ok(restored.nextIds.user > Math.max(...restored.users.map((user) => user.id)));
});

test('stored records need reserved example domains and unique identifiers', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    const state = store.load();
    state.users.push({ ...state.users[4], id: 6001, email: 'someone@gmail.com', proxyUsername: 'someone01' });
    state.users.push({ ...state.users[5], id: 6002, email: 'copy@example.com' }); // duplicate proxy username
    state.payments.push({ ...state.payments[0], id: 7001, checkoutId: 'co-real-email', reference: 'ZZZZZ1', email: 'buyer@gmail.com' });
    state.payments.push({ ...state.payments[1], id: 7002, checkoutId: 'co-same-reference' }); // duplicate reference
    state.nextIds.coupon = demo.LIMITS.id + 50;
    storage.setItem(demo.STATE_KEY, JSON.stringify(state));

    const restored = setup({ storage }).store.load();
    assert.ok(!restored.users.some((user) => user.id === 6001 || user.id === 6002));
    assert.ok(!restored.payments.some((payment) => payment.id === 7001 || payment.id === 7002));
    assert.ok(!JSON.stringify(restored).includes('gmail.com'));
    assert.equal(restored.nextIds.coupon, Math.max(...restored.coupons.map((coupon) => coupon.id)) + 1);
});

test('new records stop at the highest id that stored data accepts', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    const state = store.load();
    state.coupons[0].id = demo.LIMITS.id;
    storage.setItem(demo.STATE_KEY, JSON.stringify(state));
    store.signInAs('admin');

    const saved = storage.getItem(demo.STATE_KEY);
    const result = store.addCoupon({ code: 'LASTONE', discount: '10%', limit: 5 });
    assert.equal(result.code, 'id-limit');
    assert.equal(storage.getItem(demo.STATE_KEY), saved);
});

test('rejected changes leave the stored state untouched', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    store.signInAs('admin');
    const saved = storage.getItem(demo.STATE_KEY);
    const id = demo.DEMO_CUSTOMER_ID;
    const attempts = {
        'remove too much': store.adjustTraffic(id, -1000),
        'add too much at once': store.adjustTraffic(id, 1001),
        'real email': store.updateUser(id, { email: 'real.person@gmail.com', proxyUsername: 'demo42' }),
        'taken username': store.updateUser(id, { email: 'demo.customer@example.com', proxyUsername: 'admin01' }),
        'duplicate coupon': store.addCoupon({ code: '20OFF', discount: '10%', limit: 5 }),
        'limit below uses': store.updateCoupon(1, { code: '20OFF', discount: '10%', limit: 1 }),
        'end before start': store.addAnnouncement({ title: 'Sale', description: 'Text', start: '2026-08-10', end: '2026-08-01' }),
        'protected user': store.deleteUser(id),
    };
    for (const [label, result] of Object.entries(attempts)) assert.equal(result.ok, false, label);
    assert.equal(storage.getItem(demo.STATE_KEY), saved);
});

test('works without browser storage and keeps changes in memory', () => {
    const { store } = setup({ storage: null, sessionStorage: null });
    store.signInAs('customer');
    const before = store.currentUser().trafficGb;
    const price = store.quote(5, '');
    const result = store.completePurchase({ checkout: store.startCheckout().checkout, gb: 5, couponCode: '', expectedTotalCents: price.totalCents });
    assert.ok(result.ok);
    assert.equal(store.currentUser().trafficGb, before + 5);
});

test('a full storage rejects the change without applying it', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    store.signInAs('admin');
    storage.full = true;
    const result = store.addCoupon({ code: 'NOSPACE', discount: '10', limit: 5 });
    assert.equal(result.ok, false);
    assert.equal(result.code, 'storage');
    storage.full = false;
    assert.ok(!store.load().coupons.some((coupon) => coupon.code === 'NOSPACE'));
});

test('reset restores the seed data and signs out deleted accounts', () => {
    const { store } = setup();
    store.register({ email: 'new.user@example.com', password: 'longenough', repeatPassword: 'longenough' });
    assert.equal(store.currentUser().email, 'new.user@example.com');
    store.reset();
    assert.equal(store.currentUser(), null);
    assert.ok(!store.load().users.some((user) => user.email === 'new.user@example.com'));
});

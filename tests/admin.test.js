const test = require('node:test');
const assert = require('node:assert/strict');
const { demo, MemoryStorage, setup, asAdmin, START } = require('./helpers.js');

const customer = (store, email = 'jordan.lee@example.com') => store.load().users.find((user) => user.email === email);

test('admins add and remove traffic without going below zero', () => {
    const { store } = asAdmin();
    const user = customer(store);

    let result = store.adjustTraffic(user.id, 20);
    assert.equal(result.ok, true);
    assert.equal(result.user.trafficGb, user.trafficGb + 20);
    assert.equal(result.user.totalGb, user.totalGb + 20);

    const tooMuch = store.adjustTraffic(user.id, -(result.user.trafficGb + 1));
    assert.equal(tooMuch.code, 'negative-balance');
    assert.equal(customer(store).trafficGb, result.user.trafficGb);

    result = store.adjustTraffic(user.id, -result.user.trafficGb);
    assert.equal(result.ok, true);
    assert.equal(result.user.trafficGb, 0);

    for (const bad of [0, NaN, 1001, 1.234, '5']) assert.equal(store.adjustTraffic(user.id, bad).ok, false);
});

test('admin top-ups cannot push a balance past the limit that stored data accepts', () => {
    const storage = new MemoryStorage();
    const { store } = setup({ storage });
    const state = store.load();
    state.users.find((user) => user.id === demo.DEMO_CUSTOMER_ID).totalGb = demo.LIMITS.balanceGb - 500;
    storage.setItem(demo.STATE_KEY, JSON.stringify(state));
    store.signInAs('admin');

    const saved = storage.getItem(demo.STATE_KEY);
    const result = store.adjustTraffic(demo.DEMO_CUSTOMER_ID, 1000);
    assert.equal(result.code, 'balance-limit');
    assert.equal(result.field, 'amount');
    assert.equal(storage.getItem(demo.STATE_KEY), saved);
    assert.equal(store.adjustTraffic(demo.DEMO_CUSTOMER_ID, 500).ok, true);
    assert.ok(setup({ storage }).store.load().users.some((user) => user.id === demo.DEMO_CUSTOMER_ID && user.totalGb === demo.LIMITS.balanceGb));
});

test('user edits are validated and never store passwords', () => {
    const { store, storage } = asAdmin();
    const user = customer(store);

    assert.equal(store.updateUser(user.id, { email: 'someone@gmail.com', proxyUsername: 'jlee03' }).field, 'email');
    assert.equal(store.updateUser(user.id, { email: 'priya.shah@example.net', proxyUsername: 'jlee03' }).field, 'email');
    assert.equal(store.updateUser(user.id, { email: user.email, proxyUsername: 'Bad Name!' }).field, 'username');
    assert.equal(store.updateUser(user.id, { email: user.email, proxyUsername: 'pshah07' }).field, 'username');
    assert.equal(store.updateUser(user.id, { email: user.email, proxyUsername: 'jlee03', password: 'short' }).field, 'password');

    const result = store.updateUser(user.id, { email: ' Jordan.New@Example.com ', proxyUsername: 'jordan_new', password: 'SecretPassword123' });
    assert.equal(result.ok, true);
    assert.equal(result.user.email, 'jordan.new@example.com');
    assert.equal(result.passwordChanged, true);
    assert.ok(![...storage.items.values()].some((value) => value.includes('SecretPassword123')));
});

test('the main demo account is protected and other users can be removed', () => {
    const { store } = asAdmin();
    assert.equal(store.deleteUser(demo.DEMO_CUSTOMER_ID).code, 'protected');
    const user = customer(store, 'mia.walsh@example.com');
    assert.equal(store.deleteUser(user.id).ok, true);
    assert.equal(customer(store, 'mia.walsh@example.com'), undefined);
    assert.equal(store.deleteUser(user.id).code, 'not-found');
});

test('coupons are validated, unique and keep their usage', () => {
    const { store } = asAdmin();
    assert.equal(store.addCoupon({ code: 'ab', discount: '10', limit: 5 }).field, 'code');
    assert.equal(store.addCoupon({ code: '20off', discount: '10', limit: 5 }).code, 'duplicate');
    assert.equal(store.addCoupon({ code: 'NEW10', discount: '0', limit: 5 }).field, 'discount');
    assert.equal(store.addCoupon({ code: 'NEW10', discount: '10', limit: 0 }).field, 'limit');
    assert.equal(store.addCoupon({ code: 'NEW10', discount: '10', limit: '2.5' }).field, 'limit');

    const added = store.addCoupon({ code: 'new10', discount: '$7.50', limit: '40' });
    assert.equal(added.ok, true);
    assert.deepEqual({ ...added.coupon, id: 0 }, { id: 0, code: 'NEW10', type: 'flat', value: 750, limit: 40, used: 0 });

    const used = store.load().coupons.find((coupon) => coupon.code === '20OFF');
    assert.equal(store.updateCoupon(used.id, { code: '20OFF', discount: '20', limit: used.used - 1 }).field, 'limit');
    assert.equal(store.updateCoupon(used.id, { code: 'NEW10', discount: '20', limit: 500 }).code, 'duplicate');
    const renamed = store.updateCoupon(used.id, { code: 'TWENTY', discount: '20%', limit: 500 });
    assert.equal(renamed.coupon.used, used.used);

    assert.equal(store.deleteCoupon(added.coupon.id).ok, true);
    assert.equal(store.quote(10, 'NEW10').code, 'coupon-not-found');
});

test('announcement dates are validated', () => {
    const { store } = asAdmin();
    const valid = { title: 'Weekend sale', description: '10% off', start: '2026-08-01', end: '2026-08-10' };
    assert.equal(store.addAnnouncement({ ...valid, title: ' ' }).field, 'title');
    assert.equal(store.addAnnouncement({ ...valid, description: '' }).field, 'description');
    assert.equal(store.addAnnouncement({ ...valid, start: '2026-02-30' }).field, 'start');
    assert.equal(store.addAnnouncement({ ...valid, end: 'tomorrow' }).field, 'end');
    assert.equal(store.addAnnouncement({ ...valid, end: '2026-07-31' }).field, 'end');
    assert.equal(store.addAnnouncement({ ...valid, image: 'javascript:alert(1)' }).field, 'image');
    assert.equal(store.addAnnouncement({ ...valid, end: '2026-08-01', start: '2026-08-01' }).ok, true);
});

test('only announcements within their period are active', () => {
    const { store, clock } = asAdmin();
    const today = demo.toDateKey(START);
    const titles = () => store.activeAnnouncements().map((item) => item.title);

    assert.deepEqual(titles(), ['Flash sale', 'Welcome bonus']);
    const added = store.addAnnouncement({ title: 'Starts today', description: 'Text', start: today, end: today });
    assert.equal(titles()[0], 'Starts today');

    clock.time = START + demo.DAY;
    assert.ok(!titles().includes('Starts today'));
    assert.equal(store.announcementStatus(added.announcement), 'ended');

    clock.time = START + 6 * demo.DAY;
    assert.ok(titles().includes('SOCKS5 update'));

    const edited = store.updateAnnouncement(added.announcement.id, { title: 'Moved', description: 'Text', start: demo.toDateKey(clock.time), end: demo.toDateKey(clock.time) });
    assert.equal(edited.ok, true);
    assert.ok(titles().includes('Moved'));
    assert.equal(store.deleteAnnouncement(added.announcement.id).ok, true);
    assert.ok(!titles().includes('Moved'));
});

test('admin actions require the admin account', () => {
    const { store } = setup();
    store.signInAs('customer');
    assert.equal(store.addCoupon({ code: 'HACK', discount: '90', limit: 1 }).code, 'forbidden');
    assert.equal(store.adjustTraffic(demo.DEMO_CUSTOMER_ID, 500).code, 'forbidden');
});

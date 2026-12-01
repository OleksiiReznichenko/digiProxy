const test = require('node:test');
const assert = require('node:assert/strict');
const { demo, setup, asCustomer, asAdmin } = require('./helpers.js');

test('price is $4.25 per GB for every available amount', () => {
    const { store } = setup();
    for (const gb of demo.TRAFFIC_OPTIONS) {
        const price = store.quote(gb, '');
        assert.equal(price.ok, true);
        assert.equal(price.subtotalCents, gb * 425);
        assert.equal(price.totalCents, gb * 425);
    }
    assert.equal(demo.formatMoney(store.quote(100, '').totalCents), '425.00');
    assert.equal(demo.formatMoney(store.quote(500, '').totalCents), '2,125.00');
});

test('amounts outside the plan list are rejected', () => {
    const { store } = setup();
    for (const gb of [0, -5, 2, 1.5, 1000, NaN, '10']) assert.equal(store.quote(gb, '').ok, false);
});

test('percentage and flat coupons are applied in cents', () => {
    const { store } = setup();
    const percent = store.quote(25, '20off');
    assert.equal(percent.coupon.code, '20OFF');
    assert.equal(percent.discountCents, 2125);
    assert.equal(percent.totalCents, 8500);

    const rounded = store.quote(1, 'WELCOME10'); // 10% of $4.25 rounds to 43 cents
    assert.equal(rounded.discountCents, 43);
    assert.equal(rounded.totalCents, 382);

    const flat = store.quote(5, ' save5 ');
    assert.equal(flat.discountCents, 500);
    assert.equal(flat.totalCents, 1625);
});

test('invalid coupons explain why and keep the full price', () => {
    const { store } = setup();
    const missing = store.quote(10, 'NOPE');
    assert.equal(missing.ok, false);
    assert.equal(missing.code, 'coupon-not-found');
    assert.equal(missing.totalCents, 4250);

    assert.equal(store.quote(10, 'SUMMER25').code, 'coupon-limit');
    assert.equal(store.quote(1, 'SAVE5').code, 'coupon-minimum');

    const cleared = store.quote(10, '');
    assert.equal(cleared.ok, true);
    assert.equal(cleared.totalCents, 4250);
});

test('coupons created in the admin panel change customer prices', () => {
    const storage = asAdmin().storage;
    const admin = setup({ storage });
    admin.store.signInAs('admin');
    assert.ok(admin.store.addCoupon({ code: 'TEAM30', discount: '30%', limit: 3 }).ok);

    const customer = setup({ storage });
    customer.store.signInAs('customer');
    assert.equal(customer.store.quote(100, 'team30').totalCents, 29750);
});

test('discount input accepts percentages and flat amounts', () => {
    assert.deepEqual(demo.parseDiscount('15'), { ok: true, type: 'percent', value: 15 });
    assert.deepEqual(demo.parseDiscount('15 %'), { ok: true, type: 'percent', value: 15 });
    assert.deepEqual(demo.parseDiscount('$5'), { ok: true, type: 'flat', value: 500 });
    assert.deepEqual(demo.parseDiscount('7.50$'), { ok: true, type: 'flat', value: 750 });
    for (const bad of ['', '0', '95%', '12.5%', '$0.10', 'ten', '-5']) assert.equal(demo.parseDiscount(bad).ok, false, bad);
});

test('customers see the same quote in every tab', () => {
    const { storage, store } = asCustomer();
    const other = setup({ storage }).store;
    assert.deepEqual(other.quote(50, '20OFF'), store.quote(50, '20OFF'));
});

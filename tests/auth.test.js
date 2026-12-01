const test = require('node:test');
const assert = require('node:assert/strict');
const { demo, MemoryStorage, setup, START } = require('./helpers.js');

test('demo buttons sign in as the customer or the admin', () => {
    const { store } = setup();
    assert.equal(store.currentUser(), null);
    assert.equal(store.signInAs('customer').user.id, demo.DEMO_CUSTOMER_ID);
    assert.equal(store.currentUser().role, 'customer');
    assert.equal(store.signInAs('admin').user.role, 'admin');
    store.signOut();
    assert.equal(store.currentUser(), null);
});

test('login validates the form and only knows demo accounts', () => {
    const { store } = setup();
    assert.equal(store.login({ email: 'not-an-email', password: 'whatever1' }).field, 'email');
    assert.equal(store.login({ email: 'demo.customer@example.com', password: 'short' }).field, 'password');
    assert.equal(store.login({ email: 'someone@gmail.com', password: 'whatever1' }).code, 'unknown-account');
    const result = store.login({ email: ' Demo.Customer@Example.com ', password: 'anything-8' });
    assert.equal(result.ok, true);
    assert.equal(store.currentUser().id, demo.DEMO_CUSTOMER_ID);
});

test('registration validates input and stores no passwords or real emails', () => {
    const { store, storage, sessionStorage } = setup();
    assert.equal(store.register({ email: 'person@gmail.com', password: 'password1', repeatPassword: 'password1' }).field, 'email');
    assert.equal(store.register({ email: 'new@example.com', password: 'short', repeatPassword: 'short' }).field, 'password');
    assert.equal(store.register({ email: 'new@example.com', password: 'password1', repeatPassword: 'password2' }).field, 'repeatPassword');
    assert.equal(store.register({ email: 'demo.customer@example.com', password: 'password1', repeatPassword: 'password1' }).code, 'exists');

    const result = store.register({ email: 'New.Person@Example.com', password: 'Unique-Pass-42', repeatPassword: 'Unique-Pass-42' });
    assert.equal(result.ok, true);
    assert.equal(result.user.trafficGb, 0);
    assert.match(result.user.proxyUsername, /^[a-z0-9_]{3,24}$/);
    assert.equal(store.currentUser().email, 'new.person@example.com');
    const everything = [...storage.items.values(), ...sessionStorage.items.values()].join('\n');
    assert.ok(!everything.includes('Unique-Pass-42'));
});

test('password recovery uses a demo code and never stores the new password', () => {
    const { store, storage, sessionStorage, clock } = setup();
    assert.equal(store.verifyRecoveryCode('123456').code, 'expired');

    const started = store.startRecovery('demo.customer@example.com');
    assert.equal(started.ok, true);
    assert.match(started.code, /^\d{6}$/);
    assert.equal(started.email, 'd***@example.com');
    assert.ok(!sessionStorage.getItem(demo.RECOVERY_KEY).includes('demo.customer'));

    assert.equal(store.completeRecovery({ password: 'NewPassword1', repeatPassword: 'NewPassword1' }).code, 'expired');
    assert.equal(store.verifyRecoveryCode('12ab').field, 'code');
    const wrong = started.code === '111111' ? '222222' : '111111';
    assert.match(store.verifyRecoveryCode(wrong).error, /4 attempts left/);
    assert.equal(store.verifyRecoveryCode(started.code.replace(/(\d{3})/, '$1 ')).ok, true);

    assert.equal(store.completeRecovery({ password: 'NewPassword1', repeatPassword: 'Different1' }).field, 'repeatPassword');
    assert.equal(store.completeRecovery({ password: 'NewPassword1', repeatPassword: 'NewPassword1' }).ok, true);
    assert.equal(store.getRecovery(), null);
    const everything = [...storage.items.values(), ...sessionStorage.items.values()].join('\n');
    assert.ok(!everything.includes('NewPassword1'));

    // Only the time of the change is recorded on the account.
    const account = store.load().users.find((user) => user.email === 'demo.customer@example.com');
    assert.equal(account.passwordUpdatedAt, clock.time);

    // Codes expire and too many wrong attempts end the flow.
    store.startRecovery('demo.customer@example.com');
    clock.time = START + 16 * 60 * 1000;
    assert.equal(store.getRecovery(), null);
    const again = store.startRecovery('admin@digiproxy.example');
    assert.equal(again.ok, true);
    const bad = again.code === '111111' ? '222222' : '111111';
    for (let attempt = 1; attempt < 5; attempt++) store.verifyRecoveryCode(bad);
    assert.equal(store.verifyRecoveryCode(bad).code, 'expired');
    assert.equal(store.verifyRecoveryCode(again.code).code, 'expired');
});


test('password recovery only starts for existing demo accounts', () => {
    const { store, sessionStorage } = setup();
    const realDomain = store.startRecovery('person@gmail.com');
    assert.equal(realDomain.field, 'email');
    assert.match(realDomain.error, /example\.com/);
    assert.equal(store.startRecovery('not-an-email').field, 'email');
    const unknown = store.startRecovery('nobody@example.com');
    assert.equal(unknown.code, 'unknown-account');
    assert.equal(unknown.field, 'email');
    assert.equal(sessionStorage.getItem(demo.RECOVERY_KEY), null);
    assert.equal(store.getRecovery(), null);
});

test('recovery fails cleanly when the account is removed before the new password is set', () => {
    const storage = new MemoryStorage();
    const visitor = setup({ storage }).store;
    const admin = setup({ storage }).store;
    admin.signInAs('admin');
    const target = admin.load().users.find((user) => user.role === 'customer' && !user.protected);

    const started = visitor.startRecovery(target.email);
    assert.equal(started.ok, true);
    assert.equal(visitor.verifyRecoveryCode(started.code).ok, true);
    assert.equal(admin.deleteUser(target.id).ok, true);

    const saved = storage.getItem(demo.STATE_KEY);
    const result = visitor.completeRecovery({ password: 'NewPassword1', repeatPassword: 'NewPassword1' });
    assert.equal(result.code, 'not-found');
    assert.equal(storage.getItem(demo.STATE_KEY), saved);
    assert.equal(visitor.getRecovery(), null);
});

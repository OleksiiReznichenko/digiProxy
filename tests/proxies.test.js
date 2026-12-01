const test = require('node:test');
const assert = require('node:assert/strict');
const { demo, setup, asCustomer } = require('./helpers.js');

const settings = { protocol: 'http', rotation: 'sticky', lifetime: { unit: 'hour', value: 2 }, count: 150 };

test('proxy settings are validated', () => {
    const { store } = asCustomer();
    const invalid = [
        { ...settings, protocol: 'ftp' },
        { ...settings, rotation: 'random' },
        { ...settings, lifetime: { unit: 'hour', value: 25 } },
        { ...settings, lifetime: { unit: 'min', value: 0 } },
        { ...settings, lifetime: { unit: 'day', value: 1 } },
        { ...settings, count: 99 },
        { ...settings, count: 1001 },
        { ...settings, count: 150.5 },
    ];
    for (const item of invalid) assert.equal(store.generateProxies(item).ok, false, JSON.stringify(item));
});

test('generated entries are illustrative, persistent and match the settings', () => {
    const { store, storage } = asCustomer();
    const result = store.generateProxies(settings);
    assert.equal(result.ok, true);
    assert.equal(result.entries.length, 150);
    assert.equal(new Set(result.entries).size, 150);
    for (const entry of result.entries) {
        assert.match(entry, /^203\.0\.113\.10:8000:demo42-[a-z2-9]{6}:demo-[a-z2-9]{4}$/);
    }

    // Reloading the page rebuilds exactly the same list from the stored seed.
    const reloaded = setup({ storage }).store.proxyList();
    assert.deepEqual(reloaded.entries, result.entries);
    assert.match(reloaded.text, /^# Digi Proxy portfolio demo/);
    assert.match(reloaded.text, /sticky sessions \(2 hours\), 150 entries/);

    const rotating = store.generateProxies({ ...settings, protocol: 'socks5', rotation: 'rotating', count: 100 });
    assert.equal(rotating.entries[0].split(':')[1], '20001');
    assert.equal(rotating.entries[99].split(':')[1], '20100');
});

test('generating proxies requires traffic', () => {
    const { store } = setup();
    store.register({ email: 'empty@example.com', password: 'password1', repeatPassword: 'password1' });
    const result = store.generateProxies(settings);
    assert.equal(result.code, 'no-traffic');
    assert.equal(store.proxyList(), null);
});

test('documentation IPs and demo credentials only', () => {
    const entries = demo.buildProxyEntries('someone', { ...settings, seed: 7 });
    assert.ok(entries.every((entry) => entry.startsWith('203.0.113.') && entry.endsWith(entries[0].split(':')[3])));
    assert.equal(demo.lifetimeLabel({ unit: 'sec', value: 1 }), '1 second');
    assert.equal(demo.lifetimeLabel({ unit: 'min', value: 45 }), '45 minutes');
});

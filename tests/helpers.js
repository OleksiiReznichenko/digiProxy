// Shared setup for the demo service tests: an in-memory Storage, a fixed clock
// and a deterministic random source.
const demo = require('../shared/js/demo/service.js');

class MemoryStorage {
    constructor() {
        this.items = new Map();
    }

    getItem(key) {
        return this.items.has(key) ? this.items.get(key) : null;
    }

    setItem(key, value) {
        if (this.full) throw new Error('QuotaExceededError');
        this.items.set(key, String(value));
    }

    removeItem(key) {
        this.items.delete(key);
    }
}

// 3 August 2026, 12:00 local time.
const START = new Date(2026, 7, 3, 12, 0, 0).getTime();

const sequence = (seed = 1) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
};

// Each store gets its own deterministic random sequence, like separate browser
// tabs, so two stores sharing one storage never create the same session id.
let stores = 0;

const setup = ({ storage = new MemoryStorage(), sessionStorage = new MemoryStorage(), time = START } = {}) => {
    const clock = { time };
    stores += 1;
    const store = demo.createStore({ storage, sessionStorage, now: () => clock.time, random: sequence(42 + stores * 104729) });
    return { store, storage, sessionStorage, clock };
};

const asCustomer = (options) => {
    const context = setup(options);
    context.store.signInAs('customer');
    return context;
};

const asAdmin = (options) => {
    const context = setup(options);
    context.store.signInAs('admin');
    return context;
};

module.exports = { demo, MemoryStorage, START, setup, asCustomer, asAdmin };

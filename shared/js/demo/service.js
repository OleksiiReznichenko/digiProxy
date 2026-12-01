///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DEMO SERVICE
// Replaces the unavailable Digi Proxy backend with a local simulation shared by
// every page: demo sessions, traffic balances, purchases, coupons,
// announcements and illustrative proxy lists. State lives in localStorage, is
// validated on every read and is written in one step, so a failed or rejected
// action never leaves half-applied changes. This is a portfolio demo, not real
// authentication or payment processing.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./data.js') : root.DigiProxyData);
    if (isNode) module.exports = api;
    else root.DigiProxyDemo = api;
})(typeof self !== 'undefined' ? self : this, function (data) {
    const STATE_KEY = 'digiproxy-demo-state-v1';
    const SESSION_KEY = 'digiproxy-demo-session-v1';
    const RECOVERY_KEY = 'digiproxy-demo-recovery';

    const { PRICE_PER_GB_CENTS, TRAFFIC_OPTIONS, DEMO_CUSTOMER_ID, DEMO_ADMIN_ID, DAY, toDateKey } = data;

    const LIMITS = {
        percent: [1, 90],
        flatCents: [50, 50000],
        couponLimit: [1, 100000],
        adjustGb: 1000,
        // Highest balance and record id that persisted state accepts. Changes
        // that would go past them are rejected instead of being dropped on the
        // next load.
        balanceGb: 1000000,
        id: 1000000000,
        title: 30,
        description: 120,
        imageChars: 300000,
        lifetime: { hour: 24, min: 60, sec: 60 },
        count: [100, 1000],
        recoveryAttempts: 5,
        recoveryMinutes: 15,
    };

    const PAGES = {
        home: 'index.html',
        login: 'pages/login/index.html',
        dashboard: 'pages/dashboard/index.html',
        proxies: 'pages/dashboard/proxies/index.html',
        menu: 'pages/navigationMenu/index.html',
        users: 'pages/adminDashboard/users/index.html',
        payments: 'pages/adminDashboard/payments/index.html',
        coupons: 'pages/adminDashboard/coupons/index.html',
        announcements: 'pages/adminDashboard/announcements/index.html',
        paymentError: 'pages/paymentError/index.html',
    };
    const ADMIN_PAGES = ['users', 'payments', 'coupons', 'announcements'];

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // FORMATTING
    const round2 = (value) => Math.round(value * 100) / 100;
    const pad = (value) => String(value).padStart(2, '0');

    const formatMoney = (cents) => {
        const [whole, fraction] = (Math.abs(cents) / 100).toFixed(2).split('.');
        return `${cents < 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${fraction}`;
    };

    const formatGb = (gb) => String(round2(gb));

    const formatDate = (time) => {
        const date = new Date(time);
        return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
    };

    const formatDateKey = (key) => {
        const [year, month, day] = key.split('-');
        return `${day}.${month}.${year}`;
    };

    const formatDiscount = (coupon) => (coupon.type === 'percent' ? `${coupon.value}%` : `$${formatMoney(coupon.value)}`);

    const maskEmail = (email) => {
        const [name, domain] = email.split('@');
        return `${name.slice(0, 1)}***@${domain}`;
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // VALIDATION
    const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
    // Only reserved example domains are accepted for demo accounts, so no real
    // address is ever stored in the browser.
    const RESERVED_DOMAIN = /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|net|org)|[a-z0-9-]+\.(?:example|test))$/;
    const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
    const COUPON_PATTERN = /^[A-Z0-9]{3,16}$/;
    const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
    const IMAGE_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

    const fail = (error, field = null, code = null) => ({ ok: false, error, field, code });

    const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();

    const emailError = (value) => {
        if (!value) return 'Enter an email address.';
        if (value.length > 254 || !EMAIL_PATTERN.test(value)) return 'Enter a valid email address.';
        if (!RESERVED_DOMAIN.test(value)) return 'Use an example.com address. This demo doesn’t store real emails.';
        return '';
    };

    const passwordError = (value) => {
        const password = String(value ?? '');
        if (password.length < 8) return 'Use at least 8 characters.';
        if (password.length > 64) return 'Use 64 characters or fewer.';
        return '';
    };

    const normalizeCouponCode = (value) => String(value ?? '').trim().toUpperCase();

    const isDateKey = (value) => {
        if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) return false;
        const [year, month, day] = value.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    };

    // Accepts "15", "15%", "$5" or "5$" (or 5.50) from the coupon form.
    const parseDiscount = (input) => {
        const text = String(input ?? '').trim().replace(/\s+/g, '');
        if (!text) return fail('Enter a discount, for example 15% or $5.', 'discount');
        const flat = text.match(/^\$(\d+(?:\.\d{1,2})?)$|^(\d+(?:\.\d{1,2})?)\$$/);
        if (flat) {
            const cents = Math.round(Number(flat[1] ?? flat[2]) * 100);
            const [min, max] = LIMITS.flatCents;
            if (cents < min || cents > max) return fail(`Flat discounts must be between $${formatMoney(min)} and $${formatMoney(max)}.`, 'discount');
            return { ok: true, type: 'flat', value: cents };
        }
        const percent = text.match(/^(\d+)%?$/);
        if (percent) {
            const value = Number(percent[1]);
            const [min, max] = LIMITS.percent;
            if (value < min || value > max) return fail(`Percentage discounts must be between ${min}% and ${max}%.`, 'discount');
            return { ok: true, type: 'percent', value };
        }
        return fail('Use a whole percentage like 15% or an amount like $5.', 'discount');
    };

    const isInteger = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
    const isId = (value) => isInteger(value, 1, LIMITS.id);
    const isAmount = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= LIMITS.balanceGb;
    const CHECKOUT_PATTERN = /^[a-z0-9-]{6,64}$/i;
    const SESSION_ID_PATTERN = /^[a-z0-9]{8,32}$/;
    const isTime = (value) => Number.isFinite(value) && value > Date.UTC(2015, 0, 1) && value < Date.UTC(2100, 0, 1);
    const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
    const clone = (value) => JSON.parse(JSON.stringify(value));

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // STATE VALIDATION
    // Restores the persisted state, dropping records that are malformed or
    // inconsistent instead of trusting them. Returns null when the state can't
    // be used at all, which makes the store fall back to fresh demo data.
    const uniqueBy = (items, key) => {
        const seen = new Set();
        return items.filter((item) => {
            const value = key(item);
            if (seen.has(value)) return false;
            seen.add(value);
            return true;
        });
    };

    const parseUser = (user) => {
        if (!isObject(user) || !isId(user.id)) return null;
        if (user.role !== 'customer' && user.role !== 'admin') return null;
        const email = normalizeEmail(user.email);
        // The same rules as registration, so stored data can't hold real addresses.
        if (emailError(email) || typeof user.proxyUsername !== 'string' || !USERNAME_PATTERN.test(user.proxyUsername)) return null;
        if (!isAmount(user.trafficGb) || !isAmount(user.totalGb) || !isTime(user.lastLogin) || !isTime(user.createdAt)) return null;
        const trafficGb = round2(user.trafficGb);
        return {
            id: user.id,
            role: user.role,
            email,
            proxyUsername: user.proxyUsername,
            trafficGb,
            totalGb: Math.max(round2(user.totalGb), trafficGb),
            lastLogin: user.lastLogin,
            createdAt: user.createdAt,
            protected: user.protected === true,
            ...(isTime(user.passwordUpdatedAt) ? { passwordUpdatedAt: user.passwordUpdatedAt } : {}),
        };
    };

    const parsePayment = (payment) => {
        if (!isObject(payment) || !isId(payment.id) || !isId(payment.userId)) return null;
        if (!TRAFFIC_OPTIONS.includes(payment.gb) || typeof payment.reference !== 'string' || !/^[A-Z0-9]{6}$/.test(payment.reference)) return null;
        if (typeof payment.checkoutId !== 'string' || !CHECKOUT_PATTERN.test(payment.checkoutId)) return null;
        const { subtotalCents, discountCents, amountCents } = payment;
        if (![subtotalCents, discountCents, amountCents].every((value) => isInteger(value, 0, 1e8))) return null;
        if (subtotalCents !== payment.gb * PRICE_PER_GB_CENTS || amountCents !== subtotalCents - discountCents) return null;
        const email = normalizeEmail(payment.email);
        if (emailError(email) || !isTime(payment.date)) return null;
        const coupon = payment.coupon == null ? null : normalizeCouponCode(payment.coupon);
        if (coupon !== null && !COUPON_PATTERN.test(coupon)) return null;
        return {
            id: payment.id,
            reference: payment.reference,
            userId: payment.userId,
            email,
            gb: payment.gb,
            subtotalCents,
            discountCents,
            amountCents,
            coupon,
            date: payment.date,
            checkoutId: payment.checkoutId,
        };
    };

    const parseCoupon = (coupon) => {
        if (!isObject(coupon) || !isId(coupon.id) || !COUPON_PATTERN.test(coupon.code)) return null;
        const valid = coupon.type === 'percent'
            ? isInteger(coupon.value, ...LIMITS.percent)
            : coupon.type === 'flat' && isInteger(coupon.value, ...LIMITS.flatCents);
        if (!valid || !isInteger(coupon.limit, ...LIMITS.couponLimit) || !isInteger(coupon.used, 0, coupon.limit)) return null;
        return { id: coupon.id, code: coupon.code, type: coupon.type, value: coupon.value, limit: coupon.limit, used: coupon.used };
    };

    const parseAnnouncement = (item) => {
        if (!isObject(item) || !isId(item.id)) return null;
        if (typeof item.title !== 'string' || typeof item.description !== 'string') return null;
        const title = item.title.trim();
        const description = item.description.trim();
        if (!title || title.length > LIMITS.title || !description || description.length > LIMITS.description) return null;
        if (!isDateKey(item.start) || !isDateKey(item.end) || item.end < item.start) return null;
        const image = typeof item.image === 'string' && item.image.length <= LIMITS.imageChars && IMAGE_PATTERN.test(item.image) ? item.image : null;
        return { id: item.id, title, description, start: item.start, end: item.end, image };
    };

    const parseProxySettings = (settings) => {
        if (!isObject(settings)) return null;
        const { protocol, rotation, lifetime, count } = settings;
        if (protocol !== 'http' && protocol !== 'socks5') return null;
        if (rotation !== 'sticky' && rotation !== 'rotating') return null;
        if (!isObject(lifetime) || !Object.prototype.hasOwnProperty.call(LIMITS.lifetime, lifetime.unit)) return null;
        if (!isInteger(lifetime.value, 1, LIMITS.lifetime[lifetime.unit]) || !isInteger(count, ...LIMITS.count)) return null;
        return { protocol, rotation, lifetime: { unit: lifetime.unit, value: lifetime.value }, count };
    };

    const parseState = (raw) => {
        let parsed;
        try {
            parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch {
            return null;
        }
        if (!isObject(parsed) || parsed.version !== 1 || !isTime(parsed.createdAt)) return null;
        const list = (value) => (Array.isArray(value) ? value : []);

        const users = [(user) => user.id, (user) => user.email, (user) => user.proxyUsername]
            .reduce((items, key) => uniqueBy(items, key), list(parsed.users).map(parseUser).filter(Boolean));
        const admin = users.find((user) => user.id === DEMO_ADMIN_ID);
        const customer = users.find((user) => user.id === DEMO_CUSTOMER_ID);
        if (!admin || admin.role !== 'admin' || !customer || customer.role !== 'customer') return null;
        admin.protected = true;
        customer.protected = true;

        const payments = [(item) => item.id, (item) => item.checkoutId, (item) => item.reference]
            .reduce((items, key) => uniqueBy(items, key), list(parsed.payments).map(parsePayment).filter(Boolean));
        const coupons = uniqueBy(uniqueBy(list(parsed.coupons).map(parseCoupon).filter(Boolean), (item) => item.id), (item) => item.code);
        const announcements = uniqueBy(list(parsed.announcements).map(parseAnnouncement).filter(Boolean), (item) => item.id);

        const proxyLists = {};
        if (isObject(parsed.proxyLists)) {
            for (const [key, value] of Object.entries(parsed.proxyLists)) {
                const settings = parseProxySettings(value);
                if (settings && users.some((user) => String(user.id) === key) && isInteger(value.seed, 0, 2 ** 32 - 1) && isTime(value.generatedAt)) {
                    proxyLists[key] = { ...settings, seed: value.seed, generatedAt: value.generatedAt };
                }
            }
        }

        const nextId = (items, stored) => {
            const max = items.reduce((highest, item) => Math.max(highest, item.id), 0);
            return isInteger(stored, max + 1, LIMITS.id) ? stored : max + 1;
        };
        const ids = isObject(parsed.nextIds) ? parsed.nextIds : {};

        return {
            version: 1,
            createdAt: parsed.createdAt,
            nextIds: {
                user: nextId(users, ids.user),
                payment: nextId(payments, ids.payment),
                coupon: nextId(coupons, ids.coupon),
                announcement: nextId(announcements, ids.announcement),
            },
            users,
            payments,
            coupons,
            announcements,
            proxyLists,
        };
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // PRICING
    // All amounts are integer cents, so totals never pick up floating point errors.
    const findCoupon = (state, code) => state.coupons.find((coupon) => coupon.code === normalizeCouponCode(code)) || null;

    const checkCoupon = (state, code, subtotalCents) => {
        const normalized = normalizeCouponCode(code);
        if (!normalized) return { ok: true, coupon: null };
        const coupon = findCoupon(state, normalized);
        if (!coupon) return fail('Coupon not found', 'coupon', 'coupon-not-found');
        if (coupon.used >= coupon.limit) return fail('Coupon limit reached', 'coupon', 'coupon-limit');
        if (coupon.type === 'flat' && subtotalCents !== undefined && coupon.value >= subtotalCents) {
            return fail(`Orders over $${formatMoney(coupon.value)} only`, 'coupon', 'coupon-minimum');
        }
        return { ok: true, coupon };
    };

    const quote = (state, gb, couponCode) => {
        if (!TRAFFIC_OPTIONS.includes(gb)) return fail('Choose one of the available traffic amounts.', 'gb', 'invalid-amount');
        const subtotalCents = gb * PRICE_PER_GB_CENTS;
        const check = checkCoupon(state, couponCode, subtotalCents);
        if (!check.ok) return { ...check, gb, subtotalCents, discountCents: 0, totalCents: subtotalCents };
        const { coupon } = check;
        const discountCents = !coupon ? 0 : coupon.type === 'percent' ? Math.round(subtotalCents * coupon.value / 100) : coupon.value;
        return { ok: true, gb, coupon, subtotalCents, discountCents, totalCents: subtotalCents - discountCents };
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // PROXY LISTS
    // Illustrative entries only: documentation-range IPs (RFC 5737) and fake
    // credentials that can't connect anywhere.
    const GATEWAY = '203.0.113.10';
    const PORTS = { http: { sticky: 8000, rotating: 10000 }, socks5: { sticky: 1080, rotating: 20000 } };
    const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

    const mulberry32 = (seed) => () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const token = (next, length) => Array.from({ length }, () => ALPHABET[Math.floor(next() * ALPHABET.length)]).join('');

    const buildProxyEntries = (username, list) => {
        const next = mulberry32(list.seed);
        const password = `demo-${token(next, 4)}`;
        const port = PORTS[list.protocol][list.rotation];
        return Array.from({ length: list.count }, (_, index) => (list.rotation === 'sticky'
            ? `${GATEWAY}:${port}:${username}-${token(next, 6)}:${password}`
            : `${GATEWAY}:${port + index + 1}:${username}:${password}`));
    };

    const lifetimeLabel = ({ unit, value }) => {
        const names = { hour: 'hour', min: 'minute', sec: 'second' };
        return `${value} ${names[unit]}${value === 1 ? '' : 's'}`;
    };

    const proxyListText = (entries, list) => [
        '# Digi Proxy portfolio demo. These example entries use documentation IPs and do not connect anywhere.',
        `# ${list.protocol === 'http' ? 'HTTP(S)' : 'SOCKS5'}, ${list.rotation === 'sticky' ? `sticky sessions (${lifetimeLabel(list.lifetime)})` : 'rotating per request'}, ${entries.length} entries`,
        ...entries,
    ].join('\n') + '\n';

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // STORE
    const createStore = ({ storage = null, sessionStorage = null, now = () => Date.now(), random = Math.random } = {}) => {
        let memoryState = null;
        let memorySession = null;
        const memoryRecovery = { value: null };

        const readKey = (target, key) => {
            try {
                return target ? target.getItem(key) : null;
            } catch {
                return null;
            }
        };

        const writeKey = (target, key, value) => {
            if (!target) return false;
            try {
                if (value === null) target.removeItem(key);
                else target.setItem(key, value);
                return true;
            } catch {
                return false;
            }
        };

        const save = (state) => {
            if (!storage) {
                memoryState = clone(state);
                return true;
            }
            return writeKey(storage, STATE_KEY, JSON.stringify(state));
        };

        const load = () => {
            const stored = storage ? parseState(readKey(storage, STATE_KEY)) : memoryState && clone(memoryState);
            if (stored) return stored;
            const seed = data.createSeed(now());
            save(seed);
            return seed;
        };

        // Applies a change to a fresh copy of the state and saves it in one
        // write. Nothing is applied if validation or saving fails.
        const commit = (change) => {
            const state = load();
            const result = change(state);
            if (!result.ok) return result;
            if (!save(state)) return fail('Your browser storage is full, so this change wasn’t saved.', null, 'storage');
            return result;
        };

        const randomId = (length = 16) => Array.from({ length }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]).join('');

        // Hands out the next record id, or null once the persisted limit is reached.
        const takeId = (state, kind) => {
            const id = state.nextIds[kind];
            if (!isId(id)) return null;
            state.nextIds[kind] += 1;
            return id;
        };
        const idLimitReached = () => fail('This demo has reached its record limit. Reset the demo to continue.', null, 'id-limit');

        // SESSION
        // One demo session is shared by every tab, like a sign-in cookie. Each
        // sign-in gets a new random id, so work started in one session (such
        // as a checkout) can tell when another tab has switched accounts.
        const readSession = () => {
            let session = storage ? null : memorySession;
            if (storage) {
                try {
                    session = JSON.parse(readKey(storage, SESSION_KEY));
                } catch {
                    session = null;
                }
            }
            if (!isObject(session) || !isId(session.userId)) return null;
            const id = typeof session.id === 'string' && SESSION_ID_PATTERN.test(session.id) ? session.id : `legacy${Number(session.startedAt) || 0}`;
            return { userId: session.userId, id };
        };

        const writeSession = (userId) => {
            const value = userId === null ? null : { userId, id: randomId(16), startedAt: now() };
            if (!storage) {
                memorySession = value;
                return true;
            }
            return writeKey(storage, SESSION_KEY, value && JSON.stringify(value));
        };

        const currentUser = (state = load()) => {
            const session = readSession();
            return (session && state.users.find((user) => user.id === session.userId)) || null;
        };

        const signInUser = (state, user) => {
            user.lastLogin = now();
            return { ok: true, user: clone(user) };
        };

        const finishSignIn = (result) => {
            if (result.ok && !writeSession(result.user.id)) return fail('Your browser storage is full, so you couldn’t be signed in.', null, 'storage');
            return result;
        };

        const signInAs = (role) => finishSignIn(commit((state) => {
            const user = state.users.find((item) => item.id === (role === 'admin' ? DEMO_ADMIN_ID : DEMO_CUSTOMER_ID));
            return signInUser(state, user);
        }));

        const login = ({ email, password }) => {
            const address = normalizeEmail(email);
            if (!address || !EMAIL_PATTERN.test(address)) return fail('Enter a valid email address.', 'email');
            if (String(password ?? '').length < 8) return fail('Enter your password (at least 8 characters).', 'password');
            return finishSignIn(commit((state) => {
                const user = state.users.find((item) => item.email === address);
                if (!user) return fail('No demo account uses this email. Try a demo account below.', 'email', 'unknown-account');
                return signInUser(state, user);
            }));
        };

        const uniqueUsername = (state, email) => {
            const base = (email.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 8) || 'user').padEnd(3, '0');
            let candidate = `${base}${String(state.nextIds.user).slice(-2)}`;
            while (state.users.some((user) => user.proxyUsername === candidate)) candidate = `${base}${randomId(3).replace(/[^a-z0-9]/g, '0')}`;
            return candidate;
        };

        const register = ({ email, password, repeatPassword }) => {
            const address = normalizeEmail(email);
            const invalidEmail = emailError(address);
            if (invalidEmail) return fail(invalidEmail, 'email');
            const invalidPassword = passwordError(password);
            if (invalidPassword) return fail(invalidPassword, 'password');
            if (password !== repeatPassword) return fail('The passwords don’t match.', 'repeatPassword');
            return finishSignIn(commit((state) => {
                if (state.users.some((user) => user.email === address)) return fail('An account with this email already exists. Log in instead.', 'email', 'exists');
                const proxyUsername = uniqueUsername(state, address);
                const id = takeId(state, 'user');
                if (!id) return idLimitReached();
                const user = {
                    id,
                    role: 'customer',
                    email: address,
                    proxyUsername,
                    trafficGb: 0,
                    totalGb: 0,
                    lastLogin: now(),
                    createdAt: now(),
                    protected: false,
                };
                state.users.push(user);
                return { ok: true, user: clone(user) };
            }));
        };

        const signOut = () => writeSession(null);

        const requireRole = (state, role) => {
            const user = currentUser(state);
            if (!user) return fail('Your demo session has ended. Log in again.', null, 'signed-out');
            if (user.role !== role) return fail(role === 'admin' ? 'Only the admin demo account can do this.' : 'Log in with a customer account.', null, 'forbidden');
            return { ok: true, user };
        };

        // PASSWORD RECOVERY (kept in sessionStorage only, nothing is emailed)
        const readRecovery = () => {
            let recovery = memoryRecovery.value;
            if (sessionStorage) {
                try {
                    recovery = JSON.parse(readKey(sessionStorage, RECOVERY_KEY));
                } catch {
                    recovery = null;
                }
            }
            if (!isObject(recovery) || !isId(recovery.userId) || !/^\d{6}$/.test(recovery.code) || !isTime(recovery.createdAt)) return null;
            if (now() - recovery.createdAt > LIMITS.recoveryMinutes * 60 * 1000) return null;
            return recovery;
        };

        const writeRecovery = (value) => {
            if (!sessionStorage) {
                memoryRecovery.value = value;
                return true;
            }
            return writeKey(sessionStorage, RECOVERY_KEY, value && JSON.stringify(value));
        };

        // Recovery only works for existing demo accounts. The record keeps the
        // account id and a masked email, never the full address.
        const startRecovery = (email) => {
            const address = normalizeEmail(email);
            const invalidEmail = emailError(address);
            if (invalidEmail) return fail(invalidEmail, 'email');
            const user = load().users.find((item) => item.email === address);
            if (!user) return fail('No demo account uses this email. Try demo.customer@example.com.', 'email', 'unknown-account');
            const code = String(Math.floor(random() * 900000) + 100000);
            const recovery = { userId: user.id, email: maskEmail(address), code, attempts: 0, verified: false, createdAt: now() };
            if (!writeRecovery(recovery)) return fail('Your browser blocked session storage, so the demo code couldn’t be saved.', 'email', 'storage');
            return { ok: true, email: recovery.email, code };
        };

        const getRecovery = () => {
            const recovery = readRecovery();
            return recovery && { email: recovery.email, code: recovery.code, verified: recovery.verified };
        };

        const verifyRecoveryCode = (input) => {
            const recovery = readRecovery();
            if (!recovery) return fail('This code has expired. Request a new one.', 'code', 'expired');
            const code = String(input ?? '').replace(/\s+/g, '');
            if (!/^\d{6}$/.test(code)) return fail('Enter the 6-digit code.', 'code');
            if (code !== recovery.code) {
                recovery.attempts += 1;
                const left = LIMITS.recoveryAttempts - recovery.attempts;
                if (left <= 0) {
                    writeRecovery(null);
                    return fail('Too many attempts. Request a new code.', 'code', 'expired');
                }
                writeRecovery(recovery);
                return fail(`That code doesn’t match. ${left} attempt${left === 1 ? '' : 's'} left.`, 'code');
            }
            writeRecovery({ ...recovery, verified: true });
            return { ok: true };
        };

        const completeRecovery = ({ password, repeatPassword }) => {
            const recovery = readRecovery();
            if (!recovery || !recovery.verified) return fail('Confirm your email before choosing a new password.', null, 'expired');
            const invalid = passwordError(password);
            if (invalid) return fail(invalid, 'password');
            if (password !== repeatPassword) return fail('The passwords don’t match.', 'repeatPassword');
            // The new password is only validated. Like an admin password change,
            // only the time of the change is kept, never the password.
            const result = commit((state) => {
                const user = state.users.find((item) => item.id === recovery.userId);
                if (!user) return fail('This account no longer exists. Start again with another email.', null, 'not-found');
                user.passwordUpdatedAt = now();
                return { ok: true, email: recovery.email };
            });
            if (result.ok || result.code === 'not-found') writeRecovery(null);
            return result;
        };

        // PURCHASES
        const getQuote = (gb, couponCode) => quote(load(), gb, couponCode);

        // A checkout belongs to the customer and the session that started it.
        // If another tab signs out or switches accounts before the payment
        // completes, the checkout is rejected instead of charging whoever is
        // signed in at that moment.
        const startCheckout = () => {
            const access = requireRole(load(), 'customer');
            if (!access.ok) return access;
            const session = readSession();
            return { ok: true, checkout: { id: `co-${now().toString(36)}-${randomId(8)}`, userId: access.user.id, sessionId: session.id } };
        };

        const isCurrentCheckout = (checkout) => {
            const session = readSession();
            return Boolean(isObject(checkout) && session && session.userId === checkout.userId && session.id === checkout.sessionId);
        };

        const completePurchase = ({ checkout, gb, couponCode, expectedTotalCents, outcome = 'success' }) => commit((state) => {
            if (!isObject(checkout) || typeof checkout.id !== 'string' || !CHECKOUT_PATTERN.test(checkout.id) || !isId(checkout.userId)) {
                return fail('This checkout is invalid. Start again.', null, 'invalid-checkout');
            }
            if (!readSession()) return fail('Your demo session has ended. Log in again.', null, 'signed-out');
            if (!isCurrentCheckout(checkout)) return fail('Your account changed in another tab, so this checkout was cancelled.', null, 'session-changed');
            const access = requireRole(state, 'customer');
            if (!access.ok) return access;
            if (state.payments.some((payment) => payment.checkoutId === checkout.id)) return fail('This payment was already completed.', null, 'duplicate');
            const price = quote(state, gb, couponCode);
            if (!price.ok) return price;
            if (price.totalCents !== expectedTotalCents) return fail('The price changed. Review your order and try again.', null, 'price-changed');
            const user = state.users.find((item) => item.id === access.user.id);
            if (user.totalGb + gb > LIMITS.balanceGb) return fail(`Balances are limited to ${LIMITS.balanceGb.toLocaleString('en-US')} GB in this demo.`, null, 'balance-limit');
            if (outcome === 'failure') return fail('The payment was declined.', null, 'declined');
            if (outcome !== 'success') return fail('The payment was cancelled.', null, 'cancelled');

            let reference;
            do {
                reference = randomId(6).toUpperCase();
            } while (state.payments.some((payment) => payment.reference === reference));
            const id = takeId(state, 'payment');
            if (!id) return idLimitReached();
            const payment = {
                id,
                reference,
                userId: user.id,
                email: user.email,
                gb,
                subtotalCents: price.subtotalCents,
                discountCents: price.discountCents,
                amountCents: price.totalCents,
                coupon: price.coupon ? price.coupon.code : null,
                date: now(),
                checkoutId: checkout.id,
            };
            state.payments.push(payment);
            user.trafficGb = round2(user.trafficGb + gb);
            user.totalGb = round2(user.totalGb + gb);
            if (price.coupon) findCoupon(state, price.coupon.code).used += 1;
            return { ok: true, payment: clone(payment), user: clone(user) };
        });

        // ADMIN: USERS
        const findCustomer = (state, id) => state.users.find((user) => user.id === id && user.role === 'customer');

        const updateUser = (id, { email, proxyUsername, password }) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const user = findCustomer(state, id);
            if (!user) return fail('This user no longer exists.', null, 'not-found');
            const username = String(proxyUsername ?? '').trim().toLowerCase();
            if (!USERNAME_PATTERN.test(username)) return fail('Use 3 to 24 lowercase letters, digits or underscores.', 'username');
            if (state.users.some((item) => item.id !== id && item.proxyUsername === username)) return fail('This username is already taken.', 'username');
            const address = normalizeEmail(email);
            const invalidEmail = emailError(address);
            if (invalidEmail) return fail(invalidEmail, 'email');
            if (state.users.some((item) => item.id !== id && item.email === address)) return fail('Another account already uses this email.', 'email');
            if (password) {
                const invalidPassword = passwordError(password);
                if (invalidPassword) return fail(invalidPassword, 'password');
                // Only the time of the change is kept, never the password.
                user.passwordUpdatedAt = now();
            }
            user.email = address;
            user.proxyUsername = username;
            return { ok: true, user: clone(user), passwordChanged: Boolean(password) };
        });

        const adjustTraffic = (id, deltaGb) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const user = findCustomer(state, id);
            if (!user) return fail('This user no longer exists.', null, 'not-found');
            if (typeof deltaGb !== 'number' || !Number.isFinite(deltaGb) || deltaGb === 0 || Math.abs(deltaGb) > LIMITS.adjustGb || round2(deltaGb) !== deltaGb) {
                return fail(`Choose an amount between 1 and ${LIMITS.adjustGb} GB.`, 'amount');
            }
            if (deltaGb < 0 && user.trafficGb + deltaGb < -1e-9) {
                return fail(`This user only has ${formatGb(user.trafficGb)} GB left.`, 'amount', 'negative-balance');
            }
            if (deltaGb > 0 && user.totalGb + deltaGb > LIMITS.balanceGb) {
                return fail(`Balances are limited to ${LIMITS.balanceGb.toLocaleString('en-US')} GB in this demo.`, 'amount', 'balance-limit');
            }
            user.trafficGb = Math.max(0, round2(user.trafficGb + deltaGb));
            if (deltaGb > 0) user.totalGb = round2(user.totalGb + deltaGb);
            return { ok: true, user: clone(user) };
        });

        const deleteUser = (id) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const user = findCustomer(state, id);
            if (!user) return fail('This user no longer exists.', null, 'not-found');
            if (user.protected) return fail('The main demo account can’t be removed.', null, 'protected');
            state.users = state.users.filter((item) => item.id !== id);
            delete state.proxyLists[id];
            return { ok: true };
        });

        // ADMIN: COUPONS
        const couponInput = (state, id, { code, discount, limit }) => {
            const normalized = normalizeCouponCode(code);
            if (!COUPON_PATTERN.test(normalized)) return fail('Use 3 to 16 letters or digits.', 'code');
            if (state.coupons.some((coupon) => coupon.id !== id && coupon.code === normalized)) return fail('A coupon with this code already exists.', 'code', 'duplicate');
            const parsed = parseDiscount(discount);
            if (!parsed.ok) return parsed;
            const amount = typeof limit === 'number' ? limit : Number(String(limit ?? '').trim() || NaN);
            if (!isInteger(amount, ...LIMITS.couponLimit)) return fail(`Use a whole number from 1 to ${LIMITS.couponLimit[1].toLocaleString('en-US')}.`, 'limit');
            return { ok: true, code: normalized, type: parsed.type, value: parsed.value, limit: amount };
        };

        const addCoupon = (input) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const valid = couponInput(state, null, input);
            if (!valid.ok) return valid;
            const id = takeId(state, 'coupon');
            if (!id) return idLimitReached();
            const coupon = { id, code: valid.code, type: valid.type, value: valid.value, limit: valid.limit, used: 0 };
            state.coupons.push(coupon);
            return { ok: true, coupon: clone(coupon) };
        });

        const updateCoupon = (id, input) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const coupon = state.coupons.find((item) => item.id === id);
            if (!coupon) return fail('This coupon no longer exists.', null, 'not-found');
            const valid = couponInput(state, id, input);
            if (!valid.ok) return valid;
            if (valid.limit < coupon.used) return fail(`This coupon was already used ${coupon.used} times, so the limit can’t be lower.`, 'limit');
            Object.assign(coupon, { code: valid.code, type: valid.type, value: valid.value, limit: valid.limit });
            return { ok: true, coupon: clone(coupon) };
        });

        const deleteCoupon = (id) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            if (!state.coupons.some((item) => item.id === id)) return fail('This coupon no longer exists.', null, 'not-found');
            state.coupons = state.coupons.filter((item) => item.id !== id);
            return { ok: true };
        });

        // ADMIN: ANNOUNCEMENTS
        const announcementInput = ({ title, description, start, end, image }) => {
            const cleanTitle = String(title ?? '').trim();
            const cleanDescription = String(description ?? '').trim().replace(/\s+/g, ' ');
            if (!cleanTitle) return fail('Enter a title.', 'title');
            if (cleanTitle.length > LIMITS.title) return fail(`Keep the title under ${LIMITS.title + 1} characters.`, 'title');
            if (!cleanDescription) return fail('Enter a description.', 'description');
            if (cleanDescription.length > LIMITS.description) return fail(`Keep the description under ${LIMITS.description + 1} characters.`, 'description');
            if (!isDateKey(start)) return fail('Choose a start date.', 'start');
            if (!isDateKey(end)) return fail('Choose an end date.', 'end');
            if (end < start) return fail('The end date can’t be before the start date.', 'end');
            if (image !== undefined && image !== null && (typeof image !== 'string' || image.length > LIMITS.imageChars || !IMAGE_PATTERN.test(image))) {
                return fail('This image can’t be used. Choose a JPG or PNG under 2 MB.', 'image');
            }
            return { ok: true, title: cleanTitle, description: cleanDescription, start, end };
        };

        const addAnnouncement = (input) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const valid = announcementInput(input);
            if (!valid.ok) return valid;
            const id = takeId(state, 'announcement');
            if (!id) return idLimitReached();
            const announcement = {
                id,
                title: valid.title,
                description: valid.description,
                start: valid.start,
                end: valid.end,
                image: input.image || null,
            };
            state.announcements.push(announcement);
            return { ok: true, announcement: clone(announcement) };
        });

        // image: undefined keeps the current image, null removes it.
        const updateAnnouncement = (id, input) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            const announcement = state.announcements.find((item) => item.id === id);
            if (!announcement) return fail('This announcement no longer exists.', null, 'not-found');
            const valid = announcementInput(input);
            if (!valid.ok) return valid;
            Object.assign(announcement, { title: valid.title, description: valid.description, start: valid.start, end: valid.end });
            if (input.image !== undefined) announcement.image = input.image || null;
            return { ok: true, announcement: clone(announcement) };
        });

        const deleteAnnouncement = (id) => commit((state) => {
            const access = requireRole(state, 'admin');
            if (!access.ok) return access;
            if (!state.announcements.some((item) => item.id === id)) return fail('This announcement no longer exists.', null, 'not-found');
            state.announcements = state.announcements.filter((item) => item.id !== id);
            return { ok: true };
        });

        const announcementStatus = (item, today = toDateKey(now())) => {
            if (today < item.start) return 'scheduled';
            if (today > item.end) return 'ended';
            return 'active';
        };

        const activeAnnouncements = (state = load()) => state.announcements
            .filter((item) => announcementStatus(item) === 'active')
            .sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : b.id - a.id));

        // PROXY LISTS
        const validateProxySettings = (settings) => parseProxySettings(settings)
            ? { ok: true, settings: parseProxySettings(settings) }
            : fail('Choose a protocol, rotation, lifetime and count.', 'settings');

        const generateProxies = (settings) => commit((state) => {
            const access = requireRole(state, 'customer');
            if (!access.ok) return access;
            const valid = validateProxySettings(settings);
            if (!valid.ok) return valid;
            const user = state.users.find((item) => item.id === access.user.id);
            if (user.trafficGb <= 0) return fail('Buy traffic before generating proxies.', null, 'no-traffic');
            const list = { ...valid.settings, seed: Math.floor(random() * 2 ** 32) >>> 0, generatedAt: now() };
            state.proxyLists[user.id] = list;
            return { ok: true, list: clone(list), entries: buildProxyEntries(user.proxyUsername, list) };
        });

        const proxyList = (state = load()) => {
            const user = currentUser(state);
            const list = user && state.proxyLists[user.id];
            if (!list) return null;
            const entries = buildProxyEntries(user.proxyUsername, list);
            return { list: clone(list), entries, text: proxyListText(entries, list) };
        };

        const reset = () => {
            const user = currentUser();
            if (storage) writeKey(storage, STATE_KEY, null);
            memoryState = null;
            const state = load();
            if (user && !state.users.some((item) => item.id === user.id)) signOut();
            return { ok: true };
        };

        return {
            load,
            currentUser: () => {
                const user = currentUser();
                return user && clone(user);
            },
            signInAs,
            login,
            register,
            signOut,
            startRecovery,
            getRecovery,
            verifyRecoveryCode,
            completeRecovery,
            quote: getQuote,
            startCheckout,
            isCurrentCheckout,
            completePurchase,
            updateUser,
            adjustTraffic,
            deleteUser,
            addCoupon,
            updateCoupon,
            deleteCoupon,
            addAnnouncement,
            updateAnnouncement,
            deleteAnnouncement,
            announcementStatus,
            activeAnnouncements: () => clone(activeAnnouncements()),
            validateProxySettings,
            generateProxies,
            proxyList: () => proxyList(),
            reset,
        };
    };

    const api = {
        STATE_KEY,
        SESSION_KEY,
        RECOVERY_KEY,
        PRICE_PER_GB_CENTS,
        TRAFFIC_OPTIONS,
        DEMO_CUSTOMER_ID,
        DEMO_ADMIN_ID,
        DAY,
        LIMITS,
        PAGES,
        ADMIN_PAGES,
        createStore,
        parseState,
        quote,
        basePrice: (gb) => quote({ coupons: [] }, gb, '').totalCents,
        parseDiscount,
        emailError,
        passwordError,
        buildProxyEntries,
        proxyListText,
        lifetimeLabel,
        toDateKey,
        isDateKey,
        formatMoney,
        formatGb,
        formatDate,
        formatDateKey,
        formatDiscount,
        maskEmail,
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // BROWSER SETUP AND PAGE ACCESS
    // <script src=".../service.js" data-guard="customer|admin|any" data-page="dashboard">
    // sends visitors without a matching demo session to the login page.
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        const script = document.currentScript;
        const siteRoot = new URL('../../../', script ? script.src : window.location.href);
        const safeStorage = (name) => {
            try {
                const target = window[name];
                const probe = '__digiproxy__';
                target.setItem(probe, probe);
                target.removeItem(probe);
                return target;
            } catch {
                return null;
            }
        };

        api.storageAvailable = Boolean(safeStorage('localStorage'));
        api.store = createStore({ storage: safeStorage('localStorage'), sessionStorage: safeStorage('sessionStorage') });
        api.url = (page, params) => {
            const url = new URL(PAGES[page] || page, siteRoot);
            if (params) Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
            return url.href;
        };

        const guard = script && script.dataset.guard;
        const page = script && script.dataset.page;
        const allowed = (user) => user && (guard === 'any' || user.role === guard);

        api.redirecting = false;
        const enforce = () => {
            if (!guard || allowed(api.store.currentUser())) return true;
            api.redirecting = true;
            document.documentElement.classList.add('is-redirecting');
            window.location.replace(api.url('login', { next: PAGES[page] ? page : guard === 'admin' ? 'users' : 'dashboard' }));
            return false;
        };
        enforce();

        // Keep pages in sync with changes made in other tabs and with pages
        // restored from the back/forward cache.
        const notify = () => {
            if (enforce()) window.dispatchEvent(new CustomEvent('digiproxy:change'));
        };
        window.addEventListener('storage', (event) => {
            if (event.key === null || event.key === STATE_KEY || event.key === SESSION_KEY) notify();
        });
        window.addEventListener('pageshow', (event) => {
            if (event.persisted) notify();
        });
    }

    return api;
});

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DEMO DATA
// Fictional seed records for the portfolio demo. Every account uses a reserved
// example domain, and the dates are relative to the first visit so the demo
// always looks current. Nothing here belongs to real customers.
(function (root, factory) {
    const data = factory();
    if (typeof module === 'object' && module.exports) module.exports = data;
    else root.DigiProxyData = data;
})(typeof self !== 'undefined' ? self : this, function () {
    const DAY = 24 * 60 * 60 * 1000;
    const HOUR = 60 * 60 * 1000;

    // Pricing used by both the landing page and the dashboard.
    const PRICE_PER_GB_CENTS = 425;
    const TRAFFIC_OPTIONS = [1, 5, 10, 25, 50, 100, 200, 300, 500];

    const DEMO_CUSTOMER_ID = 1042;
    const DEMO_ADMIN_ID = 1001;

    // [id, email, proxy username, purchased GB is calculated from payments, remaining GB, last login (days ago), joined (days ago)]
    const customers = [
        [1003, 'jordan.lee@example.com', 'jlee03', 61.75, 2, 131],
        [1007, 'priya.shah@example.net', 'pshah07', 97.4, 1, 104],
        [1011, 'marco.rossi@example.org', 'mrossi11', 3.6, 1, 92],
        [1015, 'emma.novak@example.com', 'enovak15', 12.3, 6, 80],
        [1019, 'liam.chen@example.net', 'lchen19', 0, 21, 61],
        [1024, 'sofia.garcia@example.com', 'sgarcia24', 50.9, 3, 55],
        [1028, 'noah.kim@example.org', 'nkim28', 44, 9, 41],
        [1033, 'ava.petrov@example.com', 'apetrov33', 7.25, 14, 30],
        [1036, 'ethan.brooks@example.net', 'ebrooks36', 286.5, 0, 24],
        [1040, 'mia.walsh@example.com', 'mwalsh40', 0, 5, 9],
        [DEMO_CUSTOMER_ID, 'demo.customer@example.com', 'demo42', 48.2, 0, 140],
    ];

    // [id, user id, GB, coupon code, days ago, reference]
    const payments = [
        [1201, 1003, 50, null, 118, 'K7Q2MX'],
        [1202, DEMO_CUSTOMER_ID, 25, null, 96, 'N4VE8R'],
        [1203, 1007, 100, 'WELCOME10', 90, 'B9TLW3'],
        [1204, 1011, 10, null, 77, 'R2HDZ6'],
        [1205, 1015, 200, '20OFF', 64, 'Y6CJP4'],
        [1206, 1003, 100, null, 52, 'F3MSQ9'],
        [1207, 1019, 25, 'WELCOME10', 47, 'H8WKA2'],
        [1208, 1024, 5, null, 40, 'U5GNE7'],
        [1209, DEMO_CUSTOMER_ID, 100, '20OFF', 33, 'D2XRV5'],
        [1210, 1028, 50, 'SAVE5', 26, 'P7JYC3'],
        [1211, 1033, 10, null, 19, 'T4LBM8'],
        [1212, 1036, 300, '20OFF', 12, 'E9QHU6'],
        [1213, 1007, 25, null, 8, 'M3ZFK2'],
        [1214, 1024, 50, 'SAVE5', 4, 'W6RNT9'],
        [1215, 1011, 1, null, 1, 'C8PAX4'],
    ];

    const coupons = [
        { id: 1, code: '20OFF', type: 'percent', value: 20, limit: 200, used: 64 },
        { id: 2, code: 'WELCOME10', type: 'percent', value: 10, limit: 500, used: 213 },
        { id: 3, code: 'SAVE5', type: 'flat', value: 500, limit: 100, used: 38 },
        { id: 4, code: 'SUMMER25', type: 'percent', value: 25, limit: 50, used: 50 },
    ];

    // [id, title, description, starts (days from today), ends (days from today)]
    const announcements = [
        [1, 'Flash sale', '20% off any plan with code 20OFF.', -2, 12],
        [2, 'Welcome bonus', 'Get 10% off any plan with code WELCOME10.', -30, 60],
        [3, 'Summer sale', '25% off with code SUMMER25 while codes last.', -75, -45],
        [4, 'SOCKS5 update', 'New SOCKS5 gateways are coming to every account.', 5, 20],
    ];

    const pad = (value) => String(value).padStart(2, '0');

    // Local calendar date as YYYY-MM-DD, used for announcement periods.
    const toDateKey = (time) => {
        const date = new Date(time);
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };

    const priceCents = (gb, coupon) => {
        const subtotal = gb * PRICE_PER_GB_CENTS;
        if (!coupon) return { subtotal, discount: 0 };
        const discount = coupon.type === 'percent' ? Math.round(subtotal * coupon.value / 100) : coupon.value;
        return { subtotal, discount };
    };

    const createSeed = (now) => {
        const users = [{
            id: DEMO_ADMIN_ID,
            role: 'admin',
            email: 'admin@digiproxy.example',
            proxyUsername: 'admin01',
            trafficGb: 0,
            totalGb: 0,
            lastLogin: now - 2 * HOUR,
            createdAt: now - 400 * DAY,
            protected: true,
        }];

        const seededPayments = payments.map(([id, userId, gb, code, daysAgo, reference]) => {
            const coupon = coupons.find((item) => item.code === code) || null;
            const { subtotal, discount } = priceCents(gb, coupon);
            const email = customers.find((customer) => customer[0] === userId)[1];
            return {
                id,
                reference,
                userId,
                email,
                gb,
                subtotalCents: subtotal,
                discountCents: discount,
                amountCents: subtotal - discount,
                coupon: code,
                date: now - daysAgo * DAY - ((id * 7) % 11) * HOUR,
                checkoutId: `seed-${id}`,
            };
        });

        customers.forEach(([id, email, proxyUsername, trafficGb, lastLoginDays, joinedDays]) => {
            const totalGb = seededPayments
                .filter((payment) => payment.userId === id)
                .reduce((sum, payment) => sum + payment.gb, 0);
            users.push({
                id,
                role: 'customer',
                email,
                proxyUsername,
                trafficGb,
                totalGb,
                lastLogin: now - lastLoginDays * DAY - ((id * 5) % 9) * HOUR,
                createdAt: now - joinedDays * DAY,
                protected: id === DEMO_CUSTOMER_ID,
            });
        });

        return {
            version: 1,
            createdAt: now,
            nextIds: { user: 1043, payment: 1216, coupon: 5, announcement: 5 },
            users,
            payments: seededPayments,
            coupons: coupons.map((coupon) => ({ ...coupon })),
            announcements: announcements.map(([id, title, description, starts, ends]) => ({
                id,
                title,
                description,
                start: toDateKey(now + starts * DAY),
                end: toDateKey(now + ends * DAY),
                image: null,
            })),
            proxyLists: {
                [DEMO_CUSTOMER_ID]: {
                    protocol: 'http',
                    rotation: 'sticky',
                    lifetime: { unit: 'hour', value: 1 },
                    count: 100,
                    seed: 20220803,
                    generatedAt: now - 2 * DAY,
                },
            },
        };
    };

    return {
        DAY,
        PRICE_PER_GB_CENTS,
        TRAFFIC_OPTIONS,
        DEMO_CUSTOMER_ID,
        DEMO_ADMIN_ID,
        toDateKey,
        createSeed,
    };
});

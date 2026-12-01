# Digi Proxy

A residential proxy service website featuring a scroll-driven landing page, an animated 3D planet, a customer dashboard and an admin panel.

**Live demo:** https://digiproxy.oleksiireznichenko.com

I built the frontend of this commercial project in 2022. One of the most challenging parts was combining GSAP scroll-driven animations with an animated Three.js model, coordinating transitions between scenes across different screen sizes. I also developed the customer dashboard, custom interface controls and administration pages.

I've recently restored the project for my portfolio, preserving the original design and animations while replacing unavailable backend functionality with an interactive local simulation.

## Tech stack

- HTML5
- JavaScript
- SCSS
- GSAP and ScrollTrigger
- Three.js and GLTFLoader
- SmoothScroll

## Features

- Scroll-driven animations, pinned sections and mouse parallax
- Animated 3D planet controlled by scroll position
- Customer dashboard with traffic management and pricing controls
- Simulated purchases, discounts and transaction history
- Demo proxy configuration generator with copy and download
- Admin panel for managing users, payments, coupons and announcements
- Shared and persistent demo data between customer and admin pages
- Responsive layouts across desktop, tablet and mobile
- Automated tests for simulated business logic

## Explore the demo

Open the login page and select **Customer demo** or **Admin demo**. No registration is required.

- **Customer:** Buy traffic, apply the coupon `20OFF`, generate proxy configurations and explore the transaction history.
- **Admin:** Manage users, adjust traffic balances, create coupons and publish announcements. Changes are reflected in the customer dashboard.

All accounts, payments and proxy configurations are simulated. Demo data is stored locally in your browser and can be restored using the **Reset demo** option. Generated proxy configurations are nonfunctional examples.

## Running locally

Requires Node.js 22 or newer.

The compiled CSS is included, so the project can be previewed without installing dependencies:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

To install dependencies:

```bash
npm ci
```

To compile SCSS:

```bash
npm run build:css
```

To watch for SCSS changes:

```bash
npm run watch:css
```

To run automated tests:

```bash
npm test
```

To create and preview a production build:

```bash
npm run build
npm run preview
```

The production output is generated in `dist/` and can be deployed to static hosting platforms such as Cloudflare Pages.

## Project status

Originally developed as a commercial frontend project in 2022 and later restored with AI-assisted development. The original backend is no longer available, so the current version is a standalone frontend demonstration without real authentication, payment processing or proxy services.

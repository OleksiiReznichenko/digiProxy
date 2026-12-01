# Digi Proxy

A residential proxy service website with a scroll-driven landing page, an animated 3D planet, a customer dashboard and an admin panel, built with HTML, JavaScript, SCSS, GSAP and Three.js.

I built the frontend of this commercial project in 2022. The most challenging part was the landing page: a long pinned GSAP timeline that moves between scenes while scrubbing the animation of a Three.js planet model, with separate animation values for desktop, laptop and mobile. I also built the customer dashboard with its custom controls and the admin pages.

I've recently restored the project for my portfolio. The original pages, styles and animations are preserved, the unavailable backend is replaced with a local simulation, and broken links, resizing and keyboard access are fixed.

## Tech stack

- HTML5
- JavaScript
- SCSS
- GSAP and ScrollTrigger
- Three.js and GLTFLoader
- SmoothScroll

## Features

- Pinned scroll scenes with mouse parallax and floating elements
- Animated 3D planet whose model animation is controlled by scrolling
- Customer dashboard with an animated traffic balance and coupons
- Simulated checkout with success, decline and transaction history
- Illustrative proxy list generator with copy and download
- Admin panel for users, payments, coupons and announcements
- Shared demo data between the customer and admin pages
- Responsive layouts for desktop, laptop and mobile
- Automated tests for the simulated business logic

## Explore the demo

Open the **Log in** page and choose **Customer demo** or **Admin demo**. No sign-up is needed.

As a customer, apply the coupon `20OFF`, buy traffic and generate a proxy list. As an admin, add traffic, create a coupon or schedule an announcement, then switch to the customer demo to see the changes.

**Note:** This is a frontend demonstration, not an active proxy service. Accounts, payments and proxy lists are simulated and saved only in your browser, and the generated entries use documentation IP addresses that don't connect anywhere. No passwords are stored, so logging in only checks that the account exists. Use **Reset demo** in the demo notice to restore the original data.

## Running locally

You'll need Node.js 22 or newer. The compiled CSS is included, so a basic preview runs without installing any dependencies:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

For the steps below, install the dependencies first with `npm ci`.

To compile or watch the SCSS:

```bash
npm run build:css
npm run watch:css
```

To run the tests:

```bash
npm test
```

To create and preview a production build:

```bash
npm run build
npm run preview
```

The production files are generated in `dist/`, ready for static hosting such as Cloudflare Pages.

## Project status

This is an older client project that I've restored with AI-assisted development. The original services are no longer available, so the restored version focuses on my frontend work: scroll animations, 3D graphics and custom interface controls. The 3D model is a 13 MB download on the first visit.

## Credits

- Design by Heavens.pro
- [GSAP](https://gsap.com) 3.10.4 by GreenSock, under its standard license
- [Three.js](https://threejs.org) r138, MIT license
- [SmoothScroll](https://github.com/gblazex/smoothscroll-for-websites) 1.4.10 by Balazs Galambosi, MIT license
- Gilroy typeface by Radomir Tinkov, from the original project files

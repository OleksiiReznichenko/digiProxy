let percent = 0;
let html = document.querySelector('html');
const preloader = document.querySelector('.preloader');
const preloaderPercent = document.querySelector('.preloader .percent');
const reducedMotion = prefersReducedMotion();
const animationsAvailable = Boolean(window.gsap && window.ScrollTrigger);
let preloaderClosed = false;

if (!animationsAvailable) {
    // Without GSAP the sections are shown one after another instead of as a pinned scene.
    html.classList.add('animations-unavailable');
    console.warn('Digi Proxy: animation scripts are unavailable, showing static content.');
}

// VANISH PRELOADER AND REMOVE OVERFLOW Y FROM HTML
const closePreloader = () => {
    if (preloaderClosed) return;
    preloaderClosed = true;
    preloaderPercent.textContent = '100%';
    html.style.overflowY = 'visible';
    preloader.classList.add('closed');
    preloader.setAttribute('aria-hidden', 'true');
    if (window.DigiProxyUI) DigiProxyUI.mountDemoNotice();
    if (animationsAvailable) requestAnimationFrame(() => ScrollTrigger.refresh());
};

// ADD PRELOADER PERCENT
const addToPercent = () => {
    setTimeout(() => {
        if (preloaderClosed) return;
        // IF PERCENT IS 100% - CLOSE PRELOADER
        if (percent >= 100) {
            closePreloader();
            return;
        }
        percent += 1;
        preloaderPercent.textContent = `${percent}%`;

        requestAnimationFrame(addToPercent);
    }, 14);
};

if (reducedMotion) {
    closePreloader();
} else {
    addToPercent();
}

// The counter is decorative, so the page never stays locked if timers are throttled.
setTimeout(closePreloader, 5000);


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// REsIZE

if (isTouchDevice()) {
    document.documentElement.style.setProperty('--app-height-static', `${window.innerHeight * 1.05}px`);
}


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DROPDOWNS FUNCTIONAL
const priceElement = document.querySelector('.buy-block .price .white');
const buyButton = document.querySelector('.buy-block .button-buy');
let selectedGigabytes = 100;

// Same pricing rules as the dashboard ($4.25 per GB).
const updateLandingPrice = (gigabytes) => {
    selectedGigabytes = gigabytes;
    priceElement.textContent = DigiProxyDemo.formatMoney(DigiProxyDemo.basePrice(gigabytes));
    // Four-digit prices use a slightly smaller size so they fit the block.
    priceElement.parentElement.classList.toggle('is-long', priceElement.textContent.length > 6);
};

const gigabytesSelect = DigiProxyUI.select({
    container: document.getElementById('gigabytesSelect'),
    label: 'Traffic amount',
    onSelect: (value) => updateLandingPrice(+value),
});
gigabytesSelect.setValue(selectedGigabytes);
updateLandingPrice(selectedGigabytes);

// The chosen amount is preselected on the dashboard.
buyButton.addEventListener('click', () => {
    try {
        sessionStorage.setItem('digiproxy-demo-pending-gb', String(selectedGigabytes));
    } catch {
        // Storage blocked: the dashboard starts with its default amount.
    }
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// PARALLAX ON MOUSE MOVE
const sectionEternal = document.querySelector('.section-eternal');
const bagSmall = document.querySelector('.bag-small');
const bagMedium = document.querySelector('.bag-medium');
const bagBig = document.querySelector('.bag-big');
const magnitolaSmall = document.querySelector('.magnitola-small');
const magnitolaBig = document.querySelector('.magnitola-big');

const parallax = (mouse, resistance, el) => {
    gsap.to(el, {duration: .2,
        x: -((mouse.clientX - window.innerWidth / 2) / resistance),
        y: -((mouse.clientY - window.innerHeight / 2) / resistance)
    });
};

sectionEternal.addEventListener('mousemove', (e) => {
    if (!animationsAvailable || isTouchDevice() || reducedMotion) return;
    parallax(e, -70, bagSmall);
    parallax(e, -70, bagMedium);
    parallax(e, -70, bagBig);
    parallax(e, 70, magnitolaSmall);
    parallax(e, 70, magnitolaBig);
});


/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COINS ANIMATION
if (animationsAvailable && !reducedMotion) {
    gsap.to('.coins-left', {duration: 1.75, y: '-10rem', ease: "power1.inOut", yoyo: true, repeat: -1});
    gsap.to('.coins-right', {duration: 1.75, y: '7rem', ease: "power1.inOut", yoyo: true, repeat: -1});
}


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// SCROLL ANIMATIONS
// The timelines use values measured from the current viewport, so they are
// built in a function and rebuilt when the window size changes (this replaces
// the old full page reload on resize).
let rotationIndicator = false;
let prevProgress = 0;
let scrollTimeline = null;
let socialsPlaneTimeline = null;
let sectionEternalTimeline = null;

const animatedElements = [
    '.section-plane', '.section-header', '.section-plane .title .rotating', '.top-navigation .logo',
    '.top-navigation .gigabytes-container', '.section-plane .big-triangle', '.section-plane .background-white',
    '.section-plane .title .ips', '.section-plane .title', '.section-plane .title-container', '.section-black-sphere',
    '.section-black-sphere .info-block', '.planet-scene', '.section-red-sphere', '.section-red-sphere .plane',
    '.section-socials .plane',
];

const buildScrollAnimations = () => {
    // let scrollTimelineEnd = 'top -450%';
    // let scrollTimelineEnd = '420% 50%';
    let scrollTimelineEnd = '420% 50%';

    if (window.innerWidth < 850 && window.innerHeight > 600 || isTouchDevice()) {
        // scrollTimelineEnd = 'top -300%';
        // scrollTimelineEnd = '280% 50%';
        scrollTimelineEnd = 'top -2000px';
    }

    scrollTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: '.header-container',
            start: 'top 0%',
            end: scrollTimelineEnd,
            scrub: reducedMotion ? true : 1,
            pin: '.header-container',
            anticipatePin: 1,
            onUpdate: (self) => {
                if (isTouchDevice() || reducedMotion) return;
                // console.log(self.progress);

                if (self.progress > 0.2) {
                    rotationIndicator = true;

                    // if (prevProgress <= 0.2) {
                    //     requestAnimationFrame(animate);
                    // }
                } else {
                    rotationIndicator = false;
                }
                prevProgress = self.progress;
            }
        }
    });

    let sectionPlaneX = 0;
    let blackSphereY = '38rem';
    let sectionPlaneTitleX = '-12%';
    let planetSceneScale = .85;
    let planetSceneX = '-33%';
    let planetSceneY = '-15%';

    if (window.innerWidth < 850) {
        planetSceneScale = .85;
        planetSceneX = '-33%';
        planetSceneY = '-26%';
    }

    if (window.innerWidth < 850 && window.innerHeight > 600) {
        planetSceneScale = .9;
        planetSceneX = '-20%';
        planetSceneY = '-23%';
    }

    if (window.innerWidth < 600 && window.innerHeight > 600) {
        planetSceneScale = .85;
        planetSceneX = '-20%';
        planetSceneY = '-27%';
    }

    if (window.innerWidth < 600) {
        planetSceneX = '-20%';
    }

    if (window.innerWidth < 600 && window.innerHeight < 700) {
        planetSceneY = '-29%';
    }

    if (window.innerWidth < 450 && window.innerHeight > 750) {
        planetSceneY = '-24%';
    }

    if (window.innerWidth < 450 && window.innerHeight <= 750) {
        planetSceneY = '-25%';
    }

    if (window.innerWidth < 500) {
        planetSceneScale = .95;
    }

    if (window.innerWidth < 680) {
        blackSphereY = '44rem';
    }

    if (window.innerWidth < 600) {
        sectionPlaneX = '-13%';
        sectionPlaneTitleX = '0';
    }

    if (window.innerWidth > 850) {
        scrollTimeline
        .to('.section-plane', { duration: 2, x: sectionPlaneX }, 0)
        .to('.section-header', { duration: 1.8, opacity: 0, x: '-50%' }, 0)
        .to('.section-plane .title .rotating', { duration: 1, delay: .75, opacity: 1 }, 0)
        .to('.top-navigation .logo', { duration: .001, delay: .5, filter: 'brightness(70%)' }, 0)
        .add('transitionToPlaneSection')
        .to('.top-navigation .gigabytes-container', { duration: 1, border: '1px solid #101010' }, 'transitionToPlaneSection')
        // .to('.top-navigation .gigabytes-container .grey', { duration: 1, color: '#101010' }, 'transitionToPlaneSection')
        .to('.section-plane .big-triangle', { duration: 2, x: '15%' }, 'transitionToPlaneSection')
        .to('.section-plane .background-white', { duration: 1, opacity: 1 }, 'transitionToPlaneSection')
        .to('.section-plane .title .ips', { duration: 1, delay: .1, opacity: 1 }, 'transitionToPlaneSection')
        .to('.section-plane .title', { duration: 1.6, x: sectionPlaneTitleX }, 'transitionToPlaneSection')
        .add('transitionToBlackSphere')
        .to('.section-plane .big-triangle', { duration: .1, autoAlpha: 0 }, 'transitionToBlackSphere')
        .to('.section-plane .title-container', { duration: 2.5, x: '-120%' }, 'transitionToBlackSphere')
        .to('.section-black-sphere', { duration: 2, delay: .5, autoAlpha: 1 }, 'transitionToBlackSphere')
        .from('.section-black-sphere .info-block', { duration: 1.25, delay: .5, x: '50%' }, 'transitionToBlackSphere')
        .from('.planet-scene', { duration: 2, x: '50%', y: '-30%' }, 'transitionToBlackSphere')
        // .to('.black-sphere', { duration: 2, x: 0, y: blackSphereY }, 'transitionToBlackSphere')
        .add('changeSphereSection')
        // .to('.black-sphere-container', { duration: 3, y: '-100%', x: '-150%', scale: .6 }, 'changeSphereSection')
        .to('.planet-scene', { duration: 3, x: planetSceneX, y: planetSceneY, scale: planetSceneScale }, 'changeSphereSection')
        .to('.planet-scene', { duration: .001, delay: 1, filter: 'brightness(75%) hue-rotate(0deg)' }, 'changeSphereSection')
        .to('.section-black-sphere', { duration: 3, autoAlpha: 0 }, 'changeSphereSection')
        .to('.section-plane', { duration: 3, autoAlpha: 0 }, 'changeSphereSection')
        .to('.section-red-sphere', { duration: 2, autoAlpha: 1 }, 'changeSphereSection')
        // .to('.red-sphere', { duration: 3, x: 0, y: 0 }, 'changeSphereSection')
        .to('.top-navigation .logo', { duration: .001, delay: 1.5, filter: 'brightness(100%)' }, 'changeSphereSection')
        .to('.top-navigation .gigabytes-container', { duration: 1, border: '1px solid rgba(6, 177, 229, 0.28)' }, 'changeSphereSection')
        // .to('.top-navigation .gigabytes-container .grey', { duration: 1, color: 'rgba(254, 254, 254, 0.3)' }, 'changeSphereSection')
        .to('.section-red-sphere .plane', { duration: 3, x: '135vw', y: '110%', scale: .8 })
        .to('.section-red-sphere .plane', { duration: 1, rotate: '160deg' })
        .to('.section-red-sphere .plane', { duration: 3, x: '-30vw', y: '200%' })
    } else {
        scrollTimeline
        .to('.section-plane', { duration: 2, x: sectionPlaneX }, 0)
        .to('.section-header', { duration: 1.8, opacity: 0, x: '-50%' }, 0)
        .to('.section-plane .title .rotating', { duration: 1, delay: .75, opacity: 1 }, 0)
        .to('.top-navigation .logo', { duration: .001, delay: .5, filter: 'brightness(70%)' }, 0)
        .add('transitionToPlaneSection')
        .to('.top-navigation .gigabytes-container', { duration: 1, border: '1px solid #101010' }, 'transitionToPlaneSection')
        // .to('.top-navigation .gigabytes-container .grey', { duration: 1, color: '#101010' }, 'transitionToPlaneSection')
        .to('.section-plane .big-triangle', { duration: 2, x: '15%' }, 'transitionToPlaneSection')
        .to('.section-plane .background-white', { duration: 1, opacity: 1 }, 'transitionToPlaneSection')
        .to('.section-plane .title .ips', { duration: 1, delay: .1, opacity: 1 }, 'transitionToPlaneSection')
        .to('.section-plane .title', { duration: 1.6, x: sectionPlaneTitleX }, 'transitionToPlaneSection')
        .add('transitionToBlackSphere')
        .to('.section-plane .big-triangle', { duration: .1, autoAlpha: 0 }, 'transitionToBlackSphere')
        .to('.section-plane .title-container', { duration: 2.5, x: '-120%' }, 'transitionToBlackSphere')
        .to('.section-black-sphere', { duration: 2, delay: .5, autoAlpha: 1 }, 'transitionToBlackSphere')
        .from('.section-black-sphere .info-block', { duration: 1.25, delay: .5, x: '50%' }, 'transitionToBlackSphere')
        .from('.planet-scene', { duration: 2, x: '50%', y: '-30%' }, 'transitionToBlackSphere')
        // .to('.black-sphere', { duration: 2, x: 0, y: blackSphereY }, 'transitionToBlackSphere')
        .add('changeSphereSection')
        // .to('.black-sphere-container', { duration: 3, y: '-100%', x: '-30%', scale: .6 }, 'changeSphereSection')
        // .to('.planet-scene', { duration: 3, y: '-26%', x: '-22%', scale: 1.2 }, 'changeSphereSection')
        .to('.planet-scene', { duration: 3, x: planetSceneX, y: planetSceneY, scale: planetSceneScale }, 'changeSphereSection')
        .to('.planet-scene', { duration: .001, delay: 1, filter: 'brightness(75%) hue-rotate(0deg)' }, 'changeSphereSection')
        .to('.section-black-sphere', { duration: 3, autoAlpha: 0 }, 'changeSphereSection')
        .to('.section-black-sphere .info-block', { duration: 3, x: '-100%' }, 'changeSphereSection')
        .to('.section-plane', { duration: 3, autoAlpha: 0 }, 'changeSphereSection')
        .to('.section-red-sphere', { duration: 2, autoAlpha: 1 }, 'changeSphereSection')
        // .to('.red-sphere', { duration: 3, x: 0, y: 0 }, 'changeSphereSection')
        .to('.top-navigation .logo', { duration: .001, delay: 1.5, filter: 'brightness(100%)' }, 'changeSphereSection')
        .to('.top-navigation .gigabytes-container', { duration: 1, border: '1px solid rgba(6, 177, 229, 0.28)' }, 'changeSphereSection')
        // .to('.top-navigation .gigabytes-container .grey', { duration: 1, color: 'rgba(254, 254, 254, 0.3)' }, 'changeSphereSection')
    }


    if (window.innerWidth >= 850) {
        socialsPlaneTimeline = gsap.timeline({
            scrollTrigger: {
                trigger: '.section-socials',
                start: 'top 0%',
                end: 'top -30%',
                scrub: 1,
            }
        });

        socialsPlaneTimeline
            .to('.section-socials .plane', { duration: 2, x: '135vw', y: '110%', scale: .8 })
    }


    sectionEternalTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: '.section-eternal',
            start: 'top 0%',
            end: 'top -100%',
            scrub: 1,
            onUpdate: (self) => {
                if (isTouchDevice() || reducedMotion) return;
                // console.log(self.progress);

                if (self.progress < 0.3) {
                    rotationIndicator = true;

                    // if (prevProgress >= 0.3) {
                    //     requestAnimationFrame(animate);
                    // }
                } else {
                    rotationIndicator = false;
                }
                prevProgress = self.progress;
            }
        }
    });

    // The GLTF animation is part of the main timeline once the model is loaded.
    if (planetAnimation) createPlanetAnimation(scrollTimeline, planetAnimation.mixer, planetAnimation.action, planetAnimation.clip);
};

const killScrollAnimations = () => {
    [scrollTimeline, socialsPlaneTimeline, sectionEternalTimeline].forEach((timeline) => {
        if (!timeline) return;
        if (timeline.scrollTrigger) timeline.scrollTrigger.kill();
        timeline.kill();
    });
    scrollTimeline = socialsPlaneTimeline = sectionEternalTimeline = null;
    gsap.set(animatedElements, { clearProps: 'all' });
};


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// PLANET MODEL
let createPlanetAnimation = function(tl, mixer, action, clip) {
    let proxy = {
        get time() {
            return mixer.time;
        },
        set time(value) {
            action.paused = false;
            mixer.setTime(value);
            renderer.render(scene, camera);
            action.paused = true;
        }
    };

    tl.add(gsap.to(proxy, {
        time: clip.duration - 0.01,
        duration: 3
    }), "changeSphereSection");
};

let planetModel;
let mixer;
let clips;
let planetAnimation = null;
const container = document.querySelector('.planet-scene');

// Pre-rendered image of the same planet, used when WebGL or the model is unavailable.
const showPlanetFallback = (reason) => {
    if (container.querySelector('.planet-fallback')) return;
    console.warn(`Digi Proxy: showing the planet image instead of the 3D model (${reason}).`);
    const image = document.createElement('img');
    image.src = './assets/img/sphereRed.png';
    image.alt = '';
    image.className = 'planet-fallback';
    container.classList.add('has-fallback');
    container.append(image);
};

const scene = window.THREE ? new THREE.Scene() : null;

// CAMERA SETUP
const fov = 35;
const aspect = window.innerWidth / window.innerHeight;
const near = 0.1;
const far = 600;
const camera = window.THREE ? new THREE.PerspectiveCamera(fov, aspect, near, far) : null;
if (camera) {
    camera.position.set(0, 7, 25);
    camera.lookAt(scene.position);
}

// RENDERER SETUP
let renderer = null;
try {
    renderer = window.THREE ? new THREE.WebGLRenderer({ antialias: true, alpha: true }) : null;
} catch (error) {
    renderer = null;
}

const setRendererSize = () => {
    if (window.innerWidth >= 850) {
        renderer.setSize(window.innerWidth, window.innerHeight);
    } else {
        renderer.setSize(window.innerWidth * 1.2, window.innerHeight * 1.2);
    }
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
};

if (renderer) {
    setRendererSize();
    // High-density screens are capped at 2x: the model is detailed and fills the viewport.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    // LIGHTNING SETUP
    const ambient = new THREE.AmbientLight(0xaaaaaa);
    scene.add(ambient);

    // LOAD SETUP
    const loader = new THREE.GLTFLoader();
    loader.load('./assets/planet.glb', (gltf) => {
        planetModel = gltf.scene;
        scene.add(planetModel);
        modelScailing();

        clips = gltf.animations;

        mixer = new THREE.AnimationMixer(planetModel);
        clips.forEach((clip) => {
            if (clip.duration !== 1.25) return;

            const action = mixer.clipAction(clip);
            action.play();
            planetAnimation = { mixer, action, clip };
            if (scrollTimeline) createPlanetAnimation(scrollTimeline, mixer, action, clip);
        })

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
    }, undefined, () => {
        renderer.domElement.remove();
        showPlanetFallback('the model could not be loaded');
    });
} else {
    showPlanetFallback('WebGL is not available');
}

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ANIMATE 3D MODEL
const animate = () => {
    if (isTouchDevice() || reducedMotion) return;

    requestAnimationFrame(animate);

    if (!rotationIndicator) return;

    planetModel.rotation.y += 0.005;

    renderer.render(scene, camera);
};


const modelScailing = () => {
    planetModel.scale.set(1, 1, 1);

    if (window.innerWidth < 1100 && window.innerHeight > 650) {
        planetModel.scale.set(.85, .85, .85);
    }

    if (window.innerWidth < 1100 && window.innerHeight > 800) {
        planetModel.scale.set(.7, .7, .7);
    }

    if (window.innerWidth < 1100 && window.innerHeight > 1000) {
        planetModel.scale.set(.55, .55, .55);
    }

    if (window.innerWidth < 850 && window.innerHeight > 650) {
        planetModel.scale.set(.65, .65, .65);
    }

    if (window.innerWidth < 850 && window.innerHeight > 800) {
        planetModel.scale.set(.55, .55, .55);
    }

    if (window.innerWidth < 850 && window.innerHeight > 1000) {
        planetModel.scale.set(.5, .5, .5);
    }

    if (window.innerWidth < 850 && window.innerHeight < 650) {
        planetModel.scale.set(.85, .85, .85);
    }

    if (window.innerWidth < 600) {
        planetModel.scale.set(.5, .5, .5);
    }

    if (window.innerWidth < 500) {
        planetModel.scale.set(.4, .4, .4);
    }

    if (window.innerWidth < 450) {
        planetModel.scale.set(.45, .45, .45);
    }
}


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RESPONSIVE REBUILD
// Recalculates the viewport-based animation values, the renderer and the
// model scale instead of reloading the page. The visitor stays at the same
// point of the pinned scene.
let lastWidth = window.innerWidth;
let lastHeight = window.innerHeight;
let resizeTimer;
let pendingRestore = null;

// Measured on the first resize event, before ScrollTrigger recalculates
// anything, so the position refers to the layout the visitor was looking at.
const captureScrollPosition = () => {
    const pin = scrollTimeline && scrollTimeline.scrollTrigger;
    if (!pin) return null;
    const scrollY = window.scrollY;
    if (scrollY <= pin.end) {
        return { progress: Math.max(0, Math.min(1, (scrollY - pin.start) / (pin.end - pin.start || 1))) };
    }
    return { afterPin: (scrollY - pin.end) / lastHeight };
};

const rebuildForViewport = () => {
    const restore = pendingRestore;
    pendingRestore = null;

    killScrollAnimations();
    rotationIndicator = false;

    if (renderer) {
        setRendererSize();
        if (planetModel) {
            modelScailing();
            renderer.render(scene, camera);
        }
    }

    buildScrollAnimations();
    ScrollTrigger.refresh();

    const newPin = scrollTimeline.scrollTrigger;
    if (restore && restore.progress !== undefined) {
        window.scrollTo({ top: newPin.start + restore.progress * (newPin.end - newPin.start), behavior: 'instant' });
    } else if (restore) {
        window.scrollTo({ top: newPin.end + restore.afterPin * window.innerHeight, behavior: 'instant' });
    }
    ScrollTrigger.update();
    lastWidth = window.innerWidth;
    lastHeight = window.innerHeight;
};

if (animationsAvailable) {
    // Mobile browser toolbars change the height while scrolling; that alone shouldn't rebuild the scene.
    // Resizes are handled by rebuildForViewport, so ScrollTrigger doesn't refresh on its own.
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' });
    buildScrollAnimations();

    window.addEventListener('resize', () => {
        const widthChanged = window.innerWidth !== lastWidth;
        const heightChanged = Math.abs(window.innerHeight - lastHeight) > (isTouchDevice() ? 150 : 0);
        if (!widthChanged && !heightChanged) return;
        if (!pendingRestore) pendingRestore = captureScrollPosition();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(rebuildForViewport, 250);
    });

    // Measurements depend on fonts and images, so refresh once they are ready.
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
    }
} else if (renderer) {
    window.addEventListener('resize', () => {
        setRendererSize();
        if (planetModel) {
            modelScailing();
            renderer.render(scene, camera);
        }
    });
}

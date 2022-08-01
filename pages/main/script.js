let percent = 0;
let html = document.querySelector('html');
const preloader = document.querySelector('.preloader');
const preloaderPercent = document.querySelector('.preloader .percent');

// ADD PRELOADER PERCENT
const addToPercent = () => {
    setTimeout(() => {
        // IF PERCENT IS 100% - VANISH PRELOADER AND REMOVE OVERFLOW Y FROM HTML
        if (percent >= 100) {
            html.style.overflowY = 'visible';
            preloader.classList.add('closed');

            return;
        }
        percent += 1;
        preloaderPercent.textContent = `${percent}%`;

        requestAnimationFrame(addToPercent);
    }, 14);
};

addToPercent();


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// REsIZE

// const isTouchDevice = () => {  
//     return (('ontouchstart' in window) ||  
//       (navigator.maxTouchPoints > 0) ||  
//       (navigator.msMaxTouchPoints > 0));  
// };

// CHANGE BASE 100VH HEIGHT
// const doc = document.documentElement;
// if (isTouchDevice()) {
//     doc.style.setProperty('--app-height-static', `${window.innerHeight * 1.05}px`);
// } else {
//     doc.style.setProperty('--app-height-static', `100vh`);
// }

const initialWindowWidth = window.outerWidth;

window.addEventListener('resize', () => {
    const newWindowWidth = Math.abs(initialWindowWidth - window.outerWidth);
    if (newWindowWidth < 100) return;
    location.reload();
})


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DROPDOWNS FUNCTIONAL
const dropdowns = Array.from(document.querySelectorAll('.select .options'));
const gigabytesSelect = document.getElementById('gigabytesSelect');
const gigabytesInput = document.getElementById('gigabytesInput');
const gigabytesDropdownOpener = document.getElementById('gigabytesDropdownOpener');
const priceElement = document.querySelector('.buy-block .price .white');

const priceForOneGB = 4.25;
priceElement.textContent = priceForOneGB * 100;

const toggleDropdown = (dropdownContainer) => {
    dropdownContainer.classList.toggle('active');

    const dropdown = dropdownContainer.querySelector('.options');
    dropdown.classList.toggle('closed');
};

const selectOption = (event, input, dropdownContainer) => {
    if (!event.target.classList.contains('option')) return;
    input.value = event.target.textContent;
    priceElement.textContent = priceForOneGB * +event.target.dataset.value;
    toggleDropdown(dropdownContainer);
};

gigabytesDropdownOpener.addEventListener('click', () => toggleDropdown(gigabytesSelect));
gigabytesSelect.addEventListener('click', (event) => selectOption(event, gigabytesInput, gigabytesSelect));

const closeDropdowns = (event) => {
    const isClickInsideGigabytes = gigabytesSelect.contains(event.target);

    if (isClickInsideGigabytes) return;

    dropdowns.forEach(el => {
        el.classList.add('closed');
        el.parentElement.classList.remove('active');
    });
};

window.addEventListener('click', (event) => closeDropdowns(event));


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
    if (isTouchDevice()) return;
    parallax(e, -70, bagSmall);
    parallax(e, -70, bagMedium);
    parallax(e, -70, bagBig);
    parallax(e, 70, magnitolaSmall);
    parallax(e, 70, magnitolaBig);
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// SCROLL ANIMATIONS
let rotationIndicator = false;
let prevProgress = 0;
// let scrollTimelineEnd = 'top -450%';
let scrollTimelineEnd = '120% 50%';

if (window.outerWidth < 850 && window.outerHeight > 600) {
    // scrollTimelineEnd = 'top -300%';
    scrollTimelineEnd = '100% 50%';
}

const scrollTimeline = gsap.timeline({
    scrollTrigger: {
        trigger: '.main-page',
        start: 'top 0%',
        end: scrollTimelineEnd,
        scrub: 1,
        pin: '.main-page',
        anticipatePin: 1,
        onUpdate: (self) => {
            if (isTouchDevice()) return;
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

// let scrollTimelineEnd = '420% 50%';

// if (window.outerWidth < 850 && window.outerHeight > 600) {
//     // scrollTimelineEnd = 'top -300%';
//     scrollTimelineEnd = '280% 50%';
// }

// const scrollTimeline = gsap.timeline({
//     scrollTrigger: {
//         trigger: '.header-container',
//         start: 'top 0%',
//         end: scrollTimelineEnd,
//         scrub: 1,
//         pin: '.header-container',
//         anticipatePin: 1,
//         onUpdate: (self) => {
//             if (isTouchDevice()) return;
//             // console.log(self.progress);

//             if (self.progress > 0.2) {
//                 rotationIndicator = true;

//                 // if (prevProgress <= 0.2) {
//                 //     requestAnimationFrame(animate);
//                 // }
//             } else {
//                 rotationIndicator = false;
//             }
//             prevProgress = self.progress;
//         }
//     }
// });

let sectionPlaneX = 0;
let blackSphereY = '38rem';
let sectionPlaneTitleX = '-12%';
let planetSceneScale = .85;
let planetSceneX = '-33%';
let planetSceneY = '-15%';

if (window.outerWidth < 850) {
    planetSceneScale = 1.4;
    planetSceneX = '-9%';
    planetSceneY = '-14%';

    if (window.outerHeight >= 850 && window.outerWidth > 600) {
        planetSceneScale = 1.3;
    }

    if (window.outerHeight < 850 && window.outerWidth > 600) {
        planetSceneScale = 1;
        planetSceneX = '-20%';
        planetSceneY = '-23%';
    }

    if (window.outerHeight < 600 && window.outerWidth > 600) {
        planetSceneScale = .9;
        planetSceneX = '-30%';
        planetSceneY = '-21%';
    }
}

if (window.outerWidth < 680) {
    blackSphereY = '44rem';
}

if (window.outerWidth < 600) {
    sectionPlaneX = '-13%';
    sectionPlaneTitleX = '0';
}

if (window.outerWidth > 850) {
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


if (window.outerWidth >= 850) {
    const socialsPlaneTimeline = gsap.timeline({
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


const sectionEternalTimeline = gsap.timeline({
    scrollTrigger: {
        trigger: '.section-eternal',
        start: 'top 0%',
        end: 'top -100%',
        scrub: 1,
        onUpdate: (self) => {
            if (isTouchDevice()) return;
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
const container = document.querySelector('.planet-scene');

const scene = new THREE.Scene();

// CAMERA SETUP
const fov = 35;
const aspect = window.innerWidth / window.innerHeight;
const near = 0.1;
const far = 600;
const camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
camera.position.set(0, 7, 25);
camera.lookAt(scene.position);

// RENDERER SETUP
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.outputEncoding = THREE.sRGBEncoding;

container.appendChild(renderer.domElement);

// LIGHTNING SETUP
const ambient = new THREE.AmbientLight(0xaaaaaa);
scene.add(ambient);

// LOAD SETUP
const loader = new THREE.GLTFLoader();
loader.load('../../assets/planet.glb', (gltf) => {
    planetModel = gltf.scene;
    scene.add(planetModel);
    modelScailing();

    clips = gltf.animations;
        
    mixer = new THREE.AnimationMixer(planetModel);
    clips.forEach((clip) => {
        if (clip.duration !== 1.25) return;

        const action = mixer.clipAction(clip);
        action.play();
        createPlanetAnimation(scrollTimeline, mixer, action, clip);
    })

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
});

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ANIMATE 3D MODEL
const animate = () => {
    if (isTouchDevice()) return;

    requestAnimationFrame(animate);
    
    if (!rotationIndicator) return;

    planetModel.rotation.y += 0.005;
    
    renderer.render(scene, camera);
};


const modelScailing = () => {
    if (window.outerWidth < 1100 && window.outerHeight > 650) {
        planetModel.scale.set(.85, .85, .85);
    }
    
    if (window.outerWidth < 1100 && window.outerHeight > 800) {
        planetModel.scale.set(.7, .7, .7);
    }
    
    if (window.outerWidth < 1100 && window.outerHeight > 1000) {
        planetModel.scale.set(.55, .55, .55);
    }
    
    if (window.outerWidth < 850 && window.outerHeight > 650) {
        planetModel.scale.set(.7, .7, .7);
    }
    
    if (window.outerWidth < 850 && window.outerHeight > 800) {
        planetModel.scale.set(.6, .6, .6);
    }
    
    if (window.outerWidth < 850 && window.outerHeight > 1000) {
        planetModel.scale.set(.45, .45, .45);
    }
    
    if (window.outerWidth < 650) {
        planetModel.scale.set(.5, .5, .5);
    }
    
    if (window.outerWidth < 450) {
        planetModel.scale.set(.4, .4, .4);
    }
}

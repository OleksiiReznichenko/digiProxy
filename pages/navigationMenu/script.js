const menuUser = DigiProxyDemo.store.currentUser();
const homeForRole = () => DigiProxyDemo.url(menuUser && menuUser.role === 'admin' ? 'users' : 'dashboard');

// The menu page is the phone version of the dashboard dropdown.
if (!DigiProxyDemo.redirecting && window.matchMedia('(min-width: 850px)').matches) {
    window.location.replace(homeForRole());
}

if (menuUser) {
    document.querySelectorAll('[data-role]').forEach((el) => {
        el.classList.toggle('hidden', el.dataset.role !== menuUser.role);
    });
}

const menuCloser = document.querySelector('#menu-closer');
menuCloser.addEventListener('click', () => {
    // Go back when the menu was opened from another page of the site.
    const fromSite = document.referrer && new URL(document.referrer).origin === window.location.origin;
    if (fromSite && window.history.length > 1) window.history.back();
    else window.location.href = homeForRole();
});

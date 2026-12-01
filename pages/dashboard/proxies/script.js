///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// PROXIES LIST (mobile view of the list generated on the dashboard)
const proxies = document.getElementById('proxies');
const proxiesSummary = document.getElementById('proxiesSummary');

// This page is designed for phones. On wider screens the same list is part of the dashboard.
if (!DigiProxyDemo.redirecting && window.matchMedia('(min-width: 850px)').matches) {
    window.location.replace(`${DigiProxyDemo.url('dashboard')}#proxyList`);
}

const renderProxies = () => {
    const saved = DigiProxyDemo.store.proxyList();
    proxies.replaceChildren();
    if (!saved) {
        proxiesSummary.textContent = 'Example entries for this demo. They don’t connect anywhere.';
        const empty = DigiProxyUI.el('p', 'proxy proxy-empty', 'No list yet. Generate one on the dashboard.');
        proxies.append(empty);
        return;
    }
    const { list, entries } = saved;
    const rotation = list.rotation === 'sticky' ? `sticky, ${DigiProxyDemo.lifetimeLabel(list.lifetime)}` : 'rotating';
    proxiesSummary.textContent = `${entries.length} demo entries · ${list.protocol === 'http' ? 'HTTP(S)' : 'SOCKS5'} · ${rotation}`;
    const fragment = document.createDocumentFragment();
    entries.forEach((entry) => fragment.append(DigiProxyUI.el('strong', 'proxy', entry)));
    proxies.append(fragment);
};

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// COPY AND DOWNLOAD PROXIES BUTTONS FUNCTIONAL
const currentList = () => {
    const saved = DigiProxyDemo.store.proxyList();
    if (!saved) DigiProxyUI.notify('Generate a proxy list on the dashboard first.', 'error');
    return saved;
};

document.getElementById('buttonCopy').addEventListener('click', async (event) => {
    event.preventDefault();
    const saved = currentList();
    if (!saved) return;
    if (await DigiProxyUI.copyText(saved.entries.join('\n'))) DigiProxyUI.notify('Copied to clipboard');
    else DigiProxyUI.notify('Couldn’t copy. Select the list and copy it manually.', 'error');
});

document.getElementById('buttonDownload').addEventListener('click', (event) => {
    event.preventDefault();
    const saved = currentList();
    if (!saved) return;
    if (DigiProxyUI.downloadText('digiproxy-demo-proxies.txt', saved.text)) DigiProxyUI.notify('Download started');
    else DigiProxyUI.notify('Couldn’t create the file. Try copying the list instead.', 'error');
});

if (!DigiProxyDemo.redirecting) {
    renderProxies();
    window.addEventListener('digiproxy:change', renderProxies);
}

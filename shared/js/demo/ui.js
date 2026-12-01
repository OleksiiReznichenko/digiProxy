///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// DEMO UI HELPERS
// Small DOM helpers shared by the pages: notifications, dialogs, accessible
// custom dropdowns, clipboard and download, form errors and the portfolio
// demo notice. User-provided text is always rendered with textContent.
(function () {
    const demo = window.DigiProxyDemo;
    const ui = {};

    const readSession = (key) => {
        try {
            return window.sessionStorage.getItem(key);
        } catch {
            return null;
        }
    };

    const writeSession = (key, value) => {
        try {
            if (value === null) window.sessionStorage.removeItem(key);
            else window.sessionStorage.setItem(key, value);
        } catch {
            // Storage blocked: the message is simply not carried over.
        }
    };

    ui.el = (tag, className, text) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined && text !== null) element.textContent = text;
        return element;
    };

    ui.prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // NOTIFICATIONS (the original "Data copied successfully" banner)
    let liveRegion;
    ui.announce = (message) => {
        if (!liveRegion) {
            liveRegion = ui.el('div', 'visually-hidden');
            liveRegion.setAttribute('aria-live', 'polite');
            document.body.append(liveRegion);
        }
        liveRegion.textContent = '';
        window.setTimeout(() => {
            liveRegion.textContent = message;
        }, 50);
    };

    let notificationTimer;
    ui.notify = (message, type = 'success') => {
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = ui.el('div', 'closed');
            notification.id = 'notification';
            notification.append(ui.el('span'));
            document.body.prepend(notification);
        }
        notification.querySelector('span').textContent = message;
        notification.classList.toggle('notification-error', type === 'error');
        notification.classList.remove('closed');
        ui.announce(message);
        window.clearTimeout(notificationTimer);
        notificationTimer = window.setTimeout(() => notification.classList.add('closed'), type === 'error' ? 4000 : 2600);
    };

    // Messages shown after a redirect, e.g. "Demo data has been reset."
    const FLASH_KEY = 'digiproxy-demo-flash';
    ui.flash = (message, type = 'success') => writeSession(FLASH_KEY, JSON.stringify({ message, type }));
    ui.showFlash = () => {
        const raw = readSession(FLASH_KEY);
        if (!raw) return;
        writeSession(FLASH_KEY, null);
        try {
            const { message, type } = JSON.parse(raw);
            if (typeof message === 'string') ui.notify(message, type === 'error' ? 'error' : 'success');
        } catch {
            // Ignore malformed messages.
        }
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // CLIPBOARD AND DOWNLOAD
    ui.copyText = async (text) => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch {
            // Fall back to the legacy approach below.
        }
        const area = ui.el('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '0';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch {
            copied = false;
        }
        area.remove();
        return copied;
    };

    ui.downloadText = (filename, text) => {
        try {
            const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
            const link = ui.el('a');
            link.href = url;
            link.download = filename;
            document.body.append(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            return true;
        } catch {
            return false;
        }
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // DIALOGS
    // Works with the original ".popup.closed" markup: moves focus into the
    // dialog, keeps Tab inside it, closes on Escape or a backdrop click and
    // returns focus to the button that opened it.
    const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="file"]):not([type="hidden"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const openDialogs = [];
    let dialogCount = 0;

    const visible = (element) => element.offsetParent !== null || element === document.activeElement;

    ui.popup = (popup, { onClose } = {}) => {
        const content = popup.querySelector('.popup-content') || popup;
        const title = content.querySelector('.title');
        content.setAttribute('role', 'dialog');
        content.setAttribute('aria-modal', 'true');
        if (title) {
            title.id = title.id || `dialog-title-${++dialogCount}`;
            content.setAttribute('aria-labelledby', title.id);
        }
        popup.setAttribute('aria-hidden', 'true');
        let opener = null;

        const controller = {
            isOpen: () => popup.classList.contains('opened'),
            open(trigger, focusTarget) {
                opener = trigger || document.activeElement;
                popup.classList.remove('closed');
                popup.classList.add('opened');
                popup.removeAttribute('aria-hidden');
                if (!openDialogs.includes(controller)) openDialogs.push(controller);
                // The popup fades in from visibility: hidden, so focus is retried
                // until the browser lets it land inside the dialog.
                // It stops as soon as focus is anywhere inside, so it never pulls
                // focus away from a field the visitor has already chosen.
                let attempts = 10;
                const focusInside = () => {
                    if (!controller.isOpen() || content.contains(document.activeElement)) return;
                    const target = focusTarget || [...content.querySelectorAll(FOCUSABLE)].find(visible) || content;
                    target.focus();
                    if (!content.contains(document.activeElement) && attempts-- > 0) window.setTimeout(focusInside, 40);
                };
                window.requestAnimationFrame(focusInside);
            },
            close() {
                if (!controller.isOpen()) return;
                popup.classList.add('closed');
                popup.classList.remove('opened');
                popup.setAttribute('aria-hidden', 'true');
                openDialogs.splice(openDialogs.indexOf(controller), 1);
                // onClose may re-enable the opener, so it runs before focus is restored.
                if (onClose) onClose();
                if (opener && document.contains(opener)) opener.focus();
            },
            trapTab(event) {
                const items = [...content.querySelectorAll(FOCUSABLE)].filter(visible);
                if (!items.length) return;
                const first = items[0];
                const last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                } else if (!content.contains(document.activeElement)) {
                    event.preventDefault();
                    first.focus();
                }
            },
        };
        if (!content.hasAttribute('tabindex')) content.setAttribute('tabindex', '-1');
        popup.addEventListener('mousedown', (event) => {
            if (event.target === popup) controller.close();
        });
        return controller;
    };

    document.addEventListener('keydown', (event) => {
        const dialog = openDialogs[openDialogs.length - 1];
        if (!dialog) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            dialog.close();
        } else if (event.key === 'Tab') {
            dialog.trapTab(event);
        }
    });

    // A confirmation dialog built from the admin popup styles.
    ui.confirm = ({ title, text, confirmLabel = 'Remove', cancelLabel = 'Back' }) => new Promise((resolve) => {
        const popup = ui.el('div', 'popup popup-confirm closed');
        const content = ui.el('div', 'popup-content');
        const heading = ui.el('h2', 'title', title);
        const paragraph = ui.el('p', 'popup-text', text);
        const buttons = ui.el('div', 'flex-container buttons');
        const confirm = ui.el('button', 'btn-primary button-confirm', confirmLabel);
        const cancel = ui.el('button', 'btn-transparent button-back', cancelLabel);
        confirm.type = 'button';
        cancel.type = 'button';
        buttons.append(confirm, cancel);
        content.append(heading, paragraph, buttons);
        popup.append(content);
        (document.querySelector('.admin-dashboard-page, .dashboard-page') || document.body).append(popup);

        let answer = false;
        const dialog = ui.popup(popup, {
            onClose: () => {
                resolve(answer);
                window.setTimeout(() => popup.remove(), 400);
            },
        });
        confirm.addEventListener('click', () => {
            answer = true;
            dialog.close();
        });
        cancel.addEventListener('click', () => dialog.close());
        // Force a layout so the opening transition runs.
        void popup.offsetWidth;
        dialog.open(document.activeElement, cancel);
    });

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // CUSTOM DROPDOWNS
    // Enhances the original ".select" markup (readonly input + ".options")
    // into a keyboard accessible select-only combobox.
    let selectCount = 0;
    const openSelects = new Set();

    ui.select = ({ container, onSelect, label }) => {
        const opener = container.querySelector('.input-group');
        const input = container.querySelector('.input');
        const list = container.querySelector('.options');
        const options = () => [...list.querySelectorAll('.option')];
        const id = `select-${++selectCount}`;
        let active = -1;

        list.id = list.id || `${id}-list`;
        list.setAttribute('role', 'listbox');
        if (label) list.setAttribute('aria-label', label);
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-haspopup', 'listbox');
        input.setAttribute('aria-controls', list.id);
        input.setAttribute('aria-expanded', 'false');
        if (label) input.setAttribute('aria-label', label);
        options().forEach((option, index) => {
            option.id = option.id || `${id}-option-${index}`;
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', 'false');
        });

        const isOpen = () => !list.classList.contains('closed');
        const highlight = (index) => {
            const items = options();
            active = Math.max(0, Math.min(items.length - 1, index));
            items.forEach((item, itemIndex) => item.classList.toggle('is-active', itemIndex === active));
            input.setAttribute('aria-activedescendant', items[active].id);
            items[active].scrollIntoView({ block: 'nearest' });
        };
        const setOpen = (open) => {
            container.classList.toggle('active', open);
            list.classList.toggle('closed', !open);
            input.setAttribute('aria-expanded', String(open));
            if (open) {
                openSelects.add(controller);
                const selected = options().findIndex((item) => item.getAttribute('aria-selected') === 'true');
                highlight(selected >= 0 ? selected : 0);
            } else {
                openSelects.delete(controller);
                input.removeAttribute('aria-activedescendant');
                options().forEach((item) => item.classList.remove('is-active'));
            }
        };
        const choose = (option, notify = true) => {
            options().forEach((item) => item.setAttribute('aria-selected', String(item === option)));
            input.value = option.textContent.trim();
            if (notify && onSelect) onSelect(option.dataset.value, option);
        };

        const controller = {
            close: () => setOpen(false),
            setValue(value) {
                const option = options().find((item) => item.dataset.value === String(value));
                if (option) choose(option, false);
            },
            getValue() {
                const option = options().find((item) => item.getAttribute('aria-selected') === 'true');
                return option ? option.dataset.value : null;
            },
            contains: (target) => container.contains(target),
        };

        opener.addEventListener('click', () => {
            if (input.disabled) return;
            setOpen(!isOpen());
            input.focus();
        });
        list.addEventListener('click', (event) => {
            const option = event.target.closest('.option');
            if (!option) return;
            choose(option);
            setOpen(false);
            input.focus();
        });
        input.addEventListener('keydown', (event) => {
            const count = options().length;
            switch (event.key) {
                case 'ArrowDown':
                case 'ArrowUp':
                    event.preventDefault();
                    if (!isOpen()) setOpen(true);
                    else highlight(active + (event.key === 'ArrowDown' ? 1 : -1));
                    break;
                case 'Home':
                case 'End':
                    if (!isOpen()) return;
                    event.preventDefault();
                    highlight(event.key === 'Home' ? 0 : count - 1);
                    break;
                case 'Enter':
                case ' ':
                    event.preventDefault();
                    if (!isOpen()) setOpen(true);
                    else {
                        choose(options()[active]);
                        setOpen(false);
                    }
                    break;
                case 'Escape':
                    if (isOpen()) {
                        event.preventDefault();
                        event.stopPropagation();
                        setOpen(false);
                    }
                    break;
                case 'Tab':
                    setOpen(false);
                    break;
                default:
            }
        });
        return controller;
    };

    window.addEventListener('click', (event) => {
        openSelects.forEach((select) => {
            if (!select.contains(event.target)) select.close();
        });
    });

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // FORM FEEDBACK
    ui.fieldError = (input, message) => {
        let group = input.closest('.input-group') || input;
        // Fields laid out in a row get their message below the whole row.
        if (group.parentElement && group.parentElement.classList.contains('flex-container')) group = group.parentElement;
        let error = group.nextElementSibling && group.nextElementSibling.classList.contains('field-error') ? group.nextElementSibling : null;
        if (!message) {
            input.removeAttribute('aria-invalid');
            if (error) error.remove();
            return;
        }
        if (!error) {
            error = ui.el('p', 'field-error');
            error.id = `${input.id || `field-${Date.now()}`}-error`;
            group.after(error);
        }
        error.textContent = message;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', error.id);
    };

    ui.clearErrors = (form) => {
        form.querySelectorAll('.field-error').forEach((error) => error.remove());
        form.querySelectorAll('[aria-invalid]').forEach((input) => input.removeAttribute('aria-invalid'));
    };

    // Removes a field's error as soon as the visitor edits it.
    ui.clearOnInput = (form) => {
        form.addEventListener('input', (event) => {
            if (event.target.getAttribute('aria-invalid')) ui.fieldError(event.target, '');
        });
    };

    /////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // PORTFOLIO DEMO NOTICE
    const NOTICE_KEY = 'digiproxy-demo-notice-dismissed';

    ui.openDemo = (role) => {
        demo.store.signInAs(role);
        window.location.href = demo.url(role === 'admin' ? 'users' : 'dashboard');
    };

    ui.resetDemo = () => {
        demo.store.reset();
        ui.flash('Demo data has been reset.');
        window.location.reload();
    };

    ui.mountDemoNotice = () => {
        if (readSession(NOTICE_KEY) === '1' || document.querySelector('.demo-notice')) return;
        const notice = ui.el('aside', 'demo-notice');
        notice.setAttribute('aria-labelledby', 'demo-notice-title');
        const label = ui.el('p', 'demo-notice-label', 'Portfolio demo');
        label.id = 'demo-notice-title';
        const text = ui.el('p', 'demo-notice-text', 'A restored version of the Digi Proxy frontend. Accounts, payments and proxy lists are simulated in your browser.');
        const links = ui.el('div', 'demo-notice-links');
        const action = (name, handler) => {
            const button = ui.el('button', 'demo-notice-link', name);
            button.type = 'button';
            button.addEventListener('click', handler);
            links.append(button);
        };
        action('Customer demo', () => ui.openDemo('customer'));
        action('Admin demo', () => ui.openDemo('admin'));
        action('Reset demo', ui.resetDemo);
        const close = ui.el('button', 'demo-notice-close');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close the demo notice');
        close.innerHTML = '<svg width="12" height="12" viewBox="0 0 18 18" aria-hidden="true"><path d="M1 1L17 17M17 1L1 17" stroke="currentColor" stroke-width="2.5"/></svg>';
        // Space is reserved at the bottom of the page, so the notice never hides content for good.
        const reserveSpace = () => document.body.style.setProperty('--demo-notice-space', `${notice.offsetHeight}px`);
        close.addEventListener('click', () => {
            writeSession(NOTICE_KEY, '1');
            notice.classList.add('is-hidden');
            document.body.classList.remove('has-demo-notice');
            window.removeEventListener('resize', reserveSpace);
            window.setTimeout(() => notice.remove(), 400);
        });
        notice.append(label, text, links, close);
        document.body.append(notice);
        document.body.classList.add('has-demo-notice');
        reserveSpace();
        window.addEventListener('resize', reserveSpace);
    };

    window.DigiProxyUI = ui;
})();

const store = DigiProxyDemo.store;
const popupAdd = document.querySelector('.popup-add');
const popupChange = document.querySelector('.popup-change');

const statusLabels = { active: 'Active', scheduled: 'Scheduled', ended: 'Ended' };
const announcements = () => store.load().announcements.sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : b.id - a.id));

///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ANNOUNCEMENTS TABLE
const titleCell = (item) => {
    const wrapper = document.createElement('span');
    const status = store.announcementStatus(item);
    wrapper.append(DigiProxyUI.el('span', 'title-text', item.title), DigiProxyUI.el('span', `status status-${status}`, statusLabels[status]));
    return wrapper;
};

const announcementsTable = DigiProxyAdmin.table({
    rowClass: 'three-mobile-inner-lines',
    emptyText: 'No announcements match your search.',
    records: announcements,
    columns: [
        { key: 'id', className: 'column-one', label: 'ID', value: (item) => item.id },
        { key: 'title', className: 'column-two', label: 'Title', value: titleCell },
        { key: 'description', className: 'column-three', label: 'Description', value: (item) => item.description },
        { key: 'start-date', className: 'column-four', label: 'Start date', value: (item) => DigiProxyDemo.formatDateKey(item.start) },
        { key: 'end-date', className: 'column-five', label: 'End date', value: (item) => DigiProxyDemo.formatDateKey(item.end) },
    ],
    mobileLines: [['description'], ['start-date', 'end-date', 'title']],
    buttons: [
        { className: 'button-edit', icon: 'penBlue.svg', label: (item) => `Edit announcement ${item.title}` },
        { className: 'button-delete', icon: 'crossBlue.svg', label: (item) => `Remove announcement ${item.title}` },
    ],
});


///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ANNOUNCEMENT FORMS WITH LIVE PREVIEW
const MAX_FILE_BYTES = 2 * 1024 * 1024;

const setupForm = (prefix, popup) => {
    const form = document.getElementById(`${prefix}AnnouncementForm`);
    const fields = {
        title: document.getElementById(`${prefix}TitleInput`),
        description: document.getElementById(`${prefix}DescriptionInput`),
        textarea: document.getElementById(`${prefix}DescriptionTextarea`),
        start: document.getElementById(`${prefix}StartDateInput`),
        end: document.getElementById(`${prefix}EndDateInput`),
        image: document.getElementById(`${prefix}ImageInput`),
    };
    const preview = popup.querySelector('.announcement');
    const previewTitle = popup.querySelector('.announcement-title');
    const previewDescription = popup.querySelector('.announcement-description');
    const imageButton = popup.querySelector('.button-add-image');
    const defaultImageContainer = popup.querySelector('.button-image-container');
    const defaultImageButton = popup.querySelector('.button-image-to-default');
    let image = null;
    let imageChanged = false;
    let reading = 0;

    const isMobile = () => window.innerWidth < 850;
    const description = () => (isMobile() ? fields.textarea : fields.description);

    // GROW TEXTAREA ON TEXT WRAP
    const autoGrow = () => {
        fields.textarea.style.height = '5px';
        fields.textarea.style.height = `${fields.textarea.scrollHeight}px`;
    };

    const setPreviewImage = (source) => {
        image = source;
        preview.classList.toggle('announcement-with-background', Boolean(source));
        preview.style.backgroundImage = source ? `url("${source}")` : '';
        defaultImageContainer.classList.toggle('hidden', !source);
        imageButton.textContent = source ? 'Change image' : 'Add image';
    };

    const updatePreview = () => {
        previewTitle.textContent = fields.title.value.trim() || 'Title';
        previewDescription.textContent = description().value.trim() || 'Description';
    };

    // The desktop input and the mobile textarea hold the same description.
    fields.description.addEventListener('input', () => {
        fields.textarea.value = fields.description.value;
        updatePreview();
    });
    fields.textarea.addEventListener('input', () => {
        fields.description.value = fields.textarea.value;
        autoGrow();
        updatePreview();
    });
    fields.title.addEventListener('input', updatePreview);

    // FILE HANDLING
    // Images are checked, then scaled down to a small JPEG so they fit in
    // browser storage. Only the resized copy is kept.
    const resizeImage = (file) => new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const picture = new Image();
        picture.onload = () => {
            URL.revokeObjectURL(url);
            const attempt = (width, quality) => {
                const scale = Math.min(1, width / picture.naturalWidth);
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
                const context = canvas.getContext('2d');
                context.fillStyle = '#151515';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(picture, 0, 0, canvas.width, canvas.height);
                return canvas.toDataURL('image/jpeg', quality);
            };
            let result = attempt(960, .82);
            if (result.length > DigiProxyDemo.LIMITS.imageChars) result = attempt(640, .7);
            if (result.length > DigiProxyDemo.LIMITS.imageChars) reject(new Error('too large'));
            else resolve(result);
        };
        picture.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('unreadable'));
        };
        picture.src = url;
    });

    imageButton.addEventListener('click', (event) => {
        event.preventDefault();
        fields.image.click();
    });

    fields.image.addEventListener('change', async () => {
        const file = fields.image.files && fields.image.files[0];
        fields.image.value = '';
        if (!file) return;
        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            DigiProxyUI.notify('Choose a JPG or PNG image.', 'error');
            return;
        }
        if (file.size > MAX_FILE_BYTES) {
            DigiProxyUI.notify('Choose an image under 2 MB.', 'error');
            return;
        }
        const request = ++reading;
        imageButton.textContent = 'Loading...';
        try {
            const source = await resizeImage(file);
            if (request !== reading) return;
            setPreviewImage(source);
            imageChanged = true;
        } catch {
            if (request !== reading) return;
            setPreviewImage(image);
            DigiProxyUI.notify('This image can’t be used. Try another JPG or PNG.', 'error');
        }
    });

    defaultImageButton.addEventListener('click', (event) => {
        event.preventDefault();
        reading += 1;
        setPreviewImage(null);
        imageChanged = true;
        imageButton.focus();
    });

    const fill = (item) => {
        reading += 1;
        DigiProxyUI.clearErrors(form);
        const today = DigiProxyDemo.toDateKey(Date.now());
        const week = DigiProxyDemo.toDateKey(Date.now() + 7 * DigiProxyDemo.DAY);
        fields.title.value = item ? item.title : '';
        fields.description.value = item ? item.description : '';
        fields.textarea.value = fields.description.value;
        fields.start.value = item ? item.start : today;
        fields.end.value = item ? item.end : week;
        setPreviewImage(item ? item.image : null);
        imageChanged = false;
        updatePreview();
        requestAnimationFrame(autoGrow);
    };

    DigiProxyUI.clearOnInput(form);

    const values = () => ({
        title: fields.title.value,
        description: description().value,
        start: fields.start.value,
        end: fields.end.value,
        image: imageChanged ? image : undefined,
    });

    const errorFields = () => ({ title: fields.title, description: description(), start: fields.start, end: fields.end, image: imageButton });

    return { form, fill, values, errorFields, cancelReading: () => { reading += 1; } };
};

const addForm = setupForm('add', popupAdd);
const changeForm = setupForm('change', popupChange);
const addDialog = DigiProxyAdmin.popup(popupAdd, { onClose: addForm.cancelReading });
const changeDialog = DigiProxyAdmin.popup(popupChange, { onClose: changeForm.cancelReading });
let selectedAnnouncementId = null;

document.querySelectorAll('.button-add-announcement').forEach((button) => {
    button.addEventListener('click', () => {
        addForm.fill(null);
        addDialog.open(button);
    });
});

announcementsTable.container.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    const item = announcements().find((announcement) => announcement.id === +button.dataset.id);
    if (!item) {
        DigiProxyUI.notify('This announcement no longer exists.', 'error');
        announcementsTable.render();
        return;
    }

    if (button.classList.contains('button-edit')) {
        selectedAnnouncementId = item.id;
        changeForm.fill(item);
        changeDialog.open(button);
    } else if (button.classList.contains('button-delete')) {
        const confirmed = await DigiProxyUI.confirm({
            title: 'Remove announcement',
            text: `Remove “${item.title}”? It will disappear from customer dashboards.`,
        });
        if (!confirmed) return;
        const result = store.deleteAnnouncement(item.id);
        announcementsTable.render();
        DigiProxyUI.notify(result.ok ? 'Announcement removed.' : result.error, result.ok ? 'success' : 'error');
    }
});

const saveMessage = (announcement, action) => {
    const status = store.announcementStatus(announcement);
    if (status === 'active') return `Announcement ${action}. It’s now showing on customer dashboards.`;
    if (status === 'scheduled') return `Announcement ${action}. It will show from ${DigiProxyDemo.formatDateKey(announcement.start)}.`;
    return `Announcement ${action}. Its end date has passed, so customers won’t see it.`;
};

addForm.form.addEventListener('submit', (event) => {
    event.preventDefault();
    DigiProxyUI.clearErrors(addForm.form);
    const result = store.addAnnouncement(addForm.values());
    if (!result.ok) {
        DigiProxyAdmin.showError(addForm.form, addForm.errorFields(), result);
        return;
    }
    addDialog.close();
    announcementsTable.render();
    DigiProxyUI.notify(saveMessage(result.announcement, 'added'));
});

changeForm.form.addEventListener('submit', (event) => {
    event.preventDefault();
    DigiProxyUI.clearErrors(changeForm.form);
    const result = store.updateAnnouncement(selectedAnnouncementId, changeForm.values());
    if (!result.ok) {
        DigiProxyAdmin.showError(changeForm.form, changeForm.errorFields(), result);
        return;
    }
    changeDialog.close();
    announcementsTable.render();
    DigiProxyUI.notify(saveMessage(result.announcement, 'saved'));
});

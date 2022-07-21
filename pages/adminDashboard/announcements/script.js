const addAnnouncementButtons = Array.from(document.querySelectorAll('.button-add-announcement'));
const addCouponButtons = Array.from(document.querySelectorAll('.button-add-coupon'));
const infoLines = Array.from(document.querySelectorAll('.info-line'));
const infoLinesContainer = document.querySelector('.info-lines');

const addImageButton = document.querySelector('.popup-add .button-add-image');
const changeImageButton = document.querySelector('.popup-change .button-add-image');

const addSetImageToDefaultButton = document.querySelector('.popup-add .button-image-to-default');
const addSetImageToDefaultButtonContainer = document.querySelector('.popup-add .button-image-container');

const changeSetImageToDefaultButton = document.querySelector('.popup-change .button-image-to-default');
const changeSetImageToDefaultButtonContainer = document.querySelector('.popup-change .button-image-container');

const addTitleInput = document.getElementById('addTitleInput');
const addDescriptionInput = document.getElementById('addDescriptionInput');
const addDescriptionTextarea = document.getElementById('addDescriptionTextarea');
const addImageInput = document.getElementById('addImageInput');

const changeTitleInput = document.getElementById('changeTitleInput');
const changeDescriptionInput = document.getElementById('changeDescriptionInput');
const changeDescriptionTextarea = document.getElementById('changeDescriptionTextarea');
const changeImageInput = document.getElementById('changeImageInput');

const addAnnouncement = document.querySelector('.popup-add .announcement');
const addAnnouncementTitle = document.querySelector('.popup-add .announcement-title');
const addAnnouncementDescription = document.querySelector('.popup-add .announcement-description');

const changeAnnouncement = document.querySelector('.popup-change .announcement');
const changeAnnouncementTitle = document.querySelector('.popup-change .announcement-title');
const changeAnnouncementDescription = document.querySelector('.popup-change .announcement-description');

const popupAdd = document.querySelector('.popup-add');
const popupChange = document.querySelector('.popup-change');

searchInput.addEventListener('input', () => {
    const search = searchInput.value.toLowerCase();

    infoLines.forEach(el => {
        const id = el.querySelector('.column.id').textContent.toLowerCase();
        const title = el.querySelector('.column.title').textContent.toLowerCase();
        const description = el.querySelector('.column.description').textContent.toLowerCase();
        const startDate = el.querySelector('.column.start-date').textContent.toLowerCase();
        const endDate = el.querySelector('.column.end-date').textContent.toLowerCase();

        if (!id.includes(search) && !title.includes(search) && !description.includes(search) && 
         !startDate.includes(search) && !endDate.includes(search)) {
            el.classList.add('hidden');
        } else {
            if (!el.classList.contains('hidden')) return;
            el.classList.remove('hidden');
        }
    })
});

// GROW TEXTAREA ON TEXT WRAP
const autoGrow = (event) => {
    const target = event.target;
    target.style.height = "5px";
    target.style.height = (target.scrollHeight) + "px";
};

addDescriptionTextarea.addEventListener('input', autoGrow);
changeDescriptionTextarea.addEventListener('input', autoGrow);

const togglePopup = (popup) => {
    popup.classList.toggle('closed');
    popup.classList.toggle('opened');
};

addAnnouncementButtons.forEach(button => {
    button.addEventListener('click', () => {
        togglePopup(popupAdd);
    });
});

infoLinesContainer.addEventListener('click', (event) => {
    const target = event.target;
    if (target.classList.contains('button-edit')) {
        togglePopup(popupChange);

        const infoLine = target.closest('.info-line');
        changeTitleInput.value = infoLine.querySelector('.column.title').textContent;
        changeDescriptionInput.value = infoLine.querySelector('.column.description').textContent;
        changeDescriptionTextarea.value = infoLine.querySelector('.column.description').textContent;
        changeAnnouncementTitle.textContent = changeTitleInput.value;
        changeAnnouncementDescription.textContent = changeDescriptionInput.value;
    }
});

addTitleInput.addEventListener('input', () => {
    addAnnouncementTitle.textContent = addTitleInput.value;
});

addDescriptionInput.addEventListener('input', () => {
    addAnnouncementDescription.textContent = addDescriptionInput.value;
});

addDescriptionTextarea.addEventListener('input', () => {
    addAnnouncementDescription.textContent = addDescriptionTextarea.value;
});

changeTitleInput.addEventListener('input', () => {
    changeAnnouncementTitle.textContent = changeTitleInput.value;
});

changeDescriptionInput.addEventListener('input', () => {
    changeAnnouncementDescription.textContent = changeDescriptionInput.value;
});

changeDescriptionTextarea.addEventListener('input', () => {
    changeAnnouncementDescription.textContent = changeDescriptionTextarea.value;
});

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// FILE HANDLING
let selctedFile = null;
let bannerSrc = null;

// FILE READER
const fileReader = new FileReader();

fileReader.onload = (event) => {
    // GET NEW AVATAR SOURCE
    bannerSrc = event.target.result;

    if (popupAdd.classList.contains('opened')) {
        addAnnouncement.classList.add('announcement-with-background');
        addAnnouncement.style.backgroundImage = `url(${bannerSrc})`;
        addSetImageToDefaultButtonContainer.classList.remove('hidden');
    } else if (popupChange.classList.contains('opened')) {
        changeAnnouncement.classList.add('announcement-with-background');
        changeAnnouncement.style.backgroundImage = `url(${bannerSrc})`;
        changeSetImageToDefaultButtonContainer.classList.remove('hidden');
    }
};

// TRIGGER FILE SELECTION
const triggerAddFileSelection = (event) => {
    event.preventDefault();
    addImageInput.click();
};

const triggerChangeFileSelection = (event) => {
    event.preventDefault();
    changeImageInput.click();
};

// // EVENT IF FILE IS SELECTED
const fileChanged = (event) => {
    const files = event.target.files || event.dataTransfer.files;
    if (files.length) {
        selctedFile = files[0];
    } else {
        selctedFile = files;
    }

    if (selctedFile?.name) {
        fileReader.readAsDataURL(selctedFile);
    }
};

// EVENT IF FILE IS CLEARED
const fileCleared = (popup, delay) => {
    changeImageInput.value = null;
    changeImageInput.values = [];
    selctedFile = null;
    bannerSrc = null;

    setTimeout(() => {
        if (popup === 'add') {
            addAnnouncement.classList.remove('announcement-with-background');
            addAnnouncement.style.backgroundImage = '';
            addSetImageToDefaultButtonContainer.classList.add('hidden');
        } else if (popup === 'change') {
            changeAnnouncement.classList.remove('announcement-with-background');
            changeAnnouncement.style.backgroundImage = '';
            changeSetImageToDefaultButtonContainer.classList.add('hidden');
        }
    }, delay);
};

addImageButton.addEventListener('click', triggerAddFileSelection);
changeImageButton.addEventListener('click', triggerChangeFileSelection);

addImageInput.addEventListener('input', fileChanged);
changeImageInput.addEventListener('input', fileChanged);

addSetImageToDefaultButton.addEventListener('click', (event) => {
    event.preventDefault();
    fileCleared('add', 0);
});

changeSetImageToDefaultButton.addEventListener('click', (event) => {
    event.preventDefault();
    fileCleared('change', 0);
});

popupChange.addEventListener('click', (event) => {
    const target = event.target.classList;
    if (!target.contains('button-back') && !target.contains('popup-change')) return;
    event.preventDefault();
    togglePopup(popupChange);
    fileCleared('change', 250);
});

popupAdd.addEventListener('click', (event) => {
    const target = event.target.classList;
    if (!target.contains('button-back') && !target.contains('popup-add')) return;
    event.preventDefault();
    togglePopup(popupAdd);
    fileCleared('add', 250);
});
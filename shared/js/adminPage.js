///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ADMIN TABLES
// Builds the desktop row and the mobile card of every record from the same
// data, so both always show the same values, and filters them with the
// search field. Rows are rebuilt after each change instead of keeping stale
// element lists around.
(function () {
    const ui = window.DigiProxyUI;

    const iconUrl = (name) => DigiProxyDemo.url(`assets/svg/${name}`);

    const table = ({ columns, mobileLines, buttons = [], rowClass = '', emptyText, records }) => {
        const container = document.querySelector('.info-lines');
        const searchInput = document.getElementById('searchInput');
        searchInput.setAttribute('aria-label', 'Search');
        searchInput.setAttribute('aria-controls', 'adminRows');
        container.id = 'adminRows';
        const status = ui.el('p', 'visually-hidden');
        status.setAttribute('aria-live', 'polite');
        container.after(status);

        const cell = (column, record) => {
            const value = column.value(record);
            return value instanceof Node ? value : document.createTextNode(String(value));
        };

        const text = (column, record) => {
            const value = column.value(record);
            return (value instanceof Node ? value.textContent : String(value)).toLowerCase();
        };

        const buildRow = (record) => {
            const line = ui.el('div', `line info-line ${rowClass}`);
            line.dataset.id = record.id;

            const left = ui.el('div', 'desktop left');
            columns.forEach((column) => {
                const span = ui.el('span', `column ${column.className} ${column.key}`);
                span.append(cell(column, record));
                left.append(span);
            });
            line.append(left);

            const mobileLine = (keys, className) => {
                const row = ui.el('div', `mobile mobile-line ${className}`);
                keys.forEach((key) => {
                    const column = columns.find((item) => item.key === key);
                    const mobileColumn = ui.el('div', `mobile-column ${key}`);
                    const value = ui.el('span', 'text');
                    value.append(cell(column, record));
                    mobileColumn.append(ui.el('span', 'subtitle', key === 'id' ? 'ID:' : column.label), value);
                    row.append(mobileColumn);
                });
                return row;
            };
            line.append(mobileLine(['id'], 'first-line'));
            mobileLines.forEach((keys, index) => line.append(mobileLine(keys, index === 0 ? 'second-line' : 'third-line')));

            if (buttons.length) {
                const actions = ui.el('span', 'right column column-seven edit-buttons');
                buttons.forEach((button) => {
                    const element = ui.el('button', button.className);
                    element.type = 'button';
                    element.dataset.id = record.id;
                    element.setAttribute('aria-label', button.label(record));
                    const icon = ui.el('img', 'icon');
                    icon.src = iconUrl(button.icon);
                    icon.alt = '';
                    element.append(icon);
                    actions.append(element);
                });
                line.append(actions);
            }
            return line;
        };

        const render = () => {
            const search = searchInput.value.trim().toLowerCase();
            const all = records();
            const visible = all.filter((record) => !search || columns.some((column) => text(column, record).includes(search)));
            if (visible.length) {
                container.replaceChildren(...visible.map(buildRow));
            } else {
                container.replaceChildren(ui.el('p', 'info-empty', search ? emptyText : 'Nothing here yet.'));
            }
            status.textContent = search ? `${visible.length} of ${all.length} shown` : '';
        };

        searchInput.addEventListener('input', render);
        window.addEventListener('digiproxy:change', render);
        render();
        return { render, container };
    };

    // Closes a popup with its Back button and keeps it accessible.
    const popup = (element, options) => {
        const dialog = ui.popup(element, options);
        element.querySelectorAll('.button-back').forEach((button) => {
            button.type = 'button';
            button.addEventListener('click', (event) => {
                event.preventDefault();
                dialog.close();
            });
        });
        return dialog;
    };

    // Shows a validation error next to the field named by the service.
    const showError = (form, fields, result) => {
        const field = fields[result.field];
        if (field) {
            ui.fieldError(field, result.error);
            field.focus();
        } else {
            ui.notify(result.error, 'error');
        }
    };

    window.DigiProxyAdmin = { table, popup, showError, iconUrl };
})();

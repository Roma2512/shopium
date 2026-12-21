/* =====================================================
   ОФОРМЛЕНИЕ ЗАКАЗА: ВЫБОР АДРЕСА И ТЕСТОВАЯ ОПЛАТА
   Отдельный скрипт. Подключается только на страницах,
   где есть оформление заказа (профиль, карточка товара).
   ===================================================== */
(function (window, document) {
    'use strict';

    const ADDRESSES_KEY = 'shopium_checkout_addresses';
    const LAST_ADDRESS_KEY = 'shopium_checkout_last_address';
    const MAX_SAVED_ADDRESSES = 10;

    function readAddresses() {
        try {
            const raw = window.localStorage.getItem(ADDRESSES_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed)
                ? parsed.filter((item) => typeof item === 'string' && item.trim())
                : [];
        } catch (e) {
            return [];
        }
    }

    function saveAddresses(addresses) {
        try {
            window.localStorage.setItem(ADDRESSES_KEY, JSON.stringify(addresses));
        } catch (e) { /* localStorage may be unavailable */ }
    }

    function readLastAddress() {
        try {
            return window.localStorage.getItem(LAST_ADDRESS_KEY) || '';
        } catch (e) {
            return '';
        }
    }

    function saveLastAddress(address) {
        try {
            window.localStorage.setItem(LAST_ADDRESS_KEY, address);
        } catch (e) { /* localStorage may be unavailable */ }
    }

    function open(options) {
        const opts = options || {};

        return new Promise((resolve) => {
            let settled = false;
            let processing = false;
            let savedAddresses = readAddresses();
            const previousFocus = document.activeElement;

            const overlay = document.createElement('div');
            overlay.className = 'checkout-overlay';

            const dialog = document.createElement('div');
            dialog.className = 'checkout-dialog';
            dialog.setAttribute('role', 'dialog');
            dialog.setAttribute('aria-modal', 'true');
            dialog.setAttribute('aria-labelledby', 'checkoutDialogTitle');

            const finish = (result) => {
                if (settled) return;
                settled = true;
                document.removeEventListener('keydown', onKeyDown, true);
                overlay.remove();
                if (previousFocus && typeof previousFocus.focus === 'function') {
                    previousFocus.focus();
                }
                resolve(result);
            };

            const onKeyDown = (event) => {
                if (event.key === 'Escape' && !processing) {
                    event.preventDefault();
                    finish(null);
                }
            };

            /* Заголовок */
            const header = document.createElement('div');
            header.className = 'checkout-header';

            const title = document.createElement('h2');
            title.className = 'checkout-title';
            title.id = 'checkoutDialogTitle';
            title.textContent = opts.title || 'Оформление заказа';
            header.appendChild(title);

            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'checkout-close';
            closeBtn.setAttribute('aria-label', 'Закрыть');
            closeBtn.textContent = '×';
            closeBtn.addEventListener('click', () => {
                if (!processing) finish(null);
            });
            header.appendChild(closeBtn);
            dialog.appendChild(header);

            if (opts.summary) {
                const summary = document.createElement('p');
                summary.className = 'checkout-summary';
                summary.textContent = opts.summary;
                dialog.appendChild(summary);
            }

            const form = document.createElement('form');
            form.className = 'checkout-form';
            form.noValidate = true;

            /* Адрес доставки */
            const addressSection = document.createElement('section');
            addressSection.className = 'checkout-section';

            const addressTitle = document.createElement('h3');
            addressTitle.className = 'checkout-section-title';
            addressTitle.textContent = 'Адрес доставки';
            addressSection.appendChild(addressTitle);

            const addressList = document.createElement('div');
            addressList.className = 'checkout-address-list';
            addressSection.appendChild(addressList);

            const newAddressWrap = document.createElement('div');
            newAddressWrap.className = 'checkout-new-address';

            const newAddressLabel = document.createElement('label');
            newAddressLabel.className = 'form-label';
            newAddressLabel.setAttribute('for', 'checkoutNewAddress');
            newAddressLabel.textContent = 'Новый адрес';
            newAddressWrap.appendChild(newAddressLabel);

            const newAddressInput = document.createElement('textarea');
            newAddressInput.id = 'checkoutNewAddress';
            newAddressInput.className = 'form-textarea checkout-new-address-input';
            newAddressInput.rows = 3;
            newAddressInput.placeholder = 'Город, улица, дом, квартира';
            newAddressWrap.appendChild(newAddressInput);

            const saveAddressLabel = document.createElement('label');
            saveAddressLabel.className = 'checkout-checkbox';
            const saveAddressInput = document.createElement('input');
            saveAddressInput.type = 'checkbox';
            saveAddressInput.checked = true;
            saveAddressLabel.appendChild(saveAddressInput);
            const saveAddressText = document.createElement('span');
            saveAddressText.textContent = 'Сохранить адрес для следующих заказов';
            saveAddressLabel.appendChild(saveAddressText);
            newAddressWrap.appendChild(saveAddressLabel);

            addressSection.appendChild(newAddressWrap);
            form.appendChild(addressSection);

            const initialSaved = savedAddresses.slice();
            const lastAddress = readLastAddress();
            let defaultChoice = '__new__';
            if (initialSaved.length) {
                defaultChoice = initialSaved.includes(lastAddress)
                    ? lastAddress
                    : initialSaved[0];
            }

            function renderAddressOptions(selectedValue) {
                addressList.innerHTML = '';

                savedAddresses.forEach((address) => {
                    const label = document.createElement('label');
                    label.className = 'checkout-address-option';

                    const radio = document.createElement('input');
                    radio.type = 'radio';
                    radio.name = 'checkoutAddressChoice';
                    radio.value = address;
                    radio.checked = selectedValue === address;

                    const text = document.createElement('span');
                    text.className = 'checkout-address-text';
                    text.textContent = address;

                    label.appendChild(radio);
                    label.appendChild(text);
                    addressList.appendChild(label);
                });

                const newLabel = document.createElement('label');
                newLabel.className = 'checkout-address-option';

                const newRadio = document.createElement('input');
                newRadio.type = 'radio';
                newRadio.name = 'checkoutAddressChoice';
                newRadio.value = '__new__';
                newRadio.checked = selectedValue === '__new__';

                const newText = document.createElement('span');
                newText.className = 'checkout-address-text';
                newText.textContent = 'Другой адрес';

                newLabel.appendChild(newRadio);
                newLabel.appendChild(newText);
                addressList.appendChild(newLabel);

                newAddressWrap.classList.toggle('hidden', selectedValue !== '__new__');
            }

            addressList.addEventListener('change', (event) => {
                const radio = event.target.closest('input[name="checkoutAddressChoice"]');
                if (!radio) return;
                newAddressWrap.classList.toggle('hidden', radio.value !== '__new__');
                clearError();
                if (radio.value === '__new__') {
                    setTimeout(() => newAddressInput.focus(), 0);
                }
            });
            newAddressInput.addEventListener('input', clearError);

            renderAddressOptions(defaultChoice);

            /* Ошибка и кнопки */
            const errorEl = document.createElement('div');
            errorEl.className = 'checkout-error hidden';
            errorEl.setAttribute('role', 'alert');
            form.appendChild(errorEl);

            const actions = document.createElement('div');
            actions.className = 'checkout-actions';

            /* Тестовая оплата имитируется на стороне браузера */
            const testHint = document.createElement('div');
            testHint.className = 'checkout-hint';
            testHint.textContent = 'Оплата тестовая: реальные деньги не списываются.';
            form.insertBefore(testHint, errorEl);

            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-outline';
            cancelBtn.textContent = 'Отмена';
            cancelBtn.addEventListener('click', () => {
                if (!processing) finish(null);
            });
            actions.appendChild(cancelBtn);

            const payBtn = document.createElement('button');
            payBtn.type = 'submit';
            payBtn.className = 'btn btn-primary';
            payBtn.textContent = 'Оплатить и оформить';
            actions.appendChild(payBtn);

            form.appendChild(actions);
            dialog.appendChild(form);
            overlay.appendChild(dialog);

            function showError(message) {
                errorEl.textContent = message;
                errorEl.classList.remove('hidden');
            }

            function clearError() {
                errorEl.textContent = '';
                errorEl.classList.add('hidden');
            }

            function validateAddress() {
                const choice = form.querySelector('input[name="checkoutAddressChoice"]:checked');
                if (!choice) return '';
                if (choice.value !== '__new__') return choice.value;
                const address = newAddressInput.value.trim();
                if (address.length < 5) return '';
                return address;
            }

            function applyAddress(selectedValue) {
                if (selectedValue === '__new__') {
                    const address = newAddressInput.value.trim();
                    if (saveAddressInput.checked && !savedAddresses.includes(address)) {
                        savedAddresses = [address].concat(savedAddresses).slice(0, MAX_SAVED_ADDRESSES);
                        saveAddresses(savedAddresses);
                    }
                    return address;
                }
                return selectedValue;
            }

            const controls = [newAddressInput, saveAddressInput, cancelBtn, closeBtn];

            form.addEventListener('submit', (event) => {
                event.preventDefault();
                if (processing) return;
                clearError();

                const address = validateAddress();
                if (!address) {
                    showError('Укажите адрес доставки (минимум 5 символов)');
                    const newRadio = form.querySelector('input[name="checkoutAddressChoice"][value="__new__"]');
                    if (newRadio && !newRadio.checked) {
                        newRadio.checked = true;
                        newAddressWrap.classList.remove('hidden');
                    }
                    newAddressInput.focus();
                    return;
                }

                processing = true;
                controls.forEach((el) => { el.disabled = true; });
                payBtn.disabled = true;
                payBtn.textContent = 'Проведение оплаты…';

                const finalAddress = applyAddress(address);
                saveLastAddress(finalAddress);

                setTimeout(() => {
                    finish({
                        address: finalAddress,
                        payment: {
                            method: 'test',
                            test: true
                        }
                    });
                }, 800);
            });

            overlay.addEventListener('mousedown', (event) => {
                if (event.target === overlay && !processing) finish(null);
            });

            document.addEventListener('keydown', onKeyDown, true);
            document.body.appendChild(overlay);
            overlay.classList.add('active');

            setTimeout(() => {
                if (!processing && !settled) {
                    if (defaultChoice === '__new__') newAddressInput.focus();
                    else {
                        const checked = form.querySelector('input[name="checkoutAddressChoice"]:checked');
                        if (checked) checked.focus();
                    }
                }
            }, 50);
        });
    }

    window.ShopiumCheckout = { open };

    if (window.Shopium) {
        window.Shopium.checkout = open;
    }
})(window, document);

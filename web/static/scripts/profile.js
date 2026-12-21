// --- Вкладки ---
function switchTab(tabName, btn) {
    document.querySelectorAll('.tab-content').forEach((el) => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach((el) => el.classList.remove('active'));

    const content = document.getElementById('tab-' + tabName);
    if (content) content.classList.add('active');
    if (btn) btn.classList.add('active');
}

function logout() {
    ['token', 'auth_token', 'access_token'].forEach((name) => {
        document.cookie = name + '=; path=/; max-age=0; samesite=Lax';
    });
    window.location.href = '/';
}

function recalcCartTotal() {
    const totalEl = document.getElementById('cartTotal');
    if (!totalEl) return;

    let total = 0;
    document.querySelectorAll('.cart-item').forEach((card) => {
        const price = parseFloat(card.dataset.price || '0');
        const qtyEl = card.querySelector('.qty-value');
        const qty = qtyEl ? parseInt(qtyEl.textContent, 10) || 0 : 0;
        total += price * qty;
    });
    totalEl.textContent = Shopium.formatRub(total);
}

function removeCartCard(card) {
    const list = card.closest('.item-list');
    card.remove();
    recalcCartTotal();

    if (list && !list.querySelector('.cart-item')) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'В вашей корзине пока нет товаров';
        list.replaceWith(empty);

        const total = document.querySelector('.cart-total');
        if (total) total.classList.add('hidden');

        const orderAllBtn = document.getElementById('btnOrderAll');
        if (orderAllBtn) orderAllBtn.classList.add('hidden');
    }
}

async function removeCartItem(cid, btn) {
    const card = btn.closest('.cart-item');
    if (!card) return;

    const token = Shopium.getToken();
    if (!token) {
        Shopium.showToast('Войдите в аккаунт', 'error');
        return;
    }

    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Удаление…';

    try {
        const data = await Shopium.api({
            mode: 'set_quantity',
            token: token,
            cid: Number(cid),
            quantity: 0
        });

        if (!data || !data.ok) {
            Shopium.showToast('Не удалось удалить товар', 'error');
            btn.disabled = false;
            btn.textContent = original;
            return;
        }

        removeCartCard(card);
        Shopium.showToast('Товар удалён из корзины', 'success');
    } catch (e) {
        console.error('remove cart item error:', e);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        btn.disabled = false;
        btn.textContent = original;
    }
}

async function updateQuantity(stepper, delta) {
    const card = stepper.closest('.cart-item');
    if (!card) return;

    const cid = stepper.dataset.cid || card.dataset.cid;
    const valueEl = stepper.querySelector('.qty-value');
    const minusBtn = stepper.querySelector('.qty-minus');
    const plusBtn = stepper.querySelector('.qty-plus');

    const stock = parseInt(card.dataset.stock || '999', 10);
    const price = parseFloat(card.dataset.price || '0');
    const current = parseInt(valueEl.textContent, 10) || 1;
    const next = current + delta;

    if (next < 0) return;
    if (stock && next > stock) {
        Shopium.showToast('На складе только ' + stock + ' шт.', 'error');
        return;
    }

    const token = Shopium.getToken();
    if (!token) {
        Shopium.showToast('Войдите в аккаунт', 'error');
        return;
    }

    stepper.classList.add('loading');
    valueEl.textContent = next;

    try {
        const data = await Shopium.api({
            mode: 'set_quantity',
            token: token,
            cid: Number(cid),
            quantity: next
        });

        if (!data || !data.ok) {
            valueEl.textContent = current;
            Shopium.showToast('Не удалось изменить количество', 'error');
            return;
        }

        if (next === 0) {
            removeCartCard(card);
            Shopium.showToast('Товар удалён из корзины', 'success');
            return;
        }

        const itemTotalEl = card.querySelector('.item-total');
        if (itemTotalEl) itemTotalEl.textContent = Shopium.formatRub(price * next);
        recalcCartTotal();

        minusBtn.disabled = false;
        plusBtn.disabled = stock ? next >= stock : false;
    } catch (e) {
        console.error('set_quantity error:', e);
        valueEl.textContent = current;
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
    } finally {
        stepper.classList.remove('loading');
    }
}

async function orderAll() {
    const btn = document.getElementById('btnOrderAll');
    if (!btn) return;

    const token = Shopium.getToken();
    if (!token) {
        Shopium.showToast('Войдите в аккаунт', 'error');
        return;
    }

    const checkout = await ShopiumCheckout.open({
        title: 'Оформление заказа',
        summary: 'Оплата всех товаров из корзины'
    });
    if (!checkout) return;

    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Оформление…';

    try {
        const data = await Shopium.api({
            mode: 'order_cart',
            token: token,
            address: checkout.address
        });

        if (data && data.ok) {
            Shopium.showToast('Заказ оформлен!', 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            Shopium.showToast('Не удалось оформить заказ', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    } catch (e) {
        console.error('order_cart error:', e);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        btn.disabled = false;
        btn.textContent = original;
    }
}

async function buySingle(pid, cid, btn) {
    const token = Shopium.getToken();
    if (!token) {
        Shopium.showToast('Войдите в аккаунт', 'error');
        return;
    }

    const checkout = await ShopiumCheckout.open({
        title: 'Оформление заказа',
        summary: 'Покупка товара из корзины'
    });
    if (!checkout) return;

    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = '...';

    try {
        const qtyEl = document.getElementById('item-quantity-' + cid);
        const quantity = parseInt(qtyEl ? qtyEl.textContent : '1', 10) || 1;
        const data = await Shopium.api({
            mode: 'order',
            token: token,
            pid: pid,
            quantity: quantity,
            address: checkout.address
        });

        if (data && data.ok) {
            Shopium.showToast('Заказ оформлен!', 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            Shopium.showToast('Не удалось оформить заказ', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    } catch (e) {
        console.error('order error:', e);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        btn.disabled = false;
        btn.textContent = original;
    }
}

async function saveSettings(e) {
    e.preventDefault();

    const token = Shopium.getToken();
    if (!token) {
        Shopium.showToast('Войдите в аккаунт', 'error');
        return;
    }

    const username = document.getElementById('setUsername').value.trim();
    const email = document.getElementById('setEmail').value.trim();
    const currPass = document.getElementById('setCurrentPassword').value;
    const newPass = document.getElementById('setNewPassword').value;

    if (!username || username.length < 2 || username.length > 32) {
        Shopium.showToast('Имя пользователя: от 2 до 32 символов', 'error');
        return;
    }
    if (username.includes('@')) {
        Shopium.showToast('Имя пользователя не должно содержать @', 'error');
        return;
    }
    if (!email || !email.includes('@') || !email.split('@').pop().includes('.')) {
        Shopium.showToast('Введите корректный email', 'error');
        return;
    }
    if (newPass && !currPass) {
        Shopium.showToast('Введите текущий пароль для смены', 'error');
        return;
    }
    if (currPass && !newPass) {
        Shopium.showToast('Введите новый пароль', 'error');
        return;
    }
    if (newPass && newPass.length < 6) {
        Shopium.showToast('Новый пароль должен быть не менее 6 символов', 'error');
        return;
    }

    const btn = e.target.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Сохранение…';

    try {
        const d1 = await Shopium.api({ mode: 'settings', token, username, email });
        if (!d1 || !d1.ok) {
            Shopium.showToast('Не удалось сохранить данные профиля', 'error');
            return;
        }

        if (newPass) {
            const d2 = await Shopium.api({
                mode: 'password',
                token,
                password: currPass,
                new_password: newPass
            });
            if (!d2 || !d2.ok) {
                if (d2 && d2.err === 0) Shopium.showToast('Неверный текущий пароль', 'error');
                else if (d2 && d2.err === 1) Shopium.showToast('Пароль должен быть не менее 6 символов', 'error');
                else Shopium.showToast('Не удалось изменить пароль', 'error');
                return;
            }
        }

        Shopium.showToast('Настройки сохранены', 'success');
        setTimeout(() => location.reload(), 800);
    } catch (err) {
        console.error('saveSettings error:', err);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = original;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab, btn));
    });

    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.qty-btn');
        if (btn) {
            const stepper = btn.closest('.qty-stepper');
            if (!stepper) return;
            if (btn.classList.contains('qty-minus')) updateQuantity(stepper, -1);
            else if (btn.classList.contains('qty-plus')) updateQuantity(stepper, +1);
            return;
        }

        const removeBtn = e.target.closest('[data-action="remove-cart"]');
        if (removeBtn) {
            removeCartItem(Number(removeBtn.dataset.cid), removeBtn);
            return;
        }

        const buyBtn = e.target.closest('[data-action="buy"]');
        if (buyBtn) {
            buySingle(Number(buyBtn.dataset.pid), Number(buyBtn.dataset.cid), buyBtn);
        }
    });

    const btn = document.getElementById('btnOrderAll');
    if (btn) btn.addEventListener('click', orderAll);

    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) settingsForm.addEventListener('submit', saveSettings);

    const logoutBtn = document.getElementById('btnLogout');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    initAvatarUpload();

    recalcCartTotal();
});

function initAvatarUpload() {
    const fileInput = document.getElementById('settingsAvatarFile');
    const preview = document.getElementById('settingsAvatarPreview');
    const chooseLabel = document.getElementById('settingsAvatarChooseLabel');
    const chooseText = document.getElementById('settingsAvatarChooseText');

    if (!fileInput || !preview) return;

    let uploading = false;

    fileInput.addEventListener('change', async () => {
        if (uploading) return;

        const file = fileInput.files && fileInput.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            Shopium.showToast('Выберите изображение', 'error');
            fileInput.value = '';
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            Shopium.showToast('Файл больше 5 МБ', 'error');
            fileInput.value = '';
            return;
        }

        const token = Shopium.getToken();
        if (!token) {
            Shopium.showToast('Войдите в аккаунт', 'error');
            fileInput.value = '';
            return;
        }

        const previousSrc = preview.src;

        try {
            const dataUrl = await Shopium.readFileAsDataURL(file);
            preview.src = dataUrl;

            uploading = true;
            fileInput.disabled = true;
            if (chooseLabel) chooseLabel.classList.add('loading');
            if (chooseText) chooseText.textContent = 'Загрузка…';

            const data = await Shopium.api({
                mode: 'avatar',
                token: token,
                avatar: dataUrl
            });

            if (!data || !data.ok) {
                preview.src = previousSrc;
                Shopium.showToast('Не удалось загрузить аватар', 'error');
                return;
            }

            const newUrl = data.avatar
                ? Shopium.avatarUrl(data.avatar) + '?t=' + Date.now()
                : preview.src;

            preview.src = newUrl;
            const profileAvatar = document.getElementById('profileAvatar');
            if (profileAvatar) profileAvatar.src = newUrl;
            const navbarAvatar = document.querySelector('.navbar .avatar img');
            if (navbarAvatar) navbarAvatar.src = newUrl;

            Shopium.showToast('Аватар обновлён', 'success');
        } catch (err) {
            console.error('avatar upload error:', err);
            preview.src = previousSrc;
            Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        } finally {
            uploading = false;
            fileInput.disabled = false;
            fileInput.value = '';
            if (chooseLabel) chooseLabel.classList.remove('loading');
            if (chooseText) chooseText.innerHTML = Shopium.iconHtml('camera') + ' Выбрать изображение';
        }
    });
}

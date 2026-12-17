function switchTab(tabName, btn) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));

    document.getElementById('tab-' + tabName).classList.add('active');
    if (btn) btn.classList.add('active');
}

// --- Чтение токена из cookie ---
function readCookie(name) {
    const match = document.cookie.match(
        new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)')
    );
    return match ? decodeURIComponent(match[1]) : '';
}
function getToken() {
    return readCookie('token') || readCookie('auth_token') || readCookie('access_token') || '';
}

// --- Toast ---
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => { toast.className = 'toast ' + type; }, 3000);
}

// --- Выход из аккаунта ---
function logout() {
    ["token", "auth_token", "access_token"].forEach(name => {
        document.cookie = name + "=; path=/; max-age=0; samesite=Lax";
    });
    window.location.href = "/";
}

// --- Формат цены ---
function formatRub(n) {
    return Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₽';
}

// --- Пересчёт итога корзины ---
function recalcCartTotal() {
    const totalEl = document.getElementById('cartTotal');
    if (!totalEl) return;

    let total = 0;
    document.querySelectorAll('.cart-item').forEach(card => {
        const price = parseFloat(card.dataset.price || '0');
        const qtyEl = card.querySelector('.qty-value');
        const qty = qtyEl ? parseInt(qtyEl.textContent, 10) || 0 : 0;
        total += price * qty;
    });
    totalEl.textContent = formatRub(total);
}

// --- Изменение количества ---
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
        showToast('На складе только ' + stock + ' шт.', 'error');
        return;
    }

    const token = getToken();
    if (!token) {
        showToast('Войдите в аккаунт', 'error');
        return;
    }

    // Оптимистично обновляем UI
    stepper.classList.add('loading');
    valueEl.textContent = next;

    try {
        const res = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'set_quantity',
                token: token,
                cid: Number(cid),
                quantity: next
            })
        });
        const data = await res.json();

        if (!data || !data.ok) {
            // откат
            valueEl.textContent = current;
            showToast('Не удалось изменить количество', 'error');
            stepper.classList.remove('loading');
            return;
        }

        // Обновляем сумму позиции и итог
        const itemTotalEl = card.querySelector('.item-total');
        if (itemTotalEl) itemTotalEl.textContent = formatRub(price * next);
        recalcCartTotal();

        // Кнопки − / +
        minusBtn.disabled = next <= 0;
        plusBtn.disabled = stock ? next >= stock : false;

    } catch (e) {
        console.error('set_quantity error:', e);
        valueEl.textContent = current;
        showToast('Ошибка сети. Попробуйте позже.', 'error');
    } finally {
        stepper.classList.remove('loading');
    }
}

// --- Делегирование кликов по степперам ---
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;
    const stepper = btn.closest('.qty-stepper');
    if (!stepper) return;

    if (btn.classList.contains('qty-minus')) {
        updateQuantity(stepper, -1);
    } else if (btn.classList.contains('qty-plus')) {
        updateQuantity(stepper, +1);
    }
});

// --- Оформление всей корзины ---
async function orderAll() {
    const btn = document.getElementById('btnOrderAll');
    if (!btn) return;

    const token = getToken();
    if (!token) {
        showToast('Войдите в аккаунт', 'error');
        return;
    }

    if (!confirm('Оформить заказ на все товары из корзины?')) return;

    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Оформление…';

    try {
        const res = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'order_cart', token: token })
        });
        const data = await res.json();

        if (data && data.ok) {
            showToast('Заказ оформлен!', 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            showToast('Не удалось оформить заказ', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    } catch (e) {
        console.error('order_cart error:', e);
        showToast('Ошибка сети. Попробуйте позже.', 'error');
        btn.disabled = false;
        btn.textContent = original;
    }
}

async function buySingle(pid, cid, btn) {
    const token = getToken();
    if (!token) {
        showToast('Войдите в аккаунт', 'error');
        return;
    }

    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = '...';

    try {
        let quantity = parseInt(document.getElementById(`item-quantity-${cid}`).textContent);
        const res = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'order',
                token: token,
                pid: pid,
                quantity: quantity
            })
        });
        const data = await res.json();

        if (data && data.ok) {
            showToast('Заказ оформлен!', 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            showToast('Не удалось оформить заказ', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    } catch (e) {
        console.error('order error:', e);
        showToast('Ошибка сети. Попробуйте позже.', 'error');
        btn.disabled = false;
        btn.textContent = original;
    }
}

// --- Сохранение настроек ---
async function saveSettings(e) {
    e.preventDefault();

    const token = getToken();
    if (!token) {
        showToast('Войдите в аккаунт', 'error');
        return;
    }

    const username = document.getElementById('setUsername').value.trim();
    const email    = document.getElementById('setEmail').value.trim();
    const currPass = document.getElementById('setCurrentPassword').value;
    const newPass  = document.getElementById('setNewPassword').value;

    // Валидация полей профиля
    if (!username || username.length < 2 || username.length > 32) {
        showToast('Имя пользователя: от 2 до 32 символов', 'error');
        return;
    }
    if (username.includes('@')) {
        showToast('Имя пользователя не должно содержать @', 'error');
        return;
    }
    if (!email || !email.includes('@') || !email.split('@').pop().includes('.')) {
        showToast('Введите корректный email', 'error');
        return;
    }

    // Валидация пары «текущий/новый пароль»
    if (newPass && !currPass) {
        showToast('Введите текущий пароль для смены', 'error');
        return;
    }
    if (currPass && !newPass) {
        showToast('Введите новый пароль', 'error');
        return;
    }
    if (newPass && newPass.length < 6) {
        showToast('Новый пароль должен быть не менее 6 символов', 'error');
        return;
    }

    const btn = e.target.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Сохранение…';

    try {
        // 1) Сохраняем username / email
        const r1 = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'settings', token, username, email })
        });
        const d1 = await r1.json();
        if (!d1 || !d1.ok) {
            showToast('Не удалось сохранить данные профиля', 'error');
            return;
        }

        // 2) Если введён новый пароль — меняем
        if (newPass) {
            const r2 = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'password',
                    token,
                    password: currPass,
                    new_password: newPass
                })
            });
            const d2 = await r2.json();
            if (!d2 || !d2.ok) {
                if (d2 && d2.err === 0)      showToast('Неверный текущий пароль', 'error');
                else if (d2 && d2.err === 1) showToast('Пароль должен быть не менее 6 символов', 'error');
                else                         showToast('Не удалось изменить пароль', 'error');
                return;
            }
        }

        showToast('Настройки сохранены', 'success');
        setTimeout(() => location.reload(), 800);
    } catch (err) {
        console.error('saveSettings error:', err);
        showToast('Ошибка сети. Попробуйте позже.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = original;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btnOrderAll');
    if (btn) btn.addEventListener('click', orderAll);

    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) settingsForm.addEventListener('submit', saveSettings);

    const logoutBtn = document.getElementById('btnLogout');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    // Первичный пересчёт итога корзины
    recalcCartTotal();
});
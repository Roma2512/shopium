// =====================================================
//  МОЙ МАГАЗИН — создание/обновление + отдельный seller_avatar
// =====================================================
(function () {
    const form = document.getElementById('shopForm');
    const toastEl = document.getElementById('shopToast');
    const avatarPreview = document.getElementById('avatarPreview');
    const avatarFile = document.getElementById('avatarFile');
    const submitBtn = document.getElementById('shopSubmitBtn');

    if (!form) return;

    const MODE = form.dataset.mode;           // 'create' | 'update'
    const SELLER_ID = form.dataset.sellerId;  // '' для создания

    let avatarBase64 = null;   // data:image/...;base64,...
    let avatarChanged = false; // был ли выбран новый файл

    // ---- Утилиты ----
    const showToast = (message, type = 'success') => {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.className = 'shop-toast show ' + type;
        clearTimeout(toastEl._timeout);
        toastEl._timeout = setTimeout(() => {
            toastEl.className = 'shop-toast ' + type;
        }, 3000);
    };

    const readCookie = (name) => {
        const match = document.cookie.match(
            new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)')
        );
        return match ? decodeURIComponent(match[1]) : '';
    };
    const getToken = () => readCookie('token') || '';

    const postApi = async (payload) => {
        const res = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return res.json();
    };

    // ---- Загрузка файла → base64 ----
    if (avatarFile) {
        // В режиме создания аватар нельзя выбрать — поле disabled
        if (MODE === 'create') {
            avatarFile.disabled = true;
        }

        avatarFile.addEventListener('change', () => {
            if (MODE === 'create') {
                showToast('Сначала создайте магазин', 'error');
                avatarFile.value = '';
                return;
            }

            const file = avatarFile.files && avatarFile.files[0];
            if (!file) return;

            if (!file.type.startsWith('image/')) {
                showToast('Выберите изображение', 'error');
                avatarFile.value = '';
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                showToast('Файл больше 5 МБ', 'error');
                avatarFile.value = '';
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                avatarBase64 = reader.result;
                avatarChanged = true;
                if (avatarPreview) avatarPreview.src = avatarBase64;
            };
            reader.onerror = () => {
                showToast('Не удалось прочитать файл', 'error');
            };
            reader.readAsDataURL(file);
        });
    }

    // ---- Отправка аватара отдельным запросом ----
    const uploadAvatar = async (sellerId, token) => {
        if (!avatarChanged || !avatarBase64) return true;

        try {
            const data = await postApi({
                mode: 'seller_avatar',
                token: token,
                sid: Number(sellerId),
                avatar: avatarBase64
            });
            return !!(data && data.ok);
        } catch (err) {
            console.error('seller_avatar error:', err);
            return false;
        }
    };

    // ---- Отправка формы ----
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nameEl = document.getElementById('storeName');
        const store_name = (nameEl && nameEl.value || '').trim();

        if (!store_name) {
            showToast('Введите название магазина', 'error');
            return;
        }

        const token = getToken();
        if (!token) {
            showToast('Войдите в аккаунт', 'error');
            return;
        }

        const original = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = MODE === 'create' ? 'Создание…' : 'Сохранение…';
        }

        try {
            // 1) Создание или обновление магазина (без аватара)
            const payload = {
                mode: MODE === 'create' ? 'seller_create' : 'seller_update',
                token: token,
                store_name: store_name
            };
            if (MODE === 'update' && SELLER_ID) {
                payload.sid = Number(SELLER_ID);
            }

            const data = await postApi(payload);

            if (!data || !data.ok) {
                showToast('Не удалось сохранить магазин', 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = original;
                }
                return;
            }

            // 2) Если выбран новый аватар — отправляем отдельно
            let sellerId = MODE === 'update' ? SELLER_ID : (data.seller && data.seller.id);

            if (avatarChanged && avatarBase64) {
                if (!sellerId) {
                    showToast('Магазин создан, но не удалось получить его ID', 'error');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = original;
                    }
                    return;
                }

                if (submitBtn) submitBtn.textContent = 'Загрузка фото…';
                const okAvatar = await uploadAvatar(sellerId, token);
                if (!okAvatar) {
                    showToast('Магазин сохранён, но аватар загрузить не удалось', 'error');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = original;
                    }
                    return;
                }
            }

            showToast(
                MODE === 'create'
                    ? 'Магазин создан и отправлен на модерацию'
                    : 'Магазин обновлён',
                'success'
            );
            setTimeout(() => location.reload(), 800);
        } catch (err) {
            console.error('seller save error:', err);
            showToast('Ошибка сети', 'error');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = original;
            }
        }
    });
})();
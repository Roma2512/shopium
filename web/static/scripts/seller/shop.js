// =====================================================
//  МОЙ МАГАЗИН — создание/обновление + отдельный seller_avatar
// =====================================================
(function () {
    const form = document.getElementById('shopForm');
    if (!form) return;

    const avatarPreview = document.getElementById('avatarPreview');
    const avatarFile = document.getElementById('avatarFile');
    const submitBtn = document.getElementById('shopSubmitBtn');

    const MODE = form.dataset.mode;           // 'create' | 'update'
    const SELLER_ID = form.dataset.sellerId;  // '' для создания

    let avatarBase64 = null;
    let avatarChanged = false;

    // ---- Загрузка файла → base64 ----
    if (avatarFile) {
        if (MODE === 'create') avatarFile.disabled = true;

        avatarFile.addEventListener('change', () => {
            if (MODE === 'create') {
                Shopium.showToast('Сначала создайте магазин', 'error');
                avatarFile.value = '';
                return;
            }

            const file = avatarFile.files && avatarFile.files[0];
            if (!file) return;

            if (!file.type.startsWith('image/')) {
                Shopium.showToast('Выберите изображение', 'error');
                avatarFile.value = '';
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                Shopium.showToast('Файл больше 5 МБ', 'error');
                avatarFile.value = '';
                return;
            }

            Shopium.readFileAsDataURL(file).then((dataUrl) => {
                avatarBase64 = dataUrl;
                avatarChanged = true;
                if (avatarPreview) avatarPreview.src = avatarBase64;
            }).catch(() => {
                Shopium.showToast('Не удалось прочитать файл', 'error');
            });
        });
    }

    const uploadAvatar = async (sellerId, token) => {
        if (!avatarChanged || !avatarBase64) return true;
        try {
            const data = await Shopium.api({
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

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nameEl = document.getElementById('storeName');
        const storeName = (nameEl && nameEl.value || '').trim();

        if (!storeName) {
            Shopium.showToast('Введите название магазина', 'error');
            return;
        }

        const token = Shopium.getToken();
        if (!token) {
            Shopium.showToast('Войдите в аккаунт', 'error');
            return;
        }

        const original = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = MODE === 'create' ? 'Создание…' : 'Сохранение…';
        }

        try {
            const payload = {
                mode: MODE === 'create' ? 'seller_create' : 'seller_update',
                token: token,
                store_name: storeName
            };
            if (MODE === 'update' && SELLER_ID) {
                payload.sid = Number(SELLER_ID);
            }

            const data = await Shopium.api(payload);

            if (!data || !data.ok) {
                Shopium.showToast('Не удалось сохранить магазин', 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = original;
                }
                return;
            }

            const sellerId = MODE === 'update' ? SELLER_ID : (data.seller && data.seller.id);

            if (avatarChanged && avatarBase64) {
                if (!sellerId) {
                    Shopium.showToast('Магазин создан, но не удалось получить его ID', 'error');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = original;
                    }
                    return;
                }

                if (submitBtn) submitBtn.textContent = 'Загрузка фото…';
                const okAvatar = await uploadAvatar(sellerId, token);
                if (!okAvatar) {
                    Shopium.showToast('Магазин сохранён, но аватар загрузить не удалось', 'error');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = original;
                    }
                    return;
                }
            }

            Shopium.showToast(
                MODE === 'create'
                    ? 'Магазин создан и отправлен на модерацию'
                    : 'Магазин обновлён',
                'success'
            );
            setTimeout(() => location.reload(), 800);
        } catch (err) {
            console.error('seller save error:', err);
            Shopium.showToast('Ошибка сети', 'error');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = original;
            }
        }
    });
})();

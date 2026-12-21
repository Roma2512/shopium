// =====================================================
//  МОИ ТОВАРЫ — список через /api (mode: "products")
// =====================================================
(function () {
    const pageEl = document.querySelector('.sp-page');
    const rawShopId = pageEl && pageEl.dataset.shopId;
    const SHOP_ID = rawShopId
        ? (/^\d+$/.test(rawShopId) ? Number(rawShopId) : rawShopId)
        : null;

    const listWrap     = document.getElementById('spListWrap');
    const pagination   = document.getElementById('spPagination');
    const prevBtn      = document.getElementById('spPrevBtn');
    const nextBtn      = document.getElementById('spNextBtn');
    const pageInfo     = document.getElementById('spPageInfo');

    const searchForm   = document.getElementById('spSearchForm');
    const searchInput  = document.getElementById('spSearchInput');
    const addBtn       = document.getElementById('spAddBtn');

    const modalOverlay = document.getElementById('spModalOverlay');
    const modalTitle   = document.getElementById('spModalTitle');
    const modalClose   = document.getElementById('spModalClose');
    const form         = document.getElementById('spForm');
    const productIdEl  = document.getElementById('spProductId');
    const productStatusEl = document.getElementById('spProductStatus');
    const titleEl      = document.getElementById('spTitle');
    const descEl       = document.getElementById('spDescription');
    const priceEl      = document.getElementById('spPrice');
    const stockEl      = document.getElementById('spStock');
    const imagesEl     = document.getElementById('spImages');
    const imagesPrevEl = document.getElementById('spImagesPreview');
    const imagesDropEl = document.getElementById('spImagesDrop');
    const imagesDropEmptyEl = document.getElementById('spImagesDropEmpty');
    const imageFileEl  = document.getElementById('spImageFile');
    const imageUploadLabel = document.getElementById('spImageUploadLabel');
    const imageUploadHint  = document.getElementById('spImageUploadHint');
    const saveBtn      = document.getElementById('spSaveBtn');
    const submitBtn    = document.getElementById('spSubmitBtn');
    const cancelBtn    = document.getElementById('spCancelBtn');

    if (!listWrap || !form) return;

    const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
    const PAGE_SIZE = 20;

    let currentPage   = 0;
    let currentStatus = '';
    let currentQuery  = '';
    let productsCache = new Map();

    const uploadedImages = new Set();
    let uploadingImages = false;

    const statusLabel = (st) => Shopium.productStatusLabel(st);
    const escapeHtml = Shopium.escapeHtml;
    const getToken = Shopium.getToken;
    const postApi = Shopium.api;
    const showToast = Shopium.showToast;

    const getImageList = () => (imagesEl.value || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const updateImagesPreview = () => {
        const raw = getImageList();
        if (imagesDropEmptyEl) {
            imagesDropEmptyEl.classList.toggle('hidden', raw.length > 0);
        }
        imagesPrevEl.classList.toggle('hidden', raw.length === 0);
        imagesPrevEl.innerHTML = raw.map((url, index) => `
            <div class="sp-image-item">
                <img src="${escapeHtml(Shopium.productImageUrl(url))}" alt="">
                <button type="button" class="sp-image-remove"
                        data-index="${index}" aria-label="Удалить">×</button>
            </div>`
        ).join('');
    };

    const uploadProductImage = async (file, token) => {
        const imageBase64 = await Shopium.readFileAsDataURL(file);
        const data = await postApi({
            mode: 'product_image',
            token: token,
            pid: productIdEl.value ? Number(productIdEl.value) : null,
            image: imageBase64
        });
        if (!data || !data.ok) return '';
        return data.image || data.url || '';
    };

    const deleteProductImage = async (image, token) => {
        try {
            const data = await postApi({
                mode: 'del_product_image',
                token: token,
                image: image,
                pid: productIdEl.value ? Number(productIdEl.value) : null
            });
            return !!(data && data.ok);
        } catch (err) {
            console.error('del_product_image error:', err);
            return false;
        }
    };

    imagesPrevEl.addEventListener('click', async (e) => {
        const btn = e.target.closest('.sp-image-remove');
        if (!btn) return;

        if (productStatusEl.value === 'pending') {
            showToast('Товар на проверке — редактирование недоступно', 'error');
            return;
        }

        const index = Number(btn.dataset.index);
        const list = getImageList();
        if (!Number.isInteger(index) || index < 0 || index >= list.length) return;

        const removed = list[index];
        const token = getToken();

        if (token && removed) {
            btn.disabled = true;
            try {
                const ok = await deleteProductImage(removed, token);
                if (!ok) {
                    showToast('Не удалось удалить изображение', 'error');
                    btn.disabled = false;
                    return;
                }
                uploadedImages.delete(removed);
            } catch (err) {
                console.error('del_product_image error:', err);
                showToast('Ошибка сети', 'error');
                btn.disabled = false;
                return;
            }
        }

        const freshList = getImageList();
        const freshIndex = freshList.indexOf(removed);
        if (freshIndex !== -1) freshList.splice(freshIndex, 1);

        imagesEl.value = freshList.join(', ');
        updateImagesPreview();
        showToast('Изображение удалено', 'success');
    });

    // ---- Доступность блока изображений ----
    const setImageBlockEnabled = (enabled, reason = '') => {
        if (imagesDropEl) imagesDropEl.classList.toggle('disabled', !enabled);
        if (imageUploadLabel) imageUploadLabel.classList.toggle('disabled', !enabled);
        if (imageFileEl) imageFileEl.disabled = !enabled;

        if (imageUploadHint) {
            imageUploadHint.textContent = enabled
                ? 'PNG, JPG, WEBP. До 5 МБ.'
                : (reason || 'Недоступно');
        }

        imagesPrevEl.querySelectorAll('.sp-image-remove').forEach((b) => {
            b.classList.toggle('hidden', !enabled);
        });
    };

    // ---- Загрузка изображений ----
    const handleImageFiles = async (files) => {
        if (!productIdEl.value) {
            showToast('Сначала сохраните товар, затем загрузите изображения', 'error');
            return;
        }
        if (productStatusEl.value === 'pending') {
            showToast('Товар на проверке — редактирование недоступно', 'error');
            return;
        }

        const list = Array.from(files || []);
        if (!list.length || uploadingImages) return;

        const token = getToken();
        if (!token) {
            showToast('Войдите в аккаунт', 'error');
            return;
        }

        uploadingImages = true;
        if (imageUploadLabel) imageUploadLabel.classList.add('disabled');

        const urls = [];
        try {
            for (let i = 0; i < list.length; i++) {
                const file = list[i];
                if (!file.type.startsWith('image/')) {
                    showToast('Можно загрузить только изображения', 'error');
                    continue;
                }
                if (file.size > MAX_IMAGE_SIZE) {
                    showToast('Файл больше 5 МБ', 'error');
                    continue;
                }
                if (imageUploadHint) {
                    imageUploadHint.textContent = `Загрузка ${i + 1} из ${list.length}…`;
                }
                try {
                    const url = await uploadProductImage(file, token);
                    if (url) {
                        urls.push(url);
                        uploadedImages.add(url);
                    } else {
                        showToast('Не удалось загрузить изображение', 'error');
                    }
                } catch (err) {
                    console.error('product_image error:', err);
                    showToast('Ошибка загрузки изображения', 'error');
                }
            }

            if (urls.length) {
                const current = getImageList();
                imagesEl.value = current.concat(urls).join(', ');
                updateImagesPreview();
                showToast('Изображения загружены', 'success');
            }
        } finally {
            uploadingImages = false;
            if (imageUploadLabel) imageUploadLabel.classList.remove('disabled');
            if (imageUploadHint) imageUploadHint.textContent = 'PNG, JPG, WEBP. До 5 МБ.';
        }
    };

    if (imageFileEl) {
        imageFileEl.addEventListener('change', () => {
            const files = Array.from(imageFileEl.files || []);
            imageFileEl.value = '';
            handleImageFiles(files);
        });
    }

    // ---- Drag & Drop ----
    if (imagesDropEl) {
        let dragDepth = 0;

        imagesDropEl.addEventListener('dragenter', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepth++;
            imagesDropEl.classList.add('dragover');
        });

        imagesDropEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer) {
                try { e.dataTransfer.dropEffect = 'copy'; } catch (_) { /* noop */ }
            }
            imagesDropEl.classList.add('dragover');
        });

        imagesDropEl.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepth = Math.max(0, dragDepth - 1);
            if (dragDepth === 0) imagesDropEl.classList.remove('dragover');
        });

        imagesDropEl.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepth = 0;
            imagesDropEl.classList.remove('dragover');
            const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
            if (files.length) handleImageFiles(files);
        });
    }

    // ---- Рендер списка ----
    const renderProducts = (items) => {
        if (!items || !items.length) {
            listWrap.innerHTML = '<div class="empty-state">Товаров не найдено.</div>';
            pagination.classList.add('hidden');
            productsCache = new Map();
            return;
        }

        const rows = items.map((p) => {
            const imgs = Shopium.normalizeImages(p.images);
            const img0 = imgs.length
                ? Shopium.productImageUrl(imgs[0])
                : '/static/images/product.webp';
            const st = p.status || 'draft';
            const isPending = st === 'pending';
            const isArchived = st === 'archived';

            const editBtn = isPending
                ? `<button class="btn btn-sm btn-soft-muted" data-action="edit-locked" data-pid="${p.id}" disabled title="Товар на проверке — редактирование недоступно">На проверке</button>`
                : `<button class="btn btn-sm btn-soft-info" data-action="edit" data-pid="${p.id}">Редактировать</button>`;

            const archiveBtn = st === 'active'
                ? `<button class="btn btn-sm btn-soft-warning" data-action="archive" data-pid="${p.id}">В архив</button>`
                : '';

            const unarchiveBtn = isArchived
                ? `<button class="btn btn-sm btn-soft-success" data-action="unarchive" data-pid="${p.id}">Разархивировать</button>`
                : '';

            const deleteBtn = isPending
                ? ''
                : `<button class="btn btn-sm btn-soft-danger" data-action="delete" data-pid="${p.id}">Удалить</button>`;

            return `
            <tr data-pid="${p.id}" data-status="${escapeHtml(st)}">
                <td>
                    <div class="entity-cell">
                        <img class="entity-cell-media" src="${escapeHtml(img0)}" alt="" loading="lazy">
                        <div class="entity-cell-body">
                            <div class="entity-cell-title" title="${escapeHtml(p.title || '')}">
                                ${escapeHtml(p.title || 'Без названия')}
                            </div>
                            <div class="entity-cell-sub">#${p.id}</div>
                        </div>
                    </div>
                </td>
                <td class="sp-price">${Number(p.price || 0).toFixed(2)} ₽</td>
                <td class="sp-stock">${Number(p.stock || 0)} шт.</td>
                <td>
                    <span class="status-badge status-${escapeHtml(st)}">
                        ${escapeHtml(statusLabel(st))}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        ${editBtn}
                        ${archiveBtn}
                        ${unarchiveBtn}
                        ${deleteBtn}
                    </div>
                </td>
            </tr>`;
        }).join('');

        listWrap.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Товар</th>
                        <th>Цена</th>
                        <th>На складе</th>
                        <th>Статус</th>
                        <th>Действия</th>
                    </tr>
                </thead>
                <tbody id="spBody">${rows}</tbody>
            </table>`;

        productsCache = new Map(items.map((p) => [String(p.id), p]));

        const hasNext = items.length === PAGE_SIZE;
        pagination.classList.toggle('hidden', !(currentPage > 0 || hasNext));
        prevBtn.disabled = currentPage === 0;
        nextBtn.disabled = !hasNext;
        pageInfo.textContent = `Страница ${currentPage + 1}`;
    };

    const loadProducts = async () => {
        listWrap.innerHTML = '<div class="empty-state">Загрузка товаров…</div>';
        pagination.classList.add('hidden');

        const token = getToken();
        if (!token) {
            listWrap.innerHTML = '<div class="empty-state">Войдите в аккаунт.</div>';
            return;
        }

        try {
            const data = await postApi({
                mode: 'products',
                token: token,
                sid: SHOP_ID,
                prompt: currentQuery,
                status: currentStatus || null,
                limit: PAGE_SIZE,
                offset: currentPage * PAGE_SIZE
            });

            if (!data || !data.ok) {
                listWrap.innerHTML = '<div class="empty-state">Не удалось загрузить товары.</div>';
                return;
            }
            renderProducts(data.products || []);
        } catch (err) {
            console.error('products load error:', err);
            listWrap.innerHTML = '<div class="empty-state">Ошибка сети.</div>';
        }
    };

    // ---- Модалка ----
    const openModal = (data = null) => {
        uploadedImages.clear();

        if (data) {
            if (data.status === 'pending') {
                showToast('Товар на проверке — редактирование недоступно', 'error');
                return;
            }

            modalTitle.textContent = 'Редактировать товар';
            productIdEl.value = data.pid || '';
            productStatusEl.value = data.status || 'draft';
            titleEl.value = data.title || '';
            descEl.value = data.description || '';
            priceEl.value = data.price || 0;
            stockEl.value = data.stock || 0;
            imagesEl.value = data.images || '';
            updateImagesPreview();
            setImageBlockEnabled(true);

            const canSubmit = data.status !== 'pending' && data.status !== 'archived';
            submitBtn.classList.toggle('hidden', !canSubmit);
        } else {
            modalTitle.textContent = 'Новый товар';
            productIdEl.value = '';
            productStatusEl.value = 'draft';
            form.reset();
            priceEl.value = 0;
            stockEl.value = 0;
            imagesEl.value = '';
            updateImagesPreview();

            setImageBlockEnabled(false, 'Сначала сохраните товар, затем загрузите изображения');
            submitBtn.classList.add('hidden');
        }

        modalOverlay.classList.add('active');
        setTimeout(() => titleEl.focus(), 50);
    };

    const closeModal = () => {
        modalOverlay.classList.remove('active');
        form.reset();
        productIdEl.value = '';
        productStatusEl.value = '';
        imagesEl.value = '';
        updateImagesPreview();
        uploadedImages.clear();
        setImageBlockEnabled(false, 'Сначала сохраните товар, затем загрузите изображения');
        submitBtn.classList.add('hidden');
    };

    // ---- Сохранение ----
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const title = titleEl.value.trim();
        if (!title) {
            showToast('Введите название товара', 'error');
            return;
        }

        const token = getToken();
        if (!token) {
            showToast('Войдите в аккаунт', 'error');
            return;
        }

        const payload = {
            mode: 'seller_save',
            token: token,
            pid: productIdEl.value ? Number(productIdEl.value) : null,
            title: title,
            description: (descEl.value || '').trim(),
            price: Number(priceEl.value) || 0,
            stock: Number(stockEl.value) || 0
        };

        const original = saveBtn.textContent;
        saveBtn.disabled = true;
        saveBtn.textContent = 'Сохранение…';

        try {
            const data = await postApi(payload);

            if (data && data.ok) {
                showToast('Товар сохранён', 'success');
                closeModal();
                loadProducts();
            } else {
                showToast('Не удалось сохранить товар', 'error');
                saveBtn.disabled = false;
                saveBtn.textContent = original;
            }
        } catch (err) {
            console.error('seller_save error:', err);
            showToast('Ошибка сети', 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = original;
        }
    });

    // ---- Отправить на проверку ----
    submitBtn.addEventListener('click', async () => {
        const pid = Number(productIdEl.value);
        if (!pid) {
            showToast('Сначала сохраните товар', 'error');
            return;
        }
        if (productStatusEl.value === 'pending') {
            showToast('Товар уже на проверке', 'error');
            return;
        }

        const token = getToken();
        if (!token) {
            showToast('Войдите в аккаунт', 'error');
            return;
        }

        const original = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка…';

        try {
            const data = await postApi({
                mode: 'seller_submit',
                token: token,
                pid: pid
            });

            if (data && data.ok) {
                showToast('Товар отправлен на проверку', 'success');
                closeModal();
                loadProducts();
            } else {
                showToast('Не удалось отправить на проверку', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = original;
            }
        } catch (err) {
            console.error('seller_submit error:', err);
            showToast('Ошибка сети', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = original;
        }
    });

    // ---- Действия в таблице ----
    const doAction = async (action, pid, btn) => {
        const token = getToken();
        if (!token) {
            showToast('Войдите в аккаунт', 'error');
            return;
        }

        const config = {
            archive: {
                mode: 'seller_archive',
                success: 'Товар перемещён в архив',
                error: 'Не удалось архивировать'
            },
            unarchive: {
                mode: 'seller_unarchive',
                success: 'Товар возвращён из архива',
                error: 'Не удалось разархивировать'
            },
            delete: {
                mode: 'seller_delete',
                success: 'Товар удалён',
                error: 'Не удалось удалить товар'
            }
        };
        const cfg = config[action];
        if (!cfg) return;
        if (action === 'delete' && !(await Shopium.confirm('Удалить товар? Действие необратимо.', {
            title: 'Удаление товара',
            okText: 'Удалить',
            danger: true
        }))) return;

        const original = btn.textContent;
        btn.disabled = true;
        btn.textContent = '…';
        try {
            const data = await postApi({
                mode: cfg.mode,
                token: token,
                pid: pid
            });
            if (data && data.ok) {
                showToast(cfg.success, 'success');
                loadProducts();
            } else {
                showToast(cfg.error, 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        } catch (err) {
            console.error(cfg.mode + ' error:', err);
            showToast('Ошибка сети', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    };

    listWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const pid = Number(btn.dataset.pid);
        if (!action || !pid) return;

        if (action === 'edit-locked') {
            showToast('Товар на проверке — редактирование недоступно', 'error');
            return;
        }

        if (action === 'edit') {
            const p = productsCache.get(String(pid));
            if (!p) return;
            if ((p.status || 'draft') === 'pending') {
                showToast('Товар на проверке — редактирование недоступно', 'error');
                return;
            }
            const imgs = Shopium.normalizeImages(p.images);
            openModal({
                pid: p.id,
                status: p.status || 'draft',
                title: p.title || '',
                description: p.description || '',
                price: p.price || 0,
                stock: p.stock || 0,
                images: imgs.join(', ')
            });
            return;
        }
        doAction(action, pid, btn);
    });

    // ---- Поиск (серверный) ----
    Shopium.bindSearch(searchForm, searchInput, (q) => {
        currentQuery = q;
        currentPage = 0;
        loadProducts();
    });

    // ---- Фильтры (серверные) ----
    document.querySelectorAll('.chip[data-status]').forEach((chip) => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.chip[data-status]').forEach((c) => c.classList.remove('active'));
            chip.classList.add('active');
            currentStatus = chip.dataset.status || '';
            currentPage = 0;
            loadProducts();
        });
    });

    // ---- Пагинация ----
    prevBtn.addEventListener('click', () => {
        if (currentPage > 0) {
            currentPage--;
            loadProducts();
        }
    });
    nextBtn.addEventListener('click', () => {
        currentPage++;
        loadProducts();
    });

    // ---- Модалка: открытие/закрытие ----
    addBtn.addEventListener('click', () => openModal());
    modalClose.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalOverlay.classList.contains('active')) closeModal();
    });

    // ---- Первичная загрузка ----
    loadProducts();
})();

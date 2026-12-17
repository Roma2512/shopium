// =====================================================
//  МОИ ТОВАРЫ — список через /api (mode: "products")
// =====================================================
(function () {
    const SHOP_ID = {{ shop_id if shop_id else 'null' }};

    const listWrap     = document.getElementById('spListWrap');
    const pagination   = document.getElementById('spPagination');
    const prevBtn      = document.getElementById('spPrevBtn');
    const nextBtn      = document.getElementById('spNextBtn');
    const pageInfo     = document.getElementById('spPageInfo');

    const searchForm   = document.getElementById('spSearchForm');
    const searchInput  = document.getElementById('spSearchInput');
    const addBtn       = document.getElementById('spAddBtn');
    const toastEl      = document.getElementById('spToast');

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

    const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
    const PAGE_SIZE = 20;

    let currentPage   = 0;
    let currentStatus = '';
    let currentQuery  = '';
    let productsCache = new Map();

    const uploadedImages = new Set();
    let uploadingImages = false;

    // ---- Утилиты ----
    const showToast = (message, type = 'success') => {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.className = 'sp-toast show ' + type;
        clearTimeout(toastEl._timeout);
        toastEl._timeout = setTimeout(() => {
            toastEl.className = 'sp-toast ' + type;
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

    const escapeHtml = (s) => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const statusLabel = (st) => ({
        draft: 'Черновик',
        pending: 'На проверке',
        active: 'Активен',
        archived: 'Архив'
    }[st] || st || 'Черновик');

    const productImageUrl = (name) => {
        if (!name) return '/static/images/product.png';
        if (/^https?:\/\//.test(name) || name.startsWith('/')) return name;
        return '/cover/' + name;
    };

    const normalizeImages = (imgs) => {
        if (Array.isArray(imgs)) return imgs;
        if (typeof imgs === 'string' && imgs.trim()) {
            try {
                const parsed = JSON.parse(imgs);
                if (Array.isArray(parsed)) return parsed;
            } catch (e) {}
            return imgs.split(',').map(s => s.trim()).filter(Boolean);
        }
        return [];
    };

    const getImageList = () => (imagesEl.value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

    const updateImagesPreview = () => {
        const raw = getImageList();
        if (imagesDropEmptyEl) {
            imagesDropEmptyEl.style.display = raw.length ? 'none' : 'flex';
        }
        imagesPrevEl.style.display = raw.length ? 'flex' : 'none';
        imagesPrevEl.innerHTML = raw.map((url, index) => `
            <div class="sp-image-item">
                <img src="${escapeHtml(productImageUrl(url))}" alt=""
                     onerror="this.onerror=null;this.src='/static/images/placeholder.png'">
                <button type="button" class="sp-image-remove"
                        data-index="${index}" aria-label="Удалить">×</button>
            </div>`
        ).join('');
    };

    const readFileAsDataURL = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('read error'));
        reader.readAsDataURL(file);
    });

    const uploadProductImage = async (file, token) => {
        const imageBase64 = await readFileAsDataURL(file);
        const data = await postApi({
            mode: 'product_image',
            token: token,
            pid: productIdEl.value ? Number(productIdEl.value) : null,
            image: imageBase64
        });
        console.log(data);
        if (!data || !data.ok) return '';
        return data.image || data.url || '';
    };

    const deleteProductImage = async (image, token) => {
        try {
            const data = await postApi({
                mode: 'del_product_image',
                token: token,
                image: image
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
        const index = Number(btn.dataset.index);
        const list = getImageList();
        if (!Number.isInteger(index) || index < 0 || index >= list.length) return;
        const [removed] = list.splice(index, 1);
        imagesEl.value = list.join(', ');
        updateImagesPreview();

        if (removed && uploadedImages.has(removed)) {
            uploadedImages.delete(removed);
            const token = getToken();
            if (token) deleteProductImage(removed, token);
        }
    });

    // ---- Доступность блока изображений ----
    // Загрузка изображений разрешена только при редактировании существующего
    // товара, который НЕ на проверке.
    const setImageBlockEnabled = (enabled, reason = '') => {
        const drop = imagesDropEl;
        const label = imageUploadLabel;
        const input = imageFileEl;

        if (drop) drop.classList.toggle('disabled', !enabled);
        if (label) label.classList.toggle('disabled', !enabled);
        if (input) input.disabled = !enabled;

        if (imageUploadHint) {
            if (enabled) {
                imageUploadHint.textContent = 'PNG, JPG, WEBP. До 5 МБ.';
            } else {
                imageUploadHint.textContent = reason || 'Недоступно';
            }
        }

        // Кнопки удаления на превью
        imagesPrevEl.querySelectorAll('.sp-image-remove').forEach(b => {
            b.style.display = enabled ? '' : 'none';
        });
    };

    // ---- Загрузка изображений ----
    const handleImageFiles = async (files) => {
        // Нельзя загружать на новый товар
        if (!productIdEl.value) {
            showToast('Сначала сохраните товар, затем загрузите изображения', 'error');
            return;
        }
        // Нельзя, если товар на проверке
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

    if (imagesDropEl) {
        ['dragenter', 'dragover'].forEach(evt => {
            imagesDropEl.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                imagesDropEl.classList.add('dragover');
            });
        });
        ['dragleave', 'drop'].forEach(evt => {
            imagesDropEl.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                imagesDropEl.classList.remove('dragover');
            });
        });
        imagesDropEl.addEventListener('drop', (e) => {
            const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
            if (files.length) handleImageFiles(files);
        });
    }

    // ---- Рендер списка ----
    const renderProducts = (items) => {
        if (!items || !items.length) {
            listWrap.innerHTML = `<div class="sp-empty">Товаров не найдено.</div>`;
            pagination.style.display = 'none';
            productsCache = new Map();
            return;
        }

        const rows = items.map(p => {
            const imgs = normalizeImages(p.images);
            const img0 = imgs.length ? productImageUrl(imgs[0]) : '/static/images/placeholder.png';
            const st = p.status || 'draft';
            const isPending = st === 'pending';
            const isArchived = st === 'archived';

            // Кнопка "Редактировать": недоступна для pending
            const editBtn = isPending
                ? `<button class="sp-btn sp-btn-pending" data-action="edit-locked" data-pid="${p.id}" disabled title="Товар на проверке — редактирование недоступно">На проверке</button>`
                : `<button class="sp-btn sp-btn-edit" data-action="edit" data-pid="${p.id}">Редактировать</button>`;

            // В архив — только для active
            const archiveBtn = st === 'active'
                ? `<button class="sp-btn sp-btn-archive" data-action="archive" data-pid="${p.id}">В архив</button>`
                : '';

            // Удалить — нельзя для pending (чтобы не удалить то, что на проверке)
            const deleteBtn = isPending
                ? ''
                : `<button class="sp-btn sp-btn-delete" data-action="delete" data-pid="${p.id}">Удалить</button>`;

            return `
            <tr data-pid="${p.id}" data-status="${escapeHtml(st)}">
                <td>
                    <div class="sp-product">
                        <img src="${escapeHtml(img0)}" alt="" loading="lazy"
                             onerror="this.onerror=null;this.src='/static/images/placeholder.png'">
                        <div style="min-width:0">
                            <div class="sp-product-title" title="${escapeHtml(p.title || '')}">
                                ${escapeHtml(p.title || 'Без названия')}
                            </div>
                            <div class="sp-product-id">#${p.id}</div>
                        </div>
                    </div>
                </td>
                <td class="sp-price">${Number(p.price || 0).toFixed(2)} ₽</td>
                <td class="sp-stock">${Number(p.stock || 0)} шт.</td>
                <td>
                    <span class="sp-status sp-status-${escapeHtml(st)}">
                        ${escapeHtml(statusLabel(st))}
                    </span>
                </td>
                <td>
                    <div class="sp-row-actions">
                        ${editBtn}
                        ${archiveBtn}
                        ${deleteBtn}
                    </div>
                </td>
            </tr>`;
        }).join('');

        listWrap.innerHTML = `
            <table class="sp-table">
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

        productsCache = new Map(items.map(p => [String(p.id), p]));

        const hasNext = items.length === PAGE_SIZE;
        pagination.style.display = (currentPage > 0 || hasNext) ? 'flex' : 'none';
        prevBtn.disabled = currentPage === 0;
        nextBtn.disabled = !hasNext;
        pageInfo.textContent = `Страница ${currentPage + 1}`;
    };

    const loadProducts = async () => {
        listWrap.innerHTML = `<div class="sp-empty">Загрузка товаров…</div>`;
        pagination.style.display = 'none';

        const token = getToken();
        if (!token) {
            listWrap.innerHTML = `<div class="sp-empty">Войдите в аккаунт.</div>`;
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
                listWrap.innerHTML = `<div class="sp-empty">Не удалось загрузить товары.</div>`;
                return;
            }
            renderProducts(data.products || []);
        } catch (err) {
            console.error('products load error:', err);
            listWrap.innerHTML = `<div class="sp-empty">Ошибка сети.</div>`;
        }
    };

    // ---- Модалка ----
    const openModal = (data = null) => {
        uploadedImages.clear();

        if (data) {
            // Защита: нельзя редактировать товар на проверке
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

            // Изображения доступны при редактировании (товар не pending)
            setImageBlockEnabled(true);

            // Кнопка "Отправить на проверку" — только при редактировании,
            // и только если товар не archived/pending
            const canSubmit = data.status !== 'pending' && data.status !== 'archived';
            submitBtn.style.display = canSubmit ? '' : 'none';
        } else {
            modalTitle.textContent = 'Новый товар';
            productIdEl.value = '';
            productStatusEl.value = 'draft';
            form.reset();
            priceEl.value = 0;
            stockEl.value = 0;
            imagesEl.value = '';
            updateImagesPreview();

            // Новый товар: загрузка изображений запрещена до сохранения
            setImageBlockEnabled(false, 'Сначала сохраните товар, затем загрузите изображения');

            // На новом товаре кнопки "Отправить на проверку" нет
            submitBtn.style.display = 'none';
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
        submitBtn.style.display = 'none';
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
            stock: Number(stockEl.value) || 0,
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

        if (action === 'archive') {
            const original = btn.textContent;
            btn.disabled = true;
            btn.textContent = '…';
            try {
                const data = await postApi({
                    mode: 'seller_archive',
                    token: token,
                    pid: pid
                });
                if (data && data.ok) {
                    showToast('Товар перемещён в архив', 'success');
                    loadProducts();
                } else {
                    showToast('Не удалось архивировать', 'error');
                    btn.disabled = false;
                    btn.textContent = original;
                }
            } catch (err) {
                console.error('seller_archive error:', err);
                showToast('Ошибка сети', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
            return;
        }

        if (action === 'delete') {
            if (!confirm('Удалить товар? Действие необратимо.')) return;
            const original = btn.textContent;
            btn.disabled = true;
            btn.textContent = '…';
            try {
                const data = await postApi({
                    mode: 'seller_delete',
                    token: token,
                    pid: pid
                });
                if (data && data.ok) {
                    showToast('Товар удалён', 'success');
                    loadProducts();
                } else {
                    showToast('Не удалось удалить товар', 'error');
                    btn.disabled = false;
                    btn.textContent = original;
                }
            } catch (err) {
                console.error('seller_delete error:', err);
                showToast('Ошибка сети', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        }
    };

    listWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('.sp-btn');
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
            const imgs = normalizeImages(p.images);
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
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            currentQuery = (searchInput.value || '').trim();
            currentPage = 0;
            loadProducts();
        });
    }

    // ---- Фильтры (серверные) ----
    document.querySelectorAll('.sp-chip[data-status]').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.sp-chip[data-status]').forEach(c => c.classList.remove('active'));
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
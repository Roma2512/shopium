//отзыввы
Shopium.ready(() => {
    const PAGE_SIZE = 20;

    const tbody = document.getElementById('adminReviewsBody');
    const emptyEl = document.getElementById('adminEmpty');
    const loaderEl = document.getElementById('adminLoader');
    const moreBtn = document.getElementById('adminLoadMoreBtn');

    const searchForm = document.getElementById('adminSearchForm');
    const searchInput = document.getElementById('adminSearchInput');
    const ratingFilters = document.getElementById('reviewRatingFilters');

    const modalOverlay = document.getElementById('reviewModalOverlay');
    const modalClose = document.getElementById('reviewModalClose');
    const modalCancel = document.getElementById('reviewEditCancel');
    const editForm = document.getElementById('reviewEditForm');
    const editIdInput = document.getElementById('reviewEditId');
    const editRatingSelect = document.getElementById('reviewEditRating');
    const editCommentTextarea = document.getElementById('reviewEditComment');
    const modalContext = document.getElementById('reviewModalContext');
    const saveBtn = document.getElementById('reviewEditSave');

    if (!tbody) return;

    let currentRating = '';
    let currentPrompt = '';
    const reviewsCache = new Map();

    // Рендер строки таблицы
    function renderRow(review) {
        const id = review.id || review.rid;
        if (!id) return null;

        reviewsCache.set(String(id), review);

        const tr = document.createElement('tr');
        tr.dataset.rid = id;

        const product = review.product || {};
        const productName = product.name || product.title || 'Товар #' + (review.pid || '?');
        const productId = review.pid || product.id;

        const user = review.user || {};
        const authorName = user.username || user.name || 'Аноним';
        const authorId = review.uid || user.id;

        const rating = Number(review.rating) || 0;
        const comment = review.comment || review.text || '';
        const date = Shopium.formatDate(review.create || review.created_at, true);
        const shortComment = comment.length > 80 ? comment.substring(0, 80) + '…' : comment;

        tr.innerHTML = `
            <td data-label="ID"><div class="order-id">#${Shopium.escapeHtml(id)}</div></td>
            <td data-label="Товар"${productId ? ` data-href="/product/${Shopium.escapeHtml(productId)}"` : ''}>
                <div class="entity-cell-title">${Shopium.escapeHtml(productName)}</div>
            </td>
            <td data-label="Автор">${Shopium.escapeHtml(authorName)}</td>
            <td data-label="Оценка"><div class="review-stars">${Shopium.renderStarSpans(rating)}</div></td>
            <td data-label="Комментарий" class="review-comment-cell" title="${Shopium.escapeHtml(comment)}">${Shopium.escapeHtml(shortComment)}</td>
            <td data-label="Дата" class="date-muted">${Shopium.escapeHtml(date)}</td>
            <td data-label="Действия">
                <div class="action-buttons">
                    <button class="btn btn-sm btn-soft-muted btn-action" data-action="edit" data-rid="${id}" title="Редактировать">Редактировать</button>
                    <button class="btn btn-sm btn-soft-warning btn-action" data-action="delete" data-rid="${id}" title="Удалить">Удалить</button>
                </div>
            </td>
        `;
        return tr;
    }

    // Инициализация списка с пагинацией
    const list = Shopium.createPagedList({
        container: tbody,
        emptyEl: emptyEl,
        loaderEl: loaderEl,
        moreBtn: moreBtn,
        pageSize: PAGE_SIZE,
        itemsKey: 'reviews',
        buildPayload: ({ offset, limit }) => {
            const payload = {
                mode: 'reviews',
                token: Shopium.getToken(),
                limit: limit,
                offset: offset
            };
            if (currentPrompt) payload.prompt = currentPrompt;
            if (currentRating) payload.rating = Number(currentRating);
            return payload;
        },
        extractItems: (data) => Array.isArray(data.reviews) ? data.reviews : [],
        renderRow: renderRow,
        onError: (data) => {
            Shopium.showToast(data?.ok === false ? 'Не удалось загрузить отзывы' : 'Ошибка сети', 'error');
        },
        errorLog: 'admin reviews load error'
    });

    // Поиск и фильтры по рейтингу
    Shopium.bindSearch(searchForm, searchInput, (query) => {
        currentPrompt = query;
        reviewsCache.clear();
        list.reload();
    });

    if (ratingFilters) {
        ratingFilters.addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            ratingFilters.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            currentRating = btn.dataset.rating || '';
            reviewsCache.clear();
            list.reload();
        });
    }

    // Логика модального окна
    function openModal(review) {
        if (!review) return;
        const id = review.id || review.rid;
        editIdInput.value = id;
        editRatingSelect.value = String(review.rating || 5);
        editCommentTextarea.value = review.comment || review.text || '';

        const product = review.product || {};
        const user = review.user || {};
        modalContext.innerHTML = `
            <div class="context-item"><strong>Товар:</strong> ${Shopium.escapeHtml(product.name || product.title || 'ID ' + review.pid)}</div>
            <div class="context-item"><strong>Автор:</strong> ${Shopium.escapeHtml(user.username || user.name || 'Аноним')}</div>
            <div class="context-item"><strong>Дата:</strong> ${Shopium.escapeHtml(Shopium.formatDate(review.create || review.created_at, true))}</div>
        `;

        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        editCommentTextarea.focus();
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
        editForm.reset();
        editIdInput.value = '';
    }

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalCancel) modalCancel.addEventListener('click', closeModal);
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalOverlay.classList.contains('active')) closeModal(); });

    // Обработка действий в таблице
    tbody.addEventListener('click', async (e) => {
        const btn = e.target.closest('.btn-action');
        if (!btn) return;
        const action = btn.dataset.action;
        const rid = btn.dataset.rid;
        if (!action || !rid) return;

        if (action === 'edit') {
            const review = reviewsCache.get(String(rid));
            if (review) openModal(review);
            else Shopium.showToast('Данные отзыва не найдены', 'error');
            return;
        }

        if (action === 'delete') {
            if (!(await Shopium.confirm('Удалить этот отзыв? Действие необратимо', {
                title: 'Удаление отзыва',
                okText: 'Удалить',
                danger: true
            }))) return;
            const originalText = btn.textContent;
            btn.disabled = true; btn.textContent = '…';

            try {
                const data = await Shopium.api({
                    mode: 'delete_review',
                    token: Shopium.getToken(),
                    rid: Number(rid)
                });
                if (data?.ok) {
                    Shopium.showToast('Отзыв удалён', 'success');
                    tbody.querySelector(`tr[data-rid="${rid}"]`)?.remove();
                    reviewsCache.delete(String(rid));
                    if (tbody.children.length === 0) emptyEl.classList.remove('hidden');
                } else {
                    Shopium.showToast(data?.message || 'Не удалось удалить', 'error');
                    btn.disabled = false; btn.textContent = originalText;
                }
            } catch (err) {
                console.error('delete_review error:', err);
                Shopium.showToast('Ошибка сети', 'error');
                btn.disabled = false; btn.textContent = originalText;
            }
        }
    });

    // Сохранение изменений
    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const rid = editIdInput.value;
            const rating = Number(editRatingSelect.value);
            const comment = editCommentTextarea.value.trim();
            if (!rid) return;

            const originalText = saveBtn.textContent;
            saveBtn.disabled = true; saveBtn.textContent = 'Сохранение…';

            try {
                const data = await Shopium.api({
                    mode: 'edit_review',
                    token: Shopium.getToken(),
                    rid: Number(rid),
                    rating: rating,
                    comment: comment
                });

                if (data?.ok) {
                    Shopium.showToast('Отзыв обновлён', 'success');
                    const tr = tbody.querySelector(`tr[data-rid="${rid}"]`);
                    const cached = reviewsCache.get(String(rid));
                    if (tr && cached) {
                        cached.rating = rating; cached.comment = comment; cached.text = comment;
                        tr.querySelector('.review-stars').innerHTML = Shopium.renderStarSpans(rating);
                        const cell = tr.querySelector('.review-comment-cell');
                        const short = comment.length > 80 ? comment.substring(0, 80) + '…' : comment;
                        cell.textContent = short; cell.title = comment;
                    }
                    closeModal();
                } else {
                    Shopium.showToast(data?.message || 'Не удалось сохранить', 'error');
                }
            } catch (err) {
                console.error('edit_review error:', err);
                Shopium.showToast('Ошибка сети', 'error');
            } finally {
                saveBtn.disabled = false; saveBtn.textContent = originalText;
            }
        });
    }

    list.load();
});
// =====================================================
//  АДМИН — КАТЕГОРИИ
// =====================================================
(function () {
    const PAGE_SIZE = 20;

    const tbody       = document.getElementById('adminCategoriesBody');
    const emptyEl     = document.getElementById('adminEmpty');
    const loaderEl    = document.getElementById('adminLoader');
    const moreBtn     = document.getElementById('adminLoadMoreBtn');
    const searchForm  = document.getElementById('adminSearchForm');
    const searchInput = document.getElementById('adminSearchInput');

    const addForm     = document.getElementById('categoryAddForm');
    const addInput    = document.getElementById('categoryAddInput');

    const modal        = document.getElementById('categoryModalOverlay');
    const modalClose   = document.getElementById('categoryModalClose');
    const modalCancel  = document.getElementById('categoryEditCancel');
    const editForm     = document.getElementById('categoryEditForm');
    const editIdInput  = document.getElementById('categoryEditId');
    const editNameInput = document.getElementById('categoryEditInput');

    if (!tbody) return;

    let prompt = (searchInput && searchInput.value) || '';

    const renderRow = (category) => {
        const tr = document.createElement('tr');
        tr.dataset.cid = category.id;
        tr.dataset.name = category.name || '';

        tr.innerHTML = `
            <td data-label="ID">#${category.id}</td>
            <td data-label="Название">
                <div class="entity-cell-body">
                    <div class="entity-cell-title" title="${Shopium.escapeHtml(category.name || '')}">
                        ${Shopium.escapeHtml(category.name || 'Без названия')}
                    </div>
                </div>
            </td>
            <td data-label="Дата создания">${Shopium.escapeHtml(Shopium.formatDate(category.create) || '—')}</td>
            <td data-label="Действия">
                <div class="action-buttons">
                    <button class="btn btn-sm btn-soft-info" data-action="edit" data-cid="${category.id}">
                        Переименовать
                    </button>
                    <button class="btn btn-sm btn-soft-danger" data-action="delete" data-cid="${category.id}">
                        Удалить
                    </button>
                </div>
            </td>
        `;
        return tr;
    };

    const list = Shopium.createPagedList({
        container: tbody,
        emptyEl: emptyEl,
        loaderEl: loaderEl,
        moreBtn: moreBtn,
        pageSize: PAGE_SIZE,
        itemsKey: 'categories',
        buildPayload: ({ offset, limit }) => ({
            mode: 'categories',
            prompt: prompt || '',
            limit: limit,
            offset: offset
        }),
        renderRow: renderRow,
        onError: (data) => {
            if (data && data.ok === false) {
                Shopium.showToast('Не удалось загрузить категории', 'error');
            } else {
                Shopium.showToast('Ошибка сети', 'error');
            }
        },
        errorLog: 'categories load error'
    });

    if (!list) return;

    function openEditModal(tr) {
        editIdInput.value = tr.dataset.cid || '';
        editNameInput.value = tr.dataset.name || '';
        modal.classList.add('active');
        setTimeout(() => editNameInput.focus(), 50);
    }

    function closeEditModal() {
        modal.classList.remove('active');
        editForm.reset();
        editIdInput.value = '';
    }

    tbody.addEventListener('click', async (event) => {
        const btn = event.target.closest('[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const cid = Number(btn.dataset.cid);
        const tr = btn.closest('tr');
        if (!cid || !tr) return;

        if (action === 'edit') {
            openEditModal(tr);
            return;
        }

        if (action === 'delete') {
            if (!(await Shopium.confirm('Удалить категорию «' + (tr.dataset.name || '') + '»?', {
                title: 'Удаление категории',
                okText: 'Удалить',
                danger: true
            }))) return;

            const original = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'Удаление…';

            try {
                const data = await Shopium.api({
                    mode: 'category_delete',
                    token: Shopium.getToken(),
                    cid: cid
                });

                if (data && data.ok) {
                    Shopium.showToast('Категория удалена', 'success');
                    list.reload();
                } else {
                    Shopium.showToast('Не удалось удалить категорию', 'error');
                    btn.disabled = false;
                    btn.textContent = original;
                }
            } catch (err) {
                console.error('category_delete error:', err);
                Shopium.showToast('Ошибка сети', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        }
    });

    if (addForm) {
        addForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const name = (addInput.value || '').trim();
            if (!name) {
                Shopium.showToast('Введите название категории', 'error');
                return;
            }

            const submitBtn = addForm.querySelector('button[type="submit"]');
            const original = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Добавление…';

            try {
                const data = await Shopium.api({
                    mode: 'category_add',
                    token: Shopium.getToken(),
                    name: name
                });

                if (data && data.ok) {
                    addForm.reset();
                    Shopium.showToast('Категория добавлена', 'success');
                    list.reload();
                } else {
                    Shopium.showToast('Не удалось добавить категорию', 'error');
                }
            } catch (err) {
                console.error('category_add error:', err);
                Shopium.showToast('Ошибка сети', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = original;
            }
        });
    }

    if (editForm) {
        editForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const cid = Number(editIdInput.value);
            const name = (editNameInput.value || '').trim();
            if (!cid || !name) {
                Shopium.showToast('Введите название категории', 'error');
                return;
            }

            const submitBtn = document.getElementById('categoryEditSave');
            const original = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Сохранение…';

            try {
                const data = await Shopium.api({
                    mode: 'category_update',
                    token: Shopium.getToken(),
                    cid: cid,
                    name: name
                });

                if (data && data.ok) {
                    closeEditModal();
                    Shopium.showToast('Категория обновлена', 'success');
                    list.reload();
                } else {
                    Shopium.showToast('Не удалось обновить категорию', 'error');
                }
            } catch (err) {
                console.error('category_update error:', err);
                Shopium.showToast('Ошибка сети', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = original;
            }
        });
    }

    [modalClose, modalCancel].forEach((btn) => {
        if (btn) btn.addEventListener('click', closeEditModal);
    });

    if (modal) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) closeEditModal();
        });
    }

    Shopium.bindSearch(searchForm, searchInput, (q) => {
        prompt = q;
        list.reload();
    });

    list.load();
})();

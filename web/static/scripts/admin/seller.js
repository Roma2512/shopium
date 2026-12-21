// =====================================================
//  АДМИН — МОДЕРАЦИЯ МАГАЗИНОВ
// =====================================================
(function () {
    const PAGE_SIZE = 20;

    const tbody       = document.getElementById('adminSellersBody');
    const emptyEl     = document.getElementById('adminEmpty');
    const loaderEl    = document.getElementById('adminLoader');
    const moreBtn     = document.getElementById('adminLoadMoreBtn');
    const searchForm  = document.getElementById('adminSearchForm');
    const searchInput = document.getElementById('adminSearchInput');

    if (!tbody) return;

    let status = new URLSearchParams(location.search).get('status')
        || tbody.dataset.status
        || '';
    let prompt = tbody.dataset.prompt
        || (searchInput && searchInput.value)
        || '';

    const sellerAvatar = (s) => Shopium.avatarUrl(s.avatar);

    const renderActionsHtml = (st, sid) => {
        if (st === 'pending') {
            return `
                <button class="btn btn-sm btn-soft-success btn-action" data-action="approve" data-sid="${sid}">Принять</button>
                <button class="btn btn-sm btn-soft-danger btn-action" data-action="reject" data-sid="${sid}">Отклонить</button>
            `;
        }
        if (st === 'active') {
            return `<button class="btn btn-sm btn-soft-warning btn-action" data-action="block" data-sid="${sid}">Заблокировать</button>`;
        }
        if (st === 'blocked') {
            return `<button class="btn btn-sm btn-soft-info btn-action" data-action="unblock" data-sid="${sid}">Разблокировать</button>`;
        }
        return '—';
    };

    const renderRow = (s) => {
        const tr = document.createElement('tr');
        tr.dataset.sid = s.id;
        tr.dataset.status = s.status || '';

        const avatar = sellerAvatar(s);
        const owner = s.owner_name || s.username || (s.user && s.user.username) || ('#' + (s.uid ?? '—'));
        const productsCount = (typeof s.products_count === 'number')
            ? s.products_count
            : (Array.isArray(s.products) ? s.products.length : '—');
        const st = s.status || 'pending';

        tr.innerHTML = `
            <td data-label="Магазин" data-href="/seller/${Shopium.escapeHtml(s.id)}">
                <div class="entity-cell">
                    <img class="entity-cell-media round" src="${Shopium.escapeHtml(avatar)}" alt="" loading="lazy">
                    <div class="entity-cell-body">
                        <div class="entity-cell-title" title="${Shopium.escapeHtml(s.store_name || '')}">
                            ${Shopium.escapeHtml(s.store_name || 'Без названия')}
                        </div>
                        <div class="entity-cell-sub">#${s.id}</div>
                    </div>
                </div>
            </td>
            <td data-label="Владелец">${Shopium.escapeHtml(owner)}</td>
            <td data-label="Товаров">${Shopium.escapeHtml(productsCount)}</td>
            <td data-label="Статус">
                <span class="status-badge status-${Shopium.escapeHtml(st)}">
                    ${Shopium.escapeHtml(Shopium.sellerStatusLabel(st))}
                </span>
            </td>
            <td data-label="Действия">
                <div class="action-buttons">${renderActionsHtml(st, s.id)}</div>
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
        itemsKey: 'sellers',
        buildPayload: ({ offset, limit }) => ({
            mode: 'sellers',
            status: status || null,
            prompt: prompt || '',
            limit: limit,
            offset: offset
        }),
        renderRow: renderRow,
        onError: (data) => {
            if (data && data.ok === false) {
                Shopium.showToast('Не удалось загрузить магазины', 'error');
            } else {
                Shopium.showToast('Ошибка сети', 'error');
            }
        },
        errorLog: 'sellers load error'
    });

    if (!list) return;

    Shopium.bindRowActions({
        tbody: tbody,
        dataKey: 'sid',
        actionToState: {
            approve: 'active',
            reject: 'blocked',
            block: 'blocked',
            unblock: 'active'
        },
        buildPayload: ({ action, id }) => ({
            mode: 'seller_action',
            token: Shopium.getToken(),
            sid: id,
            action: action
        }),
        getCurrentFilter: () => status,
        stateLabel: Shopium.sellerStatusLabel,
        badgeClass: (s) => 'status-badge status-' + s,
        renderActions: renderActionsHtml,
        successMessage: 'Статус обновлён',
        errorMessage: 'Не удалось обновить статус',
        errorLog: 'seller_action error'
    });

    Shopium.bindSearch(searchForm, searchInput, (q) => {
        prompt = q;
        list.reload();
    });

    list.load();
})();

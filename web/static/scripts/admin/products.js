// =====================================================
//  АДМИН — ТОВАРЫ
// =====================================================
(function () {
    const PAGE_SIZE = 20;

    const tbody       = document.getElementById('adminProductsBody');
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

    const renderActionsHtml = (st, pid) => {
        if (st === 'draft' || st === 'pending') {
            const label = st === 'draft' ? 'Принять' : 'Подтвердить';
            return `
                <button class="btn btn-sm btn-soft-success btn-action" data-action="approve" data-pid="${pid}">${label}</button>
                <button class="btn btn-sm btn-soft-danger btn-action" data-action="reject" data-pid="${pid}">Отклонить</button>
            `;
        }
        if (st === 'active') {
            return `
                <button class="btn btn-sm btn-soft-warning btn-action" data-action="block" data-pid="${pid}">Заблокировать</button>
                <button class="btn btn-sm btn-soft-muted btn-action" data-action="archive" data-pid="${pid}">Заархивировать</button>
            `;
        }
        if (st === 'blocked') {
            return `<button class="btn btn-sm btn-soft-info btn-action" data-action="unblock" data-pid="${pid}">Разблокировать</button>`;
        }
        if (st === 'archived') {
            return `<button class="btn btn-sm btn-soft-info btn-action" data-action="unarchive" data-pid="${pid}">Разархивировать</button>`;
        }
        return '—';
    };

    const productImg = (p) => {
        const images = Shopium.normalizeImages(p.images);
        if (images.length && images[0]) return Shopium.productImageUrl(images[0]);
        if (p.image) return Shopium.productImageUrl(p.image);
        return '/static/images/product.webp';
    };

    const sellerDisplay = (p) => {
        if (p.seller_name) return p.seller_name;
        if (p.seller && p.seller.store_name) return p.seller.store_name;
        if (p.seller_id != null) return '#' + p.seller_id;
        return '-';
    };

    const renderRow = (p) => {
        const tr = document.createElement('tr');
        tr.dataset.pid = p.id;
        tr.dataset.status = p.status || '';

        const img = productImg(p);
        const price = Number(p.price || 0).toFixed(2);
        const st = p.status || 'draft';
        const sellerId = p.seller_id ?? (p.seller && p.seller.id);

        tr.innerHTML = `
            <td data-label="Товар" data-href="/product/${Shopium.escapeHtml(p.id)}">
                <div class="entity-cell">
                    <img class="entity-cell-media" src="${Shopium.escapeHtml(img)}" alt="" loading="lazy">
                    <div class="entity-cell-body">
                        <div class="entity-cell-title" title="${Shopium.escapeHtml(p.title || '')}">
                            ${Shopium.escapeHtml(p.title || 'Без названия')}
                        </div>
                        <div class="entity-cell-sub">#${p.id}</div>
                    </div>
                </div>
            </td>
            <td data-label="Продавец"${sellerId != null ? ` data-href="/seller/${Shopium.escapeHtml(sellerId)}"` : ''}>${Shopium.escapeHtml(sellerDisplay(p))}</td>
            <td data-label="Цена" class="order-total">${price} ₽</td>
            <td data-label="Статус">
                <span class="status-badge status-${Shopium.escapeHtml(st)}">
                    ${Shopium.escapeHtml(Shopium.productStatusLabel(st))}
                </span>
            </td>
            <td data-label="Действия">
                <div class="action-buttons">${renderActionsHtml(st, p.id)}</div>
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
        itemsKey: 'products',
        buildPayload: ({ offset, limit }) => {
            const payload = {
                mode: 'products',
                prompt: prompt || '',
                limit: limit,
                offset: offset
            };
            if (status) payload.status = status;
            return payload;
        },
        renderRow: renderRow,
        onError: (data) => {
            if (data && data.ok === false) {
                Shopium.showToast('Не удалось загрузить товары', 'error');
            } else {
                Shopium.showToast('Ошибка сети', 'error');
            }
        },
        errorLog: 'products load error'
    });

    if (!list) return;

    Shopium.bindRowActions({
        tbody: tbody,
        dataKey: 'pid',
        actionToState: {
            approve: 'active',
            reject: 'archived',
            block: 'blocked',
            unblock: 'active',
            archive: 'archived',
            unarchive: 'active'
        },
        buildPayload: ({ action, id }) => ({
            mode: 'product_action',
            token: Shopium.getToken(),
            pid: id,
            action: action
        }),
        getCurrentFilter: () => status,
        stateLabel: Shopium.productStatusLabel,
        badgeClass: (s) => 'status-badge status-' + s,
        renderActions: renderActionsHtml,
        successMessage: 'Статус обновлён',
        errorMessage: 'Не удалось обновить статус',
        errorLog: 'product_action error'
    });

    Shopium.bindSearch(searchForm, searchInput, (q) => {
        prompt = q;
        list.reload();
    });

    list.load();
})();

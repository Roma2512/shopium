// =====================================================
//  АДМИН — ЗАКАЗЫ
// =====================================================
(function () {
    const PAGE_SIZE = 20;

    const tbody       = document.getElementById('adminOrdersBody');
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

    const renderActionsHtml = (st, oid) => {
        if (st === 'created') {
            return `
                <button class="btn btn-sm btn-soft-info btn-action" data-action="send" data-oid="${oid}">Отправить</button>
                <button class="btn btn-sm btn-soft-danger btn-action" data-action="cancel" data-oid="${oid}">Отменить</button>
            `;
        }
        if (st === 'sent') {
            return `
                <button class="btn btn-sm btn-soft-success btn-action" data-action="deliver" data-oid="${oid}">Доставить</button>
                <button class="btn btn-sm btn-soft-danger btn-action" data-action="cancel" data-oid="${oid}">Отменить</button>
            `;
        }
        return '—';
    };

    const renderItems = (order) => {
        const items = Array.isArray(order.items) ? order.items : [];
        if (!items.length) return '—';
        const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
        return `${items.length} поз. / ${totalQty} шт.`;
    };

    const renderRow = (o) => {
        const tr = document.createElement('tr');
        tr.dataset.oid = o.id;
        tr.dataset.status = o.status || '';

        const username = o.username || o.user_name || (o.user && o.user.username) || ('#' + (o.uid ?? '—'));
        const avatar = Shopium.avatarUrl(o.user_avatar || (o.user && o.user.avatar));
        const total = Number(o.price || 0).toFixed(2);
        const st = o.status || 'created';

        tr.innerHTML = `
            <td data-label="Заказ">
                <div class="order-id">#${o.id}</div>
                ${o.address ? `<div class="order-user">${Shopium.escapeHtml(o.address)}</div>` : ''}
            </td>
           <td data-label="Пользователь">
                <div class="entity-cell">
                    <img class="entity-cell-media round"
                         src="${Shopium.escapeHtml(avatar)}"
                         alt=""
                         loading="lazy">
                    <div class="entity-cell-body">
                        <div class="entity-cell-title">${Shopium.escapeHtml(username)}</div>
                    </div>
                </div>
            </td>
            <td data-label="Товары" class="order-items">${Shopium.escapeHtml(renderItems(o))}</td>
            <td data-label="Сумма" class="order-total">${total} ₽</td>
            <td data-label="Дата" class="date-muted">${Shopium.escapeHtml(Shopium.formatDate(o.create, true))}</td>
            <td data-label="Статус">
                <span class="status-badge status-${Shopium.escapeHtml(st)}">
                    ${Shopium.escapeHtml(Shopium.orderStatusLabel(st))}
                </span>
            </td>
            <td data-label="Действия">
                <div class="action-buttons">${renderActionsHtml(st, o.id)}</div>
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
        itemsKey: 'orders',
        buildPayload: ({ offset, limit }) => ({
            mode: 'orders',
            token: Shopium.getToken(),
            status: status || null,
            prompt: prompt || '',
            limit: limit,
            offset: offset
        }),
        renderRow: renderRow,
        onError: (data) => {
            if (data && data.ok === false) {
                Shopium.showToast('Не удалось загрузить заказы', 'error');
            } else {
                Shopium.showToast('Ошибка сети', 'error');
            }
        },
        errorLog: 'orders load error'
    });

    if (!list) return;

    Shopium.bindRowActions({
        tbody: tbody,
        dataKey: 'oid',
        actionToState: {
            send: 'sent',
            deliver: 'delivered',
            cancel: 'cancelled'
        },
        buildPayload: ({ action, id }) => ({
            mode: 'order_action',
            token: Shopium.getToken(),
            oid: id,
            action: action
        }),
        getCurrentFilter: () => status,
        stateLabel: Shopium.orderStatusLabel,
        badgeClass: (s) => 'status-badge status-' + s,
        renderActions: renderActionsHtml,
        successMessage: 'Статус заказа обновлён',
        errorMessage: 'Не удалось обновить статус',
        errorLog: 'order_action error'
    });

    Shopium.bindSearch(searchForm, searchInput, (q) => {
        prompt = q;
        list.reload();
    });

    list.load();
})();

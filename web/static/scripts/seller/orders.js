// =====================================================
//  ЗАКАЗЫ МАГАЗИНА ПРОДАВЦА
// =====================================================
(function () {
    const PAGE_SIZE = 20;

    const pageEl      = document.querySelector('.orders-container');
    const tbody       = document.getElementById('ordersBody');
    const emptyEl     = document.getElementById('ordersEmpty');
    const loaderEl    = document.getElementById('ordersLoader');
    const moreBtn     = document.getElementById('ordersLoadMoreBtn');
    const searchForm  = document.getElementById('ordersSearchForm');
    const searchInput = document.getElementById('ordersSearchInput');

    if (!pageEl || !tbody) return;

    const SHOP_ID = Number(pageEl.dataset.shopId || 0) || null;
    if (!SHOP_ID) return;

    let status = 'all';
    let prompt = '';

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
        if (items.length) {
            return items.map((item) => {
                const title = item.product_title || ('#' + item.product_id);
                return `${item.quantity}× ${title}`;
            }).join(', ');
        }
        if (order.product_title) {
            return `${order.quantity || 1}× ${order.product_title}`;
        }
        if (order.product_id) {
            return `#${order.product_id} · ${order.quantity || 1} шт.`;
        }
        return '—';
    };

    const renderRow = (order) => {
        const tr = document.createElement('tr');
        tr.dataset.oid = order.id;
        tr.dataset.status = order.status || '';

        const st = order.status || 'created';
        const address = order.address || '';
        const username = order.username
            || order.user_name
            || (order.user && order.user.username)
            || (order.uid ? 'Пользователь #' + order.uid : '—');
        const avatar = Shopium.avatarUrl(order.user_avatar || (order.user && order.user.avatar));
        const itemsSummary = renderItems(order);
        const total = Number(order.price || 0).toFixed(2);

        tr.innerHTML = `
            <td>
                <div class="order-id">#${order.id}</div>
                ${address ? `<div class="order-user" title="${Shopium.escapeHtml(address)}">${Shopium.escapeHtml(address)}</div>` : ''}
            </td>
            <td>
                <div class="order-buyer">
                    <img class="order-buyer-avatar"
                         src="${Shopium.escapeHtml(avatar)}"
                         alt=""
                         loading="lazy">
                    <span>${Shopium.escapeHtml(username)}</span>
                </div>
            </td>
            <td class="order-items" title="${Shopium.escapeHtml(itemsSummary)}">
                ${Shopium.escapeHtml(itemsSummary)}
            </td>
            <td class="order-total">${total} ₽</td>
            <td class="order-date">${Shopium.escapeHtml(Shopium.formatDate(order.create, true))}</td>
            <td>
                <span class="status-badge status-${Shopium.escapeHtml(st)}">
                    ${Shopium.escapeHtml(Shopium.orderStatusLabel(st))}
                </span>
            </td>
            <td>
                <div class="action-buttons">${renderActionsHtml(st, order.id)}</div>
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
            sid: SHOP_ID,
            status: status === 'all' ? null : status,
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
        errorLog: 'seller orders load error'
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
            mode: 'seller_order',
            token: Shopium.getToken(),
            oid: id,
            action: action
        }),
        getCurrentFilter: () => (status === 'all' ? '' : status),
        stateLabel: Shopium.orderStatusLabel,
        badgeClass: (s) => 'status-badge status-' + s,
        renderActions: renderActionsHtml,
        successMessage: 'Статус заказа обновлён',
        errorMessage: 'Не удалось обновить статус',
        errorLog: 'seller_order error'
    });

    document.querySelectorAll('#statusFilters .chip[data-status]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#statusFilters .chip[data-status]').forEach((b) => {
                b.classList.remove('active');
            });
            btn.classList.add('active');
            status = btn.dataset.status || 'all';
            list.reload();
        });
    });

    Shopium.bindSearch(searchForm, searchInput, (q) => {
        prompt = q;
        list.reload();
    });

    list.load();
})();

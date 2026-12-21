// =====================================================
//  АДМИН — ПОЛЬЗОВАТЕЛИ
// =====================================================
(function () {
    const PAGE_SIZE = 20;

    const tbody       = document.getElementById('adminUsersBody');
    const emptyEl     = document.getElementById('adminEmpty');
    const loaderEl    = document.getElementById('adminLoader');
    const moreBtn     = document.getElementById('adminLoadMoreBtn');
    const searchForm  = document.getElementById('adminSearchForm');
    const searchInput = document.getElementById('adminSearchInput');

    if (!tbody) return;

    let role = new URLSearchParams(location.search).get('status')
        || tbody.dataset.status
        || '';
    let prompt = tbody.dataset.prompt
        || (searchInput && searchInput.value)
        || '';

    const renderAvatar = (u) => {
        const initial = (u.username || '?')[0].toUpperCase();
        return `<img src="${Shopium.escapeHtml(Shopium.avatarUrl(u.avatar))}"
                     alt=""
                     loading="lazy"
                     data-fallback-text="${Shopium.escapeHtml(initial)}">`;
    };

    const renderActionsHtml = (r, uid) => {
        if (r === 'customer') {
            return `
                <button class="btn btn-sm btn-soft-info btn-action" data-action="to_seller" data-uid="${uid}">Сделать продавцом</button>
                <button class="btn btn-sm btn-soft-warning btn-action" data-action="to_admin" data-uid="${uid}">Сделать админом</button>
            `;
        }
        if (r === 'seller') {
            return `
                <button class="btn btn-sm btn-soft-muted btn-action" data-action="to_customer" data-uid="${uid}">Сделать покупателем</button>
                <button class="btn btn-sm btn-soft-warning btn-action" data-action="to_admin" data-uid="${uid}">Сделать админом</button>
            `;
        }
        if (r === 'admin') {
            return `
                <button class="btn btn-sm btn-soft-muted btn-action" data-action="to_customer" data-uid="${uid}">Снять админа</button>
            `;
        }
        return '—';
    };

    const renderRow = (u) => {
        const tr = document.createElement('tr');
        tr.dataset.uid = u.id;
        tr.dataset.role = u.role || '';
        const roleValue = u.role || 'customer';

        tr.innerHTML = `
            <td data-label="Пользователь">
                <div class="entity-cell">
                    <div class="entity-cell-media round">${renderAvatar(u)}</div>
                    <div class="entity-cell-body">
                        <div class="entity-cell-title" title="${Shopium.escapeHtml(u.username || '')}">
                            ${Shopium.escapeHtml(u.username || 'Без имени')}
                        </div>
                        <div class="entity-cell-sub" title="${Shopium.escapeHtml(u.email || '')}">
                            ${Shopium.escapeHtml(u.email || '')}
                        </div>
                    </div>
                </div>
            </td>
            <td data-label="Роль">
                <span class="role-badge role-${Shopium.escapeHtml(roleValue)}">
                    ${Shopium.escapeHtml(Shopium.roleLabel(roleValue))}
                </span>
            </td>
            <td data-label="Регистрация" class="date-muted">${Shopium.escapeHtml(Shopium.formatDate(u.create) || '—')}</td>
            <td data-label="Действия">
                <div class="action-buttons">${renderActionsHtml(u.role, u.id)}</div>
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
        itemsKey: 'users',
        buildPayload: ({ offset, limit }) => ({
            mode: 'users',
            token: Shopium.getToken(),
            role: role || null,
            prompt: prompt || '',
            limit: limit,
            offset: offset
        }),
        renderRow: renderRow,
        onError: (data) => {
            if (data && data.ok === false) {
                Shopium.showToast('Не удалось загрузить пользователей', 'error');
            } else {
                Shopium.showToast('Ошибка сети', 'error');
            }
        },
        errorLog: 'users load error'
    });

    if (!list) return;

    Shopium.bindRowActions({
        tbody: tbody,
        dataKey: 'uid',
        dataStateKey: 'role',
        actionToState: {
            to_customer: 'customer',
            to_seller: 'seller',
            to_admin: 'admin'
        },
        buildPayload: ({ action, id }) => ({
            mode: 'user_action',
            token: Shopium.getToken(),
            uid: id,
            action: action
        }),
        getCurrentFilter: () => role,
        stateLabel: Shopium.roleLabel,
        badgeSelector: '.role-badge',
        badgeClass: (r) => 'role-badge role-' + r,
        renderActions: renderActionsHtml,
        successMessage: 'Роль обновлена',
        errorMessage: 'Не удалось обновить роль',
        errorLog: 'user_action error'
    });

    Shopium.bindSearch(searchForm, searchInput, (q) => {
        prompt = q;
        list.reload();
    });

    list.load();
})();

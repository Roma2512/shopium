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
    const toastEl     = document.getElementById('adminToast');

    const INITIAL_STATUS = new URLSearchParams(location.search).get('status') || tbody?.dataset.status || '';
    const INITIAL_PROMPT = tbody?.dataset.prompt || '';

    let status   = INITIAL_STATUS || '';
    let prompt   = INITIAL_PROMPT || '';
    let offset   = 0;
    let loading  = false;
    let finished = false;

    // ---- Утилиты ----
    const readCookie = (name) => {
        const match = document.cookie.match(
            new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)')
        );
        return match ? decodeURIComponent(match[1]) : '';
    };
    const getToken = () => readCookie('token') || '';

    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const showToast = (message, type = 'success') => {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.className = 'admin-toast show ' + type;
        clearTimeout(toastEl._timeout);
        toastEl._timeout = setTimeout(() => {
            toastEl.className = 'admin-toast ' + type;
        }, 3000);
    };

    const statusLabel = (s) => ({
        'created': 'Новый',
        'sent': 'Отправлен',
        'delivered': 'Доставлен',
        'cancelled': 'Отменён'
    }[s] || s || '—');

    const formatDate = (iso) => {
        if (!iso) return '—';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '—';
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        const hh = String(d.getHours()).padStart(2, '0');
        const mi = String(d.getMinutes()).padStart(2, '0');
        return `${dd}.${mm}.${yyyy} ${hh}:${mi}`;
    };

    const renderActionsHtml = (st, oid) => {
        if (st === 'created') {
            return `
                <button class="btn-action btn-send"   data-action="send"    data-oid="${oid}">Отправить</button>
                <button class="btn-action btn-cancel" data-action="cancel"  data-oid="${oid}">Отменить</button>
            `;
        }
        if (st === 'sent') {
            return `
                <button class="btn-action btn-deliver" data-action="deliver" data-oid="${oid}">Доставить</button>
                <button class="btn-action btn-cancel"  data-action="cancel"  data-oid="${oid}">Отменить</button>
            `;
        }
        if (st === 'delivered') {
            return '—';
        }
        if (st === 'cancelled') {
            return '—';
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
        const total = Number(o.total || 0).toFixed(2);

        tr.innerHTML = `
            <td>
                <div class="order-id">#${o.id}</div>
                ${o.address ? `<div class="order-user">${escapeHtml(o.address)}</div>` : ''}
            </td>
            <td>${escapeHtml(username)}</td>
            <td class="order-items">${escapeHtml(renderItems(o))}</td>
            <td class="order-total">${total} ₽</td>
            <td class="order-date">${escapeHtml(formatDate(o.create))}</td>
            <td>
                <span class="status-badge status-${escapeHtml(o.status || 'created')}">
                    ${escapeHtml(statusLabel(o.status))}
                </span>
            </td>
            <td>
                <div class="action-buttons">${renderActionsHtml(o.status, o.id)}</div>
            </td>
        `;
        return tr;
    };

    // ---- Загрузка ----
    const loadOrders = async () => {
        if (loading || finished) return;
        loading = true;
        loaderEl.classList.add('active');
        moreBtn.disabled = true;

        const payload = {
            mode: 'orders',
            token: getToken(),
            status: status || null,
            prompt: prompt || '',
            limit: PAGE_SIZE,
            offset: offset
        };

        try {
            const res = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!data || !data.ok) {
                finished = true;
                moreBtn.style.display = 'none';
                showToast('Не удалось загрузить заказы', 'error');
                return;
            }

            const items = Array.isArray(data.orders)
                ? data.orders
                : (Array.isArray(data.products) ? data.products : []);

            if (items.length === 0) {
                finished = true;
                moreBtn.style.display = 'none';
                if (offset === 0) emptyEl.style.display = 'block';
                return;
            }

            if (emptyEl.style.display !== 'none') emptyEl.style.display = 'none';

            const fragment = document.createDocumentFragment();
            items.forEach(o => fragment.appendChild(renderRow(o)));
            tbody.appendChild(fragment);

            offset += items.length;

            if (items.length < PAGE_SIZE) {
                finished = true;
                moreBtn.style.display = 'none';
            } else {
                moreBtn.style.display = 'inline-block';
            }
        } catch (err) {
            console.error('orders load error:', err);
            showToast('Ошибка сети', 'error');
            finished = true;
            moreBtn.style.display = 'none';
        } finally {
            loading = false;
            loaderEl.classList.remove('active');
            moreBtn.disabled = false;
        }
    };

    const reload = () => {
        tbody.innerHTML = '';
        emptyEl.style.display = 'none';
        moreBtn.style.display = 'none';
        offset = 0;
        finished = false;
        loading = false;
        loadOrders();
    };

    // ---- Действия ----
    const ACTION_TO_STATUS = {
        send: 'sent',
        deliver: 'delivered',
        cancel: 'cancelled'
    };

    const doAction = async (action, oid, btn) => {
        const newStatus = ACTION_TO_STATUS[action];
        if (!newStatus) return;

        const original = btn.textContent;
        btn.disabled = true;
        btn.textContent = '…';

        try {
            const res = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'order_action',
                    token: getToken(),
                    oid: oid,
                    action: action
                })
            });

            const data = await res.json();

            if (data && data.ok) {
                showToast('Статус заказа обновлён', 'success');

                const tr = tbody.querySelector(`tr[data-oid="${oid}"]`);
                if (tr) {
                    if (status && status !== newStatus) {
                        tr.remove();
                    } else {
                        tr.dataset.status = newStatus;
                        const badge = tr.querySelector('.status-badge');
                        if (badge) {
                            badge.className = 'status-badge status-' + newStatus;
                            badge.textContent = statusLabel(newStatus);
                        }
                        const actionsEl = tr.querySelector('.action-buttons');
                        if (actionsEl) actionsEl.innerHTML = renderActionsHtml(newStatus, oid);
                    }
                }
            } else {
                showToast('Не удалось обновить статус', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        } catch (err) {
            console.error('order_action error:', err);
            showToast('Ошибка сети', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    };

    // ---- Делегирование кликов ----
    tbody.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-action');
        if (!btn) return;
        const action = btn.dataset.action;
        const oid = Number(btn.dataset.oid);
        if (!action || !oid) return;
        doAction(action, oid, btn);
    });

    // ---- Поиск ----
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            prompt = (searchInput.value || '').trim();
            reload();
        });
    }

    // ---- «Показать ещё» ----
    if (moreBtn) moreBtn.addEventListener('click', loadOrders);

    // ---- Автоподгрузка ----
    if ('IntersectionObserver' in window && moreBtn) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && !loading && !finished) loadOrders();
            });
        }, { rootMargin: '200px' });
        io.observe(moreBtn);
    }

    // ---- Старт ----
    loadOrders();
})();
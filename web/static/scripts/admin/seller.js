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
        'pending': 'На модерации',
        'active': 'Активен',
        'blocked': 'Заблокирован'
    }[s] || s || '—');

    const sellerAvatar = (s) => {
        if (s.avatar) return '/avatar/' + s.avatar;
        return '/static/images/placeholder.png';
    };

    const renderActionsHtml = (st, sid) => {
        if (st === 'pending') {
            return `
                <button class="btn-action btn-approve" data-action="approve" data-sid="${sid}">Принять</button>
                <button class="btn-action btn-reject"  data-action="reject"  data-sid="${sid}">Отклонить</button>
            `;
        }
        if (st === 'active') {
            return `<button class="btn-action btn-block" data-action="block" data-sid="${sid}">Заблокировать</button>`;
        }
        if (st === 'blocked') {
            return `<button class="btn-action btn-unblock" data-action="unblock" data-sid="${sid}">Разблокировать</button>`;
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

        tr.innerHTML = `
            <td>
                <div class="seller-cell">
                    <img src="${escapeHtml(avatar)}"
                         alt=""
                         loading="lazy"
                         onerror="this.onerror=null;this.src='/static/images/placeholder.png'">
                    <div style="min-width:0">
                        <div class="seller-cell-name" title="${escapeHtml(s.store_name || '')}">
                            ${escapeHtml(s.store_name || 'Без названия')}
                        </div>
                        <div class="seller-cell-id">#${s.id}</div>
                    </div>
                </div>
            </td>
            <td>${escapeHtml(owner)}</td>
            <td>${escapeHtml(productsCount)}</td>
            <td>
                <span class="status-badge status-${escapeHtml(s.status || 'pending')}">
                    ${escapeHtml(statusLabel(s.status))}
                </span>
            </td>
            <td>
                <div class="action-buttons">${renderActionsHtml(s.status, s.id)}</div>
            </td>
        `;
        return tr;
    };

    // ---- Загрузка ----
    const loadSellers = async () => {
        if (loading || finished) return;
        loading = true;
        loaderEl.classList.add('active');
        moreBtn.disabled = true;

        const payload = {
            mode: 'sellers',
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
                showToast('Не удалось загрузить магазины', 'error');
                return;
            }

            const items = Array.isArray(data.sellers)
                ? data.sellers
                : (Array.isArray(data.products) ? data.products : []);

            if (items.length === 0) {
                finished = true;
                moreBtn.style.display = 'none';
                if (offset === 0) emptyEl.style.display = 'block';
                return;
            }

            if (emptyEl.style.display !== 'none') emptyEl.style.display = 'none';

            const fragment = document.createDocumentFragment();
            items.forEach(s => fragment.appendChild(renderRow(s)));
            tbody.appendChild(fragment);

            offset += items.length;

            if (items.length < PAGE_SIZE) {
                finished = true;
                moreBtn.style.display = 'none';
            } else {
                moreBtn.style.display = 'inline-block';
            }
        } catch (err) {
            console.error('sellers load error:', err);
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
        loadSellers();
    };

    // ---- Действия ----
    const ACTION_TO_STATUS = {
        approve: 'active',
        reject: 'blocked',
        block: 'blocked',
        unblock: 'active'
    };

    const doAction = async (action, sid, btn) => {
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
                    mode: 'seller_action',
                    token: getToken(),
                    sid: sid,
                    action: action
                })
            });

            const data = await res.json();

            if (data && data.ok) {
                showToast('Статус обновлён', 'success');

                const tr = tbody.querySelector(`tr[data-sid="${sid}"]`);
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
                        if (actionsEl) actionsEl.innerHTML = renderActionsHtml(newStatus, sid);
                    }
                }
            } else {
                showToast('Не удалось обновить статус', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        } catch (err) {
            console.error('seller_action error:', err);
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
        const sid = Number(btn.dataset.sid);
        if (!action || !sid) return;
        doAction(action, sid, btn);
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
    if (moreBtn) moreBtn.addEventListener('click', loadSellers);

    // ---- Автоподгрузка ----
    if ('IntersectionObserver' in window && moreBtn) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && !loading && !finished) loadSellers();
            });
        }, { rootMargin: '200px' });
        io.observe(moreBtn);
    }

    // ---- Старт ----
    loadSellers();
})();
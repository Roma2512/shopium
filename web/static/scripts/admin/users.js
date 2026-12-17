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
    const toastEl     = document.getElementById('adminToast');

    const INITIAL_ROLE = new URLSearchParams(location.search).get('status') || tbody?.dataset.status || '';
    const INITIAL_PROMPT = tbody?.dataset.prompt || '';

    let role     = INITIAL_ROLE || '';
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

    const roleLabel = (r) => ({
        'customer': 'Покупатель',
        'seller': 'Продавец',
        'admin': 'Администратор'
    }[r] || r || '—');

    const formatDate = (iso) => {
        if (!iso) return '—';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '—';
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}.${mm}.${yyyy}`;
    };

    const renderAvatar = (u) => {
        const initial = (u.username || '?')[0].toUpperCase();
        if (u.avatar) {
            return `<img src="/avatar/${escapeHtml(u.avatar)}"
                         alt=""
                         onerror="this.onerror=null;this.parentNode.textContent='${escapeHtml(initial)}'">`;
        }
        return escapeHtml(initial);
    };

    const renderActionsHtml = (r, uid) => {
        if (r === 'customer') {
            return `
                <button class="btn-action btn-to-seller" data-action="to_seller" data-uid="${uid}">Сделать продавцом</button>
                <button class="btn-action btn-to-admin"  data-action="to_admin"  data-uid="${uid}">Сделать админом</button>
            `;
        }
        if (r === 'seller') {
            return `
                <button class="btn-action btn-to-customer" data-action="to_customer" data-uid="${uid}">Сделать покупателем</button>
                <button class="btn-action btn-to-admin"    data-action="to_admin"    data-uid="${uid}">Сделать админом</button>
            `;
        }
        if (r === 'admin') {
            return `
                <button class="btn-action btn-to-customer" data-action="to_customer" data-uid="${uid}">Снять админа</button>
            `;
        }
        return '—';
    };

    const renderRow = (u) => {
        const tr = document.createElement('tr');
        tr.dataset.uid = u.id;
        tr.dataset.role = u.role || '';

        tr.innerHTML = `
            <td>
                <div class="user-cell">
                    <div class="user-cell-avatar">${renderAvatar(u)}</div>
                    <div style="min-width:0">
                        <div class="user-cell-name" title="${escapeHtml(u.username || '')}">
                            ${escapeHtml(u.username || 'Без имени')}
                        </div>
                        <div class="user-cell-email" title="${escapeHtml(u.email || '')}">
                            ${escapeHtml(u.email || '')}
                        </div>
                    </div>
                </div>
            </td>
            <td>
                <span class="role-badge role-${escapeHtml(u.role || 'customer')}">
                    ${escapeHtml(roleLabel(u.role))}
                </span>
            </td>
            <td>${escapeHtml(formatDate(u.create))}</td>
            <td>
                <div class="action-buttons">${renderActionsHtml(u.role, u.id)}</div>
            </td>
        `;
        return tr;
    };

    // ---- Загрузка ----
    const loadUsers = async () => {
        if (loading || finished) return;
        loading = true;
        loaderEl.classList.add('active');
        moreBtn.disabled = true;

        const payload = {
            mode: 'users',
            token: getToken(),
            role: role || null,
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
                showToast('Не удалось загрузить пользователей', 'error');
                return;
            }

            const items = Array.isArray(data.users)
                ? data.users
                : (Array.isArray(data.products) ? data.products : []);

            if (items.length === 0) {
                finished = true;
                moreBtn.style.display = 'none';
                if (offset === 0) emptyEl.style.display = 'block';
                return;
            }

            if (emptyEl.style.display !== 'none') emptyEl.style.display = 'none';

            const fragment = document.createDocumentFragment();
            items.forEach(u => fragment.appendChild(renderRow(u)));
            tbody.appendChild(fragment);

            offset += items.length;

            if (items.length < PAGE_SIZE) {
                finished = true;
                moreBtn.style.display = 'none';
            } else {
                moreBtn.style.display = 'inline-block';
            }
        } catch (err) {
            console.error('users load error:', err);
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
        loadUsers();
    };

    // ---- Действия ----
    const ACTION_TO_ROLE = {
        to_customer: 'customer',
        to_seller: 'seller',
        to_admin: 'admin'
    };

    const doAction = async (action, uid, btn) => {
        const newRole = ACTION_TO_ROLE[action];
        if (!newRole) return;

        const original = btn.textContent;
        btn.disabled = true;
        btn.textContent = '…';

        try {
            const res = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'user_action',
                    token: getToken(),
                    uid: uid,
                    action: action
                })
            });

            const data = await res.json();

            if (data && data.ok) {
                showToast('Роль обновлена', 'success');

                const tr = tbody.querySelector(`tr[data-uid="${uid}"]`);
                if (tr) {
                    if (role && role !== newRole) {
                        tr.remove();
                    } else {
                        tr.dataset.role = newRole;
                        const badge = tr.querySelector('.role-badge');
                        if (badge) {
                            badge.className = 'role-badge role-' + newRole;
                            badge.textContent = roleLabel(newRole);
                        }
                        const actionsEl = tr.querySelector('.action-buttons');
                        if (actionsEl) actionsEl.innerHTML = renderActionsHtml(newRole, uid);
                    }
                }
            } else {
                showToast('Не удалось обновить роль', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        } catch (err) {
            console.error('user_action error:', err);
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
        const uid = Number(btn.dataset.uid);
        if (!action || !uid) return;
        doAction(action, uid, btn);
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
    if (moreBtn) moreBtn.addEventListener('click', loadUsers);

    // ---- Автоподгрузка ----
    if ('IntersectionObserver' in window && moreBtn) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && !loading && !finished) loadUsers();
            });
        }, { rootMargin: '200px' });
        io.observe(moreBtn);
    }

    // ---- Старт ----
    loadUsers();
})();
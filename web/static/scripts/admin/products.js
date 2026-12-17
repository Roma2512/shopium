const PAGE_SIZE = 20;

const tbody       = document.getElementById('adminProductsBody');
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

console.log(status);
console.log(prompt);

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
    'draft': 'На модерации',
    'pending': 'На проверке',
    'active': 'Активен',
    'blocked': 'Заблокирован',
    'archived': 'Архивирован'
}[s] || s || '—');

// Product.images — JSON-список; Product.image — на случай старого поля
const productImg = (p) => {
    if (Array.isArray(p.images) && p.images.length && p.images[0]) return p.images[0];
    if (typeof p.images === 'string' && p.images) return p.images;
    if (p.image) return p.image;
    return '/static/images/placeholder.png';
};

// В ответе /api mode=products нет seller_name — показываем id как fallback
const sellerDisplay = (p) => {
    if (p.seller_name) return p.seller_name;
    if (p.seller && p.seller.store_name) return p.seller.store_name;
    if (p.seller_id != null) return '#' + p.seller_id;
    return '-';
};

const renderActionsHtml = (st, pid) => {
    if (st === 'draft') {
        return `
            <button class="btn-action btn-approve" data-action="approve" data-pid="${pid}">Принять</button>
            <button class="btn-action btn-reject"  data-action="reject"  data-pid="${pid}">Отклонить</button>
        `;
    }
    if (st === 'pending') {
        return `
            <button class="btn-action btn-approve" data-action="approve" data-pid="${pid}">Подтвердить</button>
            <button class="btn-action btn-reject"  data-action="reject"  data-pid="${pid}">Отклонить</button>
        `;
    }
    if (st === 'active') {
        return `
            <button class="btn-action btn-block" data-action="block" data-pid="${pid}">Заблокировать</button>
            <button class="btn-action btn-archive" data-action="archive" data-pid="${pid}">Заархивировать</button>
        `;
    }
    if (st === 'blocked') {
        return `<button class="btn-action btn-unblock" data-action="unblock" data-pid="${pid}">Разблокировать</button>`;
    }
    if (st === 'archived') {
        return `<button class="btn-action btn-unarchive" data-action="unarchive" data-pid="${pid}">Разархивировать</button>`;
    }
    return '—';
};

const renderRow = (p) => {
    const tr = document.createElement('tr');
    tr.dataset.pid = p.id;
    tr.dataset.status = p.status || '';

    const img = productImg(p);
    const price = Number(p.price || 0).toFixed(2);

    tr.innerHTML = `
        <td>
            <div class="product-cell">
                <img src="${escapeHtml(img)}"
                     alt=""
                     loading="lazy"
                     onerror="this.onerror=null;this.src='/static/images/placeholder.png'">
                <div style="min-width:0">
                    <div class="product-cell-title" title="${escapeHtml(p.title || '')}">
                        ${escapeHtml(p.title || 'Без названия')}
                    </div>
                    <div class="product-cell-id">#${p.id}</div>
                </div>
            </div>
        </td>
        <td>${escapeHtml(sellerDisplay(p))}</td>
        <td>${price} ₽</td>
        <td>
            <span class="status-badge status-${escapeHtml(p.status || 'draft')}">
                ${escapeHtml(statusLabel(p.status))}
            </span>
        </td>
        <td>
            <div class="action-buttons">${renderActionsHtml(p.status, p.id)}</div>
        </td>
    `;
    return tr;
};

// ---- Загрузка списка ----
const loadProducts = async () => {
    if (loading || finished) return;
    loading = true;
    loaderEl.classList.add('active');
    moreBtn.disabled = true;

    // «Все» → status = null, чтобы бекенд не фильтровал
    const payload = {
        mode: 'products',
        prompt: prompt || '',
        limit: PAGE_SIZE,
        offset: offset
    };
    if (status) payload.status = status;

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
            showToast('Не удалось загрузить товары', 'error');
            return;
        }

        const items = Array.isArray(data.products) ? data.products : [];

        if (items.length === 0) {
            finished = true;
            moreBtn.style.display = 'none';
            if (offset === 0) emptyEl.style.display = 'block';
            return;
        }

        if (emptyEl.style.display !== 'none') emptyEl.style.display = 'none';

        const fragment = document.createDocumentFragment();
        items.forEach(p => fragment.appendChild(renderRow(p)));
        tbody.appendChild(fragment);

        offset += items.length;

        if (items.length < PAGE_SIZE) {
            finished = true;
            moreBtn.style.display = 'none';
        } else {
            moreBtn.style.display = 'inline-block';
        }
    } catch (err) {
        console.error('products load error:', err);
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
    loadProducts();
};

// ---- Действия ----
const ACTION_TO_STATUS = {
    approve: 'active',
    reject: 'archived',
    block: 'blocked',
    unblock: 'active',
    archive: 'archived',
    unarchive: 'active'
};

const doAction = async (action, pid, btn) => {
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
                mode: 'product_action',
                token: getToken(),
                pid: pid,
                action: action
            })
        });

        const data = await res.json();

        if (data && data.ok) {
            showToast('Статус обновлён', 'success');

            const tr = tbody.querySelector(`tr[data-pid="${pid}"]`);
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
                    if (actionsEl) actionsEl.innerHTML = renderActionsHtml(newStatus, pid);
                }
            }
        } else {
            showToast('Не удалось обновить статус', 'error');
            btn.disabled = false;
            btn.textContent = original;
        }
    } catch (err) {
        console.error('product_action error:', err);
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
    const pid = Number(btn.dataset.pid);
    if (!action || !pid) return;
    doAction(action, pid, btn);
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
if (moreBtn) moreBtn.addEventListener('click', loadProducts);

// ---- Автоподгрузка ----
if ('IntersectionObserver' in window && moreBtn) {
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting && !loading && !finished) loadProducts();
        });
    }, { rootMargin: '200px' });
    io.observe(moreBtn);
}

// ---- Старт ----
loadProducts();
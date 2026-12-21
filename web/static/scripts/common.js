/* =====================================================
   ОБЩИЕ УТИЛИТЫ ФРОНТЕНДА
   ===================================================== */
(function (window, document) {
    'use strict';

    const FALLBACK_IMAGE = '/static/images/product.webp';

    function ready(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    function readCookie(name) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const match = document.cookie.match(new RegExp('(?:^|; )' + escaped + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]) : '';
    }

    function getToken() {
        return readCookie('token') || readCookie('auth_token') || readCookie('access_token') || '';
    }

    function setTokenCookie(token, days = 30) {
        const maxAge = days * 24 * 60 * 60;
        document.cookie =
            'token=' + encodeURIComponent(token) +
            '; path=/; max-age=' + maxAge +
            '; samesite=Lax';
    }

    async function api(payload, options = {}) {
        const res = await fetch(options.url || '/api', {
            method: 'POST',
            headers: Object.assign({ 'Content-Type': 'application/json' }, options.headers || {}),
            credentials: 'same-origin',
            body: JSON.stringify(payload),
            signal: options.signal
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function showToast(message, type = 'success') {
        let toast = document.getElementById('toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast';
            toast.className = 'toast';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.className = 'toast show ' + type;
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => {
            toast.className = 'toast ' + type;
        }, 3000);
    }

    function formatDate(value, withTime = false) {
        if (!value) return '';
        const d = new Date(value);
        if (isNaN(d.getTime())) return '';
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        if (!withTime) return dd + '.' + mm + '.' + yyyy;
        const hh = String(d.getHours()).padStart(2, '0');
        const mi = String(d.getMinutes()).padStart(2, '0');
        return dd + '.' + mm + '.' + yyyy + ' ' + hh + ':' + mi;
    }

    function formatRub(value) {
        return Number(value || 0).toLocaleString('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }) + ' ₽';
    }

    function formatPrice(value) {
        return Number(value || 0).toLocaleString('ru-RU') + ' ₽';
    }

    function pluralize(count, one, few, many) {
        const lastDigit = count % 10;
        const lastTwo = count % 100;
        if (lastDigit === 1 && lastTwo !== 11) return one;
        if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwo)) return few;
        return many;
    }

    function reviewsWord(count) {
        return pluralize(count, 'отзыв', 'отзыва', 'отзывов');
    }

    const ICON_BASE = '/static/images/';

    function iconHtml(name, cls) {
        const className = cls ? 'icon ' + cls : 'icon';
        return '<img src="' + ICON_BASE + name + '.webp" alt="" class="' + className + '">';
    }

    function renderStarSpans(rating) {
        const r = Math.max(0, Math.min(5, Number(rating) || 0));
        let html = '';
        for (let i = 1; i <= 5; i++) {
            html += '<span class="star' + (i <= r ? ' active' : '') + '">' + iconHtml('star') + '</span>';
        }
        return html;
    }

    function renderStarString(rating) {
        return renderStarSpans(rating);
    }

    function highlightText(text, query) {
        const safeText = escapeHtml(text);
        if (!query) return safeText;
        const safeQuery = escapeHtml(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        try {
            return safeText.replace(new RegExp('(' + safeQuery + ')', 'gi'), '<mark>$1</mark>');
        } catch (e) {
            return safeText;
        }
    }

    function isValidImageUrl(url) {
        return typeof url === 'string' && /^(https?:\/\/|\/)/.test(url);
    }

    function productImageUrl(name) {
        if (Array.isArray(name)) name = name.find(Boolean) || '';
        if (!name) return FALLBACK_IMAGE;
        if (/^https?:\/\//.test(name) || name.startsWith('/')) return name;
        return '/cover/' + encodeURIComponent(name);
    }

    function avatarUrl(name) {
        if (!name) return '/avatar/default';
        if (/^https?:\/\//.test(name) || name.startsWith('/')) return name;
        return '/avatar/' + encodeURIComponent(name);
    }

    function normalizeImages(images) {
        if (Array.isArray(images)) return images;
        if (typeof images === 'string' && images.trim()) {
            try {
                const parsed = JSON.parse(images);
                if (Array.isArray(parsed)) return parsed;
            } catch (e) { /* not JSON */ }
            return images.split(',').map((s) => s.trim()).filter(Boolean);
        }
        return [];
    }

    function readFileAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('read error'));
            reader.readAsDataURL(file);
        });
    }

    const PRODUCT_STATUS_LABELS = {
        draft: 'Черновик',
        pending: 'На проверке',
        active: 'Активен',
        blocked: 'Заблокирован',
        archived: 'Архив'
    };
    const SELLER_STATUS_LABELS = {
        pending: 'На модерации',
        active: 'Активен',
        blocked: 'Заблокирован'
    };
    const ORDER_STATUS_LABELS = {
        created: 'Новый',
        sent: 'Отправлен',
        delivered: 'Доставлен',
        cancelled: 'Отменён'
    };
    const ROLE_LABELS = {
        customer: 'Покупатель',
        seller: 'Продавец',
        admin: 'Администратор'
    };

    function mapLabel(map, value, fallback = '—') {
        return map[value] || value || fallback;
    }

    /* Единая обработка ошибок загрузки изображений */
    document.addEventListener('error', (event) => {
        const img = event.target;
        if (!img || img.tagName !== 'IMG') return;
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = '1';
        if (img.dataset.fallbackText && img.parentNode) {
            img.parentNode.textContent = img.dataset.fallbackText;
            return;
        }
        img.src = img.dataset.fallback || FALLBACK_IMAGE;
    }, true);

     document.addEventListener('click', (event) => {
        const cell = event.target.closest('td[data-href]');
        if (cell) location.href = cell.dataset.href;
    });

    /* «Показать ещё» / бесконечная лента для списков */
    function createPagedList(options) {
        const container = options.container;
        if (!container) return null;

        const emptyEl = options.emptyEl || null;
        const loaderEl = options.loaderEl || null;
        const moreBtn = options.moreBtn || null;
        const pageSize = options.pageSize || 20;
        const itemsKey = options.itemsKey || 'products';
        const extractItems = options.extractItems || ((data) => {
            if (Array.isArray(data[itemsKey])) return data[itemsKey];
            if (Array.isArray(data.products)) return data.products;
            return [];
        });

        let offset = 0;
        let loading = false;
        let finished = false;
        let requestSeq = 0;

        function setMoreVisible(visible) {
            if (moreBtn) moreBtn.classList.toggle('hidden', !visible);
        }

        function showEmpty(show) {
            if (emptyEl) emptyEl.classList.toggle('hidden', !show);
        }

        async function load() {
            if (loading || finished) return false;
            const seq = ++requestSeq;
            loading = true;
            if (loaderEl) loaderEl.classList.add('active');
            if (moreBtn) moreBtn.disabled = true;

            try {
                const data = await api(options.buildPayload({ offset, limit: pageSize }));
                if (seq !== requestSeq) return false;

                if (!data || data.ok !== true) {
                    finished = true;
                    setMoreVisible(false);
                    if (options.onError) options.onError(data);
                    return false;
                }

                const items = extractItems(data) || [];
                if (items.length === 0) {
                    finished = true;
                    setMoreVisible(false);
                    if (offset === 0) {
                        showEmpty(true);
                        if (options.onEmpty) options.onEmpty();
                    }
                    if (options.onFinish) options.onFinish();
                    return false;
                }

                showEmpty(false);

                const fragment = document.createDocumentFragment();
                items.forEach((item) => {
                    const node = options.renderRow(item, data);
                    if (node) fragment.appendChild(node);
                });
                container.appendChild(fragment);

                offset += items.length;
                if (options.onPage) options.onPage(items, data);

                if (items.length < pageSize) {
                    finished = true;
                    setMoreVisible(false);
                    if (options.onFinish) options.onFinish();
                } else {
                    setMoreVisible(true);
                }
                return true;
            } catch (err) {
                if (seq !== requestSeq) return false;
                console.error(options.errorLog || 'list load error:', err);
                finished = true;
                setMoreVisible(false);
                if (options.onError) options.onError(err);
                return false;
            } finally {
                if (seq === requestSeq) {
                    loading = false;
                    if (loaderEl) loaderEl.classList.remove('active');
                    if (moreBtn) moreBtn.disabled = false;
                }
            }
        }

        function reload() {
            requestSeq++;
            loading = false;
            finished = false;
            offset = 0;
            container.innerHTML = '';
            showEmpty(false);
            setMoreVisible(false);
            return load();
        }

        if (moreBtn) {
            moreBtn.addEventListener('click', load);
            if (options.autoLoadOnIntersect !== false && 'IntersectionObserver' in window) {
                const io = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting && !loading && !finished) load();
                    });
                }, { rootMargin: '200px' });
                io.observe(moreBtn);
            }
        }

        return {
            load,
            reload,
            getOffset: () => offset,
            isFinished: () => finished
        };
    }

    function bindSearch(form, input, onSearch) {
        if (!form) return;
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            onSearch((input && input.value || '').trim());
        });
    }

    /* Единый обработчик кнопок смены статуса/роли в таблицах */
    function bindRowActions(options) {
        const tbody = options.tbody;
        if (!tbody) return;
        const dataKey = options.dataKey || 'pid';
        const buttonSelector = options.buttonSelector || '.btn-action';
        const actionToState = options.actionToState || {};

        tbody.addEventListener('click', async (event) => {
            const btn = event.target.closest(buttonSelector);
            if (!btn) return;
            const action = btn.dataset.action;
            const id = Number(btn.dataset[dataKey]);
            if (!action || !id) return;

            const newState = actionToState[action];
            if (!newState) return;

            const original = btn.textContent;
            btn.disabled = true;
            btn.textContent = '…';

            try {
                const data = await api(options.buildPayload({ action, id, btn }));
                if (data && data.ok) {
                    showToast(options.successMessage || 'Статус обновлён', 'success');
                    const rowSelector = options.rowSelector || ((rowId) => 'tr[data-' + dataKey + '="' + rowId + '"]');
                    const tr = tbody.querySelector(rowSelector(id));
                    if (tr) {
                        const currentFilter = options.getCurrentFilter ? options.getCurrentFilter() : '';
                        if (currentFilter && currentFilter !== newState) {
                            tr.remove();
                        } else {
                            tr.dataset.status = newState;
                            if (options.dataStateKey) tr.dataset[options.dataStateKey] = newState;
                            const badge = tr.querySelector(options.badgeSelector || '.status-badge');
                            if (badge && options.stateLabel) {
                                badge.className = options.badgeClass
                                    ? options.badgeClass(newState)
                                    : 'status-badge status-' + newState;
                                badge.textContent = options.stateLabel(newState);
                            }
                            const actionsEl = tr.querySelector('.action-buttons');
                            if (actionsEl && options.renderActions) {
                                actionsEl.innerHTML = options.renderActions(newState, id);
                            }
                        }
                    }
                    if (options.onSuccess) options.onSuccess(data, { action, id, btn });
                } else {
                    showToast(options.errorMessage || 'Не удалось обновить статус', 'error');
                    btn.disabled = false;
                    btn.textContent = original;
                    if (options.onError) options.onError(data);
                }
            } catch (err) {
                console.error(options.errorLog || 'row action error:', err);
                showToast('Ошибка сети', 'error');
                btn.disabled = false;
                btn.textContent = original;
            }
        });
    }

    /* =====================================================
       ДИАЛОГИ: alert / confirm / prompt
       ===================================================== */
    function openDialog(options) {
        return new Promise((resolve) => {
            const opts = options || {};
            const type = opts.type || 'alert';
            const isPrompt = type === 'prompt';
            const isConfirm = type === 'confirm';

            const overlay = document.createElement('div');
            overlay.className = 'shopium-dialog-overlay';

            const dialog = document.createElement('div');
            dialog.className = 'shopium-dialog' +
                (opts.danger ? ' shopium-dialog--danger' : '');
            dialog.setAttribute('role', isConfirm || isPrompt ? 'dialog' : 'alertdialog');
            dialog.setAttribute('aria-modal', 'true');

            const titleId = 'shopium-dialog-title-' + Date.now();
            dialog.setAttribute('aria-labelledby', titleId);

            const previousFocus = document.activeElement;
            let settled = false;

            const finish = (value) => {
                if (settled) return;
                settled = true;
                document.removeEventListener('keydown', onKeyDown, true);
                overlay.classList.remove('active');
                setTimeout(() => {
                    overlay.remove();
                    if (previousFocus && typeof previousFocus.focus === 'function') {
                        previousFocus.focus();
                    }
                }, 150);
                resolve(value);
            };

            const onKeyDown = (event) => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    finish(isPrompt ? null : false);
                } else if (event.key === 'Enter') {
                    if (event.target && event.target.tagName === 'TEXTAREA') return;
                    event.preventDefault();
                    confirmAction();
                } else if (event.key === 'Tab') {
                    const focusable = Array.from(dialog.querySelectorAll(
                        'button:not(:disabled), input:not(:disabled)'
                    ));
                    if (!focusable.length) return;
                    const first = focusable[0];
                    const last = focusable[focusable.length - 1];
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }
            };

            const header = document.createElement('div');
            header.className = 'shopium-dialog-header';

            const title = document.createElement('h2');
            title.className = 'shopium-dialog-title';
            title.id = titleId;
            title.textContent = opts.title || (isConfirm ? 'Подтверждение' : isPrompt ? 'Ввод' : 'Уведомление');
            header.appendChild(title);

            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'shopium-dialog-close';
            closeBtn.setAttribute('aria-label', 'Закрыть');
            closeBtn.textContent = '×';
            closeBtn.addEventListener('click', () => finish(isPrompt ? null : false));
            header.appendChild(closeBtn);
            dialog.appendChild(header);

            if (opts.message) {
                const message = document.createElement('p');
                message.className = 'shopium-dialog-message';
                message.textContent = opts.message;
                dialog.appendChild(message);
            }

            let input = null;
            if (isPrompt) {
                input = document.createElement('input');
                input.type = opts.inputType || 'text';
                input.className = 'shopium-dialog-input';
                input.value = opts.defaultValue != null ? String(opts.defaultValue) : '';
                if (opts.placeholder) input.placeholder = opts.placeholder;
                if (opts.maxLength) input.maxLength = opts.maxLength;
                dialog.appendChild(input);
            }

            const footer = document.createElement('div');
            footer.className = 'shopium-dialog-actions';

            const confirmAction = () => {
                if (isPrompt) {
                    if (opts.required && !input.value.trim()) {
                        input.focus();
                        input.classList.add('shopium-dialog-input--invalid');
                        return;
                    }
                    finish(input.value);
                } else if (isConfirm) {
                    finish(true);
                } else {
                    finish(undefined);
                }
            };

            if (isConfirm || isPrompt) {
                const cancelBtn = document.createElement('button');
                cancelBtn.type = 'button';
                cancelBtn.className = 'btn btn-outline';
                cancelBtn.textContent = opts.cancelText || 'Отмена';
                cancelBtn.addEventListener('click', () => finish(isPrompt ? null : false));
                footer.appendChild(cancelBtn);
            }

            const okBtn = document.createElement('button');
            okBtn.type = 'button';
            okBtn.className = 'btn btn-primary shopium-dialog-confirm';
            okBtn.textContent = opts.okText || (isConfirm ? 'Подтвердить' : isPrompt ? 'Сохранить' : 'ОК');
            okBtn.addEventListener('click', confirmAction);
            footer.appendChild(okBtn);

            dialog.appendChild(footer);
            overlay.appendChild(dialog);
            document.body.appendChild(overlay);

            if (input) {
                input.addEventListener('input', () => {
                    input.classList.remove('shopium-dialog-input--invalid');
                });
            }

            overlay.addEventListener('mousedown', (event) => {
                if (event.target === overlay) finish(isPrompt ? null : false);
            });

            document.addEventListener('keydown', onKeyDown, true);
            requestAnimationFrame(() => overlay.classList.add('active'));

            setTimeout(() => {
                if (input) {
                    input.focus();
                    input.select();
                } else {
                    okBtn.focus();
                }
            }, 50);
        });
    }

    function alert(message, options) {
        return openDialog(Object.assign({ type: 'alert', message }, options || {}));
    }

    function confirm(message, options) {
        return openDialog(Object.assign({ type: 'confirm', message }, options || {}));
    }

    function prompt(message, defaultValue, options) {
        return openDialog(Object.assign({
            type: 'prompt',
            message,
            defaultValue
        }, options || {}));
    }

    window.Shopium = {
        alert,
        confirm,
        prompt,
        ready,
        readCookie,
        getToken,
        setTokenCookie,
        api,
        postApi: api,
        escapeHtml,
        showToast,
        formatDate,
        formatRub,
        formatPrice,
        pluralize,
        reviewsWord,
        iconHtml,
        renderStarSpans,
        renderStarString,
        highlightText,
        isValidImageUrl,
        productImageUrl,
        avatarUrl,
        normalizeImages,
        readFileAsDataURL,
        productStatusLabel: (s) => mapLabel(PRODUCT_STATUS_LABELS, s),
        sellerStatusLabel: (s) => mapLabel(SELLER_STATUS_LABELS, s),
        orderStatusLabel: (s) => mapLabel(ORDER_STATUS_LABELS, s),
        roleLabel: (r) => mapLabel(ROLE_LABELS, r),
        createPagedList,
        bindSearch,
        bindRowActions
    };
})(window, document);

// =====================================================
//  ХЕЛПЕРЫ
// =====================================================
function readCookie(name) {
    const match = document.cookie.match(
        new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)')
    );
    return match ? decodeURIComponent(match[1]) : '';
}

const getToken = () => readCookie('token') || '';

function getProductId() {
    const el = document.querySelector('[data-product-id]');
    if (!el) return null;
    const id = el.dataset.productId;
    return id;
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = 'toast show ' + type;

    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.className = 'toast ' + type;
    }, 3000);
}

// =====================================================
//  ГАЛЕРЕЯ (несколько изображений)
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
    const mainImg = document.getElementById('productMainImg');
    const thumbs = document.getElementById('productThumbs');
    if (!mainImg || !thumbs) return;

    const thumbEls = Array.from(thumbs.querySelectorAll('.product-thumb'));

    const setActive = (idx) => {
        thumbEls.forEach((el, i) => {
            el.classList.toggle('active', i === idx);
        });
    };

    thumbEls.forEach((el, idx) => {
        el.addEventListener('click', () => {
            mainImg.src = el.src;
            setActive(idx);
        });

        el.addEventListener('mouseenter', () => {
            mainImg.src = el.src;
        });
    });

    thumbs.addEventListener('mouseleave', () => {
        const active = thumbs.querySelector('.product-thumb.active');
        if (active) mainImg.src = active.src;
    });
});

// =====================================================
//  ДОБАВЛЕНИЕ В КОРЗИНУ
// =====================================================
window.addToCart = async function (pid, successMsg) {
    const token = getToken();

    if (!token) {
        window.location.href = "/auth/login"
        return;
    }

    try {
        const res = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'add_cart',
                token: token,
                pid: pid
            })
        });

        const data = await res.json();

        if (data && data.ok) {
            showToast(successMsg || 'Товар добавлен в корзину', 'success');
        } else {
            showToast('Не удалось добавить товар в корзину', 'error');
        }
    } catch (err) {
        console.error('add_cart error:', err);
        showToast('Ошибка сети. Попробуйте позже.', 'error');
    }
};

// =====================================================
//  ОФОРМЛЕНИЕ ЗАКАЗА (кнопка «Заказать»)
// =====================================================
window.orderProduct = async function (pid, quantity) {
    const token = getToken();

    if (!token) {
        window.location.href = "/auth/login"
        return;
    }

    const btn = document.getElementById('orderBtn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Оформляем…';
    }

    try {
        const res = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mode: 'order',
                token: token,
                pid: pid,
                quantity: quantity
            })
        });

        const data = await res.json();

        if (data && data.ok) {
            showToast('Заказ оформлен!', 'success');
            if (btn) btn.textContent = 'Заказано ✓';
        } else {
            showToast('Не удалось оформить заказ', 'error');
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Заказать';
            }
        }
    } catch (err) {
        console.error('order error:', err);
        showToast('Ошибка сети. Попробуйте позже.', 'error');
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Заказать';
        }
    }
};

// =====================================================
//  АВТОРИЗАЦИЯ + ФОРМА ОТЗЫВА
// =====================================================
let selectedRating = 0;

document.addEventListener('DOMContentLoaded', async () => {
    const ratingInput = document.getElementById('ratingInput');
    const stars = ratingInput ? ratingInput.querySelectorAll('.star') : [];

    if (stars.length) {
        stars.forEach((star) => {
            star.addEventListener('mouseenter', () => {
                const val = Number(star.dataset.value);
                stars.forEach((s) => {
                    s.classList.toggle('hover', Number(s.dataset.value) <= val);
                });
            });

            star.addEventListener('click', () => {
                selectedRating = Number(star.dataset.value);
                stars.forEach((s) => {
                    s.classList.toggle('active', Number(s.dataset.value) <= selectedRating);
                });
            });
        });

        ratingInput.addEventListener('mouseleave', () => {
            stars.forEach((s) => s.classList.remove('hover'));
        });
    }

    const token = getToken();
    const formCard = document.getElementById('reviewFormCard');

    if (token && formCard) {
        try {
            const res = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode: 'auth', token: token })
            });
            const data = await res.json();

            if (data && data.ok) {
                formCard.style.display = 'block';
            }
        } catch (err) {
            console.error('auth check error:', err);
        }
    }

    const submitBtn = document.getElementById('reviewSubmitBtn');
    if (submitBtn) {
        submitBtn.addEventListener('click', async () => {
            if (selectedRating === 0) {
                showToast('Поставьте оценку', 'error');
                return;
            }

            const token = getToken();
            if (!token) {
                showToast('Войдите в аккаунт', 'error');
                return;
            }

            const textEl = document.getElementById('reviewText');
            const text = textEl ? textEl.value.trim() : '';

            submitBtn.disabled = true;
            submitBtn.textContent = 'Отправка…';

            try {
                const res = await fetch('/api', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        mode: 'send_review',
                        token: token,
                        pid: getProductId(),
                        rating: selectedRating,
                        text: text
                    })
                });

                const data = await res.json();

                if (data && data.ok) {
                    showToast('Отзыв отправлен', 'success');
                    setTimeout(() => location.reload(), 800);
                } else {
                    showToast('Вы можете оставить отзыв только после получения заказа', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Отправить отзыв';
                }
            } catch (err) {
                console.error('send_review error:', err);
                showToast('Ошибка сети. Попробуйте позже.', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Отправить отзыв';
            }
        });
    }
});

// =====================================================
//  ДИНАМИЧЕСКАЯ ЗАГРУЗКА ОТЗЫВОВ
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
    const PRODUCT_ID = getProductId();
    const PAGE_SIZE  = 10;

    const listEl   = document.getElementById('reviewsList');
    const emptyEl  = document.getElementById('reviewsEmpty');
    const loaderEl = document.getElementById('reviewsLoader');
    const moreBtn  = document.getElementById('loadMoreReviewsBtn');
    const summaryEl = document.getElementById('reviewsSummary');
    const avgEl    = document.getElementById('reviewsAvg');
    const avgStarsEl = document.getElementById('reviewsAvgStars');
    const countEl  = document.getElementById('reviewsCount');

    if (!listEl || !PRODUCT_ID) return;

    let offset = 0;
    let loading = false;
    let finished = false;

    // ---- Утилиты ----
    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const formatDate = (iso) => {
        if (!iso) return '';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}.${mm}.${yyyy}`;
    };

    const renderStars = (rating) => {
        const r = Math.max(0, Math.min(5, Number(rating) || 0));
        let html = '';
        for (let i = 1; i <= 5; i++) {
            html += `<span class="star ${i <= r ? 'active' : ''}">★</span>`;
        }
        return html;
    };

    const renderReviewCard = (review) => {
        const authorName = review.username || review.author || 'Аноним';
        const initial = authorName ? authorName[0].toUpperCase() : '?';
        const date = formatDate(review.create);
        const comment = review.comment || review.text || '';
        const rating = review.rating || 0;
        const id = review.id || '';

        const card = document.createElement('div');
        card.className = 'review-card';
        if (id) card.dataset.reviewId = id;

        card.innerHTML = `
            <div class="review-card-header">
                <div class="review-avatar">${escapeHtml(initial)}</div>
                <div class="review-meta">
                    <div class="review-author">${escapeHtml(authorName)}</div>
                    <div class="review-date">${escapeHtml(date)}</div>
                </div>
                <div class="review-stars">${renderStars(rating)}</div>
            </div>
            ${comment ? `<div class="review-comment">${escapeHtml(comment)}</div>` : ''}
        `;
        return card;
    };

    // ---- Сводка (средний рейтинг и количество) ----
    let sumRating = 0;
    let totalCount = 0;

    const updateSummary = () => {
        if (totalCount === 0) {
            summaryEl.style.display = 'none';
            return;
        }
        const avg = sumRating / totalCount;
        summaryEl.style.display = 'flex';
        avgEl.textContent = avg.toFixed(1);
        avgStarsEl.innerHTML = renderStars(Math.round(avg));

        let word = 'отзывов';
        const lastDigit = totalCount % 10;
        const lastTwo = totalCount % 100;
        if (lastDigit === 1 && lastTwo !== 11) word = 'отзыв';
        else if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwo)) word = 'отзыва';

        countEl.textContent = `${totalCount} ${word}`;
    };

    // ---- Загрузка ----
    const loadReviews = async () => {
        if (loading || finished) return;
        loading = true;

        loaderEl.classList.add('active');
        moreBtn.disabled = true;

        try {
            const res = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'reviews',
                    pid: PRODUCT_ID,
                    limit: PAGE_SIZE,
                    offset: offset
                })
            });

            const data = await res.json();

            if (!data || !data.ok) {
                finished = true;
                moreBtn.style.display = 'none';
                return;
            }

            const items = Array.isArray(data.reviews)
                ? data.reviews
                : (Array.isArray(data.products) ? data.products : []);

            if (items.length === 0) {
                finished = true;
                moreBtn.style.display = 'none';
                if (totalCount === 0) {
                    emptyEl.style.display = 'block';
                }
                return;
            }

            if (emptyEl.style.display !== 'none') {
                emptyEl.style.display = 'none';
            }

            const fragment = document.createDocumentFragment();
            items.forEach(r => {
                fragment.appendChild(renderReviewCard(r));
                sumRating += Number(r.rating) || 0;
                totalCount++;
            });
            listEl.appendChild(fragment);

            offset += items.length;
            updateSummary();

            if (items.length < PAGE_SIZE) {
                finished = true;
                moreBtn.style.display = 'none';
            } else {
                moreBtn.style.display = 'inline-block';
            }
        } catch (err) {
            console.error('loadReviews error:', err);
        } finally {
            loading = false;
            loaderEl.classList.remove('active');
            moreBtn.disabled = false;
        }
    };

    moreBtn.addEventListener('click', loadReviews);

    // Автоподгрузка при скролле до кнопки
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && !loading && !finished) {
                    loadReviews();
                }
            });
        }, { rootMargin: '200px' });
        io.observe(moreBtn);
    }

    // Первая загрузка
    loadReviews();
});

// =====================================================
//  ПОИСК В МЕНЮ (автокомплит)
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.querySelector('.menu-search-input');
    const suggestions = document.getElementById('searchSuggestions');
    const wrapper = document.querySelector('.menu-search-wrapper');

    if (!searchInput || !suggestions || !wrapper) return;

    let debounceTimer = null;
    let controller = null;
    let activeIndex = -1;

    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const highlight = (text, query) => {
        const safeText = escapeHtml(text);
        if (!query) return safeText;

        const safeQuery = escapeHtml(query)
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        try {
            return safeText.replace(new RegExp(`(${safeQuery})`, 'gi'), '<mark>$1</mark>');
        } catch {
            return safeText;
        }
    };

    const isValidImageUrl = (url) =>
        typeof url === 'string' && /^(https?:\/\/|\/)/.test(url);

    const hide = () => {
        suggestions.classList.remove('active');
        activeIndex = -1;
    };

    const show = () => suggestions.classList.add('active');

    const renderEmpty = () => {
        suggestions.innerHTML =
            '<div class="suggestion-empty">Ничего не найдено</div>';
        show();
    };

    const renderProducts = (products, query) => {
        activeIndex = -1;

        if (!products.length) {
            renderEmpty();
            return;
        }

        suggestions.innerHTML = products.map((p) => {
            const img = isValidImageUrl(p.image)
                ? p.image
                : '/static/images/placeholder.png';

            const href = `/product/${encodeURIComponent(p.id)}`;

            return `
                <a href="${href}" class="suggestion-item">
                    <img
                        src="${escapeHtml(img)}"
                        class="suggestion-img"
                        alt=""
                        onerror="this.onerror=null;this.src='/static/images/placeholder.png'"
                    >
                    <div class="suggestion-info">
                        <div class="suggestion-title">
                            ${highlight(p.title, query)}
                        </div>
                        <div class="suggestion-price">
                            ${Number(p.price || 0).toLocaleString('ru-RU')} ₽
                        </div>
                    </div>
                </a>
            `;
        }).join('');

        show();
    };

    const runSearch = async (query) => {
        if (controller) controller.abort();
        controller = new AbortController();

        try {
            const res = await fetch('/api', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    mode: 'products',
                    prompt: query,
                    limit: 6,
                    status: 'active'
                })
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const data = await res.json();

            if (!data || !data.ok) {
                hide();
                return;
            }

            const products = Array.isArray(data.products) ? data.products : [];
            renderProducts(products, query);
        } catch (err) {
            if (err.name === 'AbortError') return;
            console.error('Search autocomplete error:', err);
            hide();
        }
    };

    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const q = e.target.value.trim();

        if (q.length < 2) {
            if (controller) controller.abort();
            hide();
            suggestions.innerHTML = '';
            return;
        }

        debounceTimer = setTimeout(() => runSearch(q), 250);
    });

    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) hide();
    });

    searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim().length >= 2 && suggestions.children.length) {
            show();
        }
    });

    searchInput.addEventListener('keydown', (e) => {
        const items = suggestions.querySelectorAll('.suggestion-item');
        if (!items.length || !suggestions.classList.contains('active')) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeIndex = (activeIndex + 1) % items.length;
            items.forEach((el, i) =>
                el.classList.toggle('kb-active', i === activeIndex)
            );
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeIndex = (activeIndex - 1 + items.length) % items.length;
            items.forEach((el, i) =>
                el.classList.toggle('kb-active', i === activeIndex)
            );
        } else if (e.key === 'Enter' && activeIndex >= 0) {
            e.preventDefault();
            items[activeIndex].click();
        } else if (e.key === 'Escape') {
            hide();
        }
    });
});

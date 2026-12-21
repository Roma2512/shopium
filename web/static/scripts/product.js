// =====================================================
//  ТОВАР: ГАЛЕРЕЯ, КОРЗИНА, ЗАКАЗ, ОТЗЫВЫ, ПОИСК
// =====================================================
function getProductId() {
    const page = document.querySelector('.product-page[data-product-id]');
    const raw = page && page.dataset.productId;
    return raw ? Number(raw) : null;
}

// =====================================================
//  ГАЛЕРЕЯ (несколько изображений)
// =====================================================
Shopium.ready(() => {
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
//  КОЛИЧЕСТВО ТОВАРА
// =====================================================
let cartItem = null;

function getQtyInput() {
    return document.getElementById('productQtyInput');
}

function clampProductQuantity(value) {
    const input = getQtyInput();
    const max = input ? Math.max(1, parseInt(input.max, 10) || 1) : 1;
    let qty = parseInt(value, 10);
    if (!Number.isFinite(qty) || qty < 1) qty = 1;
    if (qty > max) qty = max;
    if (input) input.value = String(qty);
    return qty;
}

function getSelectedQuantity() {
    const input = getQtyInput();
    return clampProductQuantity(input ? input.value : 1);
}

function updateQtyButtons() {
    const input = getQtyInput();
    const minus = document.getElementById('productQtyMinus');
    const plus = document.getElementById('productQtyPlus');
    if (!input) return;

    const max = Math.max(1, parseInt(input.max, 10) || 1);
    const value = parseInt(input.value, 10) || 1;
    if (minus) minus.disabled = value <= 1;
    if (plus) plus.disabled = value >= max;
}

function setInCartState(cid, quantity) {
    cartItem = {
        cid: cid != null ? Number(cid) : null,
        quantity: Number(quantity) || 1
    };

    const input = getQtyInput();
    if (input) input.value = String(cartItem.quantity);
    updateQtyButtons();

    const qtyBlock = document.getElementById('productQtyBlock');
    if (qtyBlock) qtyBlock.classList.remove('hidden');

    const addBtn = document.getElementById('addToCartBtn');
    if (addBtn) {
        addBtn.disabled = true;
        addBtn.classList.add('hidden');
    }
}

function clearInCartState() {
    cartItem = null;

    const qtyBlock = document.getElementById('productQtyBlock');
    if (qtyBlock) qtyBlock.classList.add('hidden');

    const input = getQtyInput();
    if (input) input.value = '1';
    updateQtyButtons();

    const addBtn = document.getElementById('addToCartBtn');
    if (addBtn && input && parseInt(input.max, 10) > 0) {
        addBtn.classList.remove('hidden');
        addBtn.disabled = false;
        addBtn.textContent = 'Добавить в корзину';
    }
}

async function loadProductCartState(pid) {
    const token = Shopium.getToken();
    if (!token) return;

    try {
        const data = await Shopium.api({ mode: 'cart', token: token });
        if (!data || !data.ok || !Array.isArray(data.cart)) return;

        const found = data.cart.find((entry) => (
            entry && entry.product && Number(entry.product.id) === pid
        ));

        if (found) {
            const cid = found.cid != null ? Number(found.cid) : null;
            setInCartState(cid, Number(found.quantity) || 1);
        } else {
            clearInCartState();
        }
    } catch (err) {
        console.error('cart load error:', err);
    }
}

async function updateCartQuantity(quantity) {
    if (!cartItem) return;

    const token = Shopium.getToken();
    if (!token) {
        window.location.href = '/auth/login';
        return;
    }

    const stepper = document.getElementById('productQtyStepper');
    const previous = cartItem.quantity;

    if (cartItem.cid == null) {
        clampProductQuantity(previous);
        updateQtyButtons();
        Shopium.showToast('Не удалось определить товар в корзине', 'error');
        return;
    }

    if (stepper) stepper.classList.add('loading');

    try {
        const data = await Shopium.api({
            mode: 'set_quantity',
            token: token,
            cid: cartItem.cid,
            quantity: quantity
        });

        if (!data || !data.ok) {
            setInCartState(cartItem.cid, previous);
            Shopium.showToast('Не удалось обновить количество', 'error');
            return;
        }

        cartItem.quantity = quantity;
    } catch (err) {
        console.error('set_quantity error:', err);
        setInCartState(cartItem.cid, previous);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
    } finally {
        if (stepper) stepper.classList.remove('loading');
    }
}

function applyQuantity(value) {
    const qty = clampProductQuantity(value);
    updateQtyButtons();

    if (cartItem && qty !== cartItem.quantity) {
        return updateCartQuantity(qty);
    }
    return Promise.resolve();
}

// =====================================================
//  ДОБАВЛЕНИЕ В КОРЗИНУ
// =====================================================
async function addToCart(pid, successMsg) {
    const token = Shopium.getToken();
    if (!token) {
        window.location.href = '/auth/login';
        return;
    }

    const quantity = getSelectedQuantity();
    const addBtn = document.getElementById('addToCartBtn');
    const originalText = addBtn ? addBtn.textContent : '';

    if (addBtn) {
        addBtn.disabled = true;
        addBtn.textContent = 'Добавление…';
    }

    try {
        const data = await Shopium.api({
            mode: 'add_cart',
            token: token,
            pid: pid,
            quantity: quantity
        });

        if (data && data.ok) {
            Shopium.showToast(successMsg || 'Товар добавлен в корзину', 'success');
            const cid = data.cid != null ? Number(data.cid) : null;
            const totalQty = cartItem ? cartItem.quantity + quantity : quantity;
            if (cid != null) {
                setInCartState(cid, totalQty);
            } else {
                await loadProductCartState(pid);
                if (!cartItem && addBtn) {
                    addBtn.disabled = false;
                    addBtn.textContent = originalText;
                }
            }
        } else {
            Shopium.showToast('Не удалось добавить товар в корзину', 'error');
            if (addBtn) {
                addBtn.disabled = false;
                addBtn.textContent = originalText;
            }
        }
    } catch (err) {
        console.error('add_cart error:', err);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        if (addBtn) {
            addBtn.disabled = false;
            addBtn.textContent = originalText;
        }
    }
}

// =====================================================
//  ОФОРМЛЕНИЕ ЗАКАЗА (кнопка «Заказать»)
// =====================================================
async function orderProduct(pid, quantity) {
    const token = Shopium.getToken();
    if (!token) {
        window.location.href = '/auth/login';
        return;
    }

    const btn = document.getElementById('orderBtn');
    const checkout = await ShopiumCheckout.open({
        title: 'Оформление заказа',
        summary: 'Оплата и оформление товара'
    });
    if (!checkout) return;

    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Оформляем…';
    }

    try {
        const data = await Shopium.api({
            mode: 'order',
            token: token,
            pid: pid,
            quantity: quantity,
            address: checkout.address
        });

        if (data && data.ok) {
            Shopium.showToast('Заказ оформлен!', 'success');
            if (btn) btn.innerHTML = 'Заказано ' + Shopium.iconHtml('check');
        } else {
            Shopium.showToast('Не удалось оформить заказ', 'error');
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Заказать';
            }
        }
    } catch (err) {
        console.error('order error:', err);
        Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Заказать';
        }
    }
}

// =====================================================
//  КНОПКИ ТОВАРА
// =====================================================
Shopium.ready(() => {
    const pid = getProductId();
    if (!pid) return;

    const qtyInput = getQtyInput();
    const qtyMinus = document.getElementById('productQtyMinus');
    const qtyPlus = document.getElementById('productQtyPlus');

    if (qtyMinus) {
        qtyMinus.addEventListener('click', () => {
            applyQuantity(getSelectedQuantity() - 1);
        });
    }
    if (qtyPlus) {
        qtyPlus.addEventListener('click', () => {
            applyQuantity(getSelectedQuantity() + 1);
        });
    }
    if (qtyInput) {
        qtyInput.addEventListener('input', updateQtyButtons);
        qtyInput.addEventListener('change', () => {
            applyQuantity(qtyInput.value);
        });
        qtyInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                qtyInput.blur();
            }
        });
    }

    updateQtyButtons();

    const addBtn = document.getElementById('addToCartBtn');
    if (addBtn) {
        addBtn.addEventListener('click', () => addToCart(pid, 'Товар добавлен в корзину'));
    }

    const orderBtn = document.getElementById('orderBtn');
    if (orderBtn) {
        orderBtn.addEventListener('click', () => orderProduct(pid, getSelectedQuantity()));
    }

    loadProductCartState(pid);
});

// =====================================================
//  АВТОРИЗАЦИЯ + ФОРМА ОТЗЫВА
// =====================================================
let selectedRating = 0;

Shopium.ready(async () => {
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

    const token = Shopium.getToken();
    const formCard = document.getElementById('reviewFormCard');

    if (token && formCard) {
        try {
            const data = await Shopium.api({ mode: 'auth', token: token });
            if (data && data.ok) {
                formCard.classList.remove('hidden');
            }
        } catch (err) {
            console.error('auth check error:', err);
        }
    }

    const submitBtn = document.getElementById('reviewSubmitBtn');
    if (submitBtn) {
        submitBtn.addEventListener('click', async () => {
            if (selectedRating === 0) {
                Shopium.showToast('Поставьте оценку', 'error');
                return;
            }

            const currentToken = Shopium.getToken();
            if (!currentToken) {
                Shopium.showToast('Войдите в аккаунт', 'error');
                return;
            }

            const textEl = document.getElementById('reviewText');
            const text = textEl ? textEl.value.trim() : '';

            submitBtn.disabled = true;
            submitBtn.textContent = 'Отправка…';

            try {
                const data = await Shopium.api({
                    mode: 'send_review',
                    token: currentToken,
                    pid: getProductId(),
                    rating: selectedRating,
                    text: text
                });

                if (data && data.ok) {
                    Shopium.showToast('Отзыв отправлен', 'success');
                    setTimeout(() => location.reload(), 800);
                } else {
                    Shopium.showToast('Вы можете оставить отзыв только один раз и после получения заказа', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Отправить отзыв';
                }
            } catch (err) {
                console.error('send_review error:', err);
                Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Отправить отзыв';
            }
        });
    }
});

// =====================================================
//  ДИНАМИЧЕСКАЯ ЗАГРУЗКА ОТЗЫВОВ
// =====================================================
Shopium.ready(() => {
    const PRODUCT_ID = getProductId();
    const PAGE_SIZE = 10;

    const listEl = document.getElementById('reviewsList');
    const emptyEl = document.getElementById('reviewsEmpty');
    const loaderEl = document.getElementById('reviewsLoader');
    const moreBtn = document.getElementById('loadMoreReviewsBtn');
    const summaryEl = document.getElementById('reviewsSummary');
    const avgEl = document.getElementById('reviewsAvg');
    const avgStarsEl = document.getElementById('reviewsAvgStars');
    const countEl = document.getElementById('reviewsCount');

    if (!listEl || !PRODUCT_ID) return;

    let sumRating = 0;
    let totalCount = 0;

    // Бэкенд отдаёт ISO-строку в поле create; formatDate может ждать timestamp
    const parseReviewDate = (value) => {
        if (!value) return '';
        if (typeof value === 'number') return Shopium.formatDate(value);
        const ts = Date.parse(value);
        return Number.isFinite(ts) ? Shopium.formatDate(ts) : String(value);
    };

    const renderReviewCard = (review) => {
        // Бэкенд возвращает вложенный user: { username, avatar } | false
        const user = review.user || null;
        const authorName = (user && user.username) || 'Аноним';
        const initial = authorName ? authorName[0].toUpperCase() : '?';
        const date = parseReviewDate(review.create);
        const comment = review.comment || review.text || '';
        const rating = Number(review.rating) || 0;
        const id = review.id || '';

        const avatarUrl = (user && user.avatar)
            ? Shopium.avatarUrl(user.avatar)
            : '';

        const card = document.createElement('div');
        card.className = 'review-card';
        if (id) card.dataset.reviewId = id;

        card.innerHTML = `
            <div class="review-card-header">
                <div class="review-avatar">
                    ${avatarUrl
                        ? `<img src="${Shopium.escapeHtml(avatarUrl)}"
                                alt=""
                                loading="lazy"
                                data-fallback-text="${Shopium.escapeHtml(initial)}">`
                        : `<span class="review-avatar-fallback">${Shopium.escapeHtml(initial)}</span>`}
                </div>
                <div class="review-meta">
                    <div class="review-author">${Shopium.escapeHtml(authorName)}</div>
                    <div class="review-date">${Shopium.escapeHtml(date)}</div>
                </div>
                <div class="review-stars">${Shopium.renderStarSpans(rating)}</div>
            </div>
            ${comment ? `<div class="review-comment">${Shopium.escapeHtml(comment)}</div>` : ''}
        `;

        // Fallback при битой картинке
        const img = card.querySelector('.review-avatar img');
        if (img) {
            img.addEventListener('error', () => {
                const span = document.createElement('span');
                span.className = 'review-avatar-fallback';
                span.textContent = img.dataset.fallbackText || '?';
                img.replaceWith(span);
            });
        }

        return card;
    };

    const updateSummary = () => {
        if (!summaryEl) return;
        if (totalCount === 0) {
            summaryEl.classList.add('hidden');
            return;
        }
        const avg = sumRating / totalCount;
        summaryEl.classList.remove('hidden');
        if (avgEl) avgEl.textContent = Number.isFinite(avg) ? avg.toFixed(1) : '0.0';
        if (avgStarsEl) avgStarsEl.innerHTML = Shopium.renderStarSpans(Math.round(avg || 0));
        if (countEl) countEl.textContent = totalCount + ' ' + Shopium.reviewsWord(totalCount);
    };

    const reviews = Shopium.createPagedList({
        container: listEl,
        emptyEl: emptyEl,
        loaderEl: loaderEl,
        moreBtn: moreBtn,
        pageSize: PAGE_SIZE,
        itemsKey: 'reviews',
        buildPayload: ({ offset, limit }) => ({
            mode: 'reviews',
            pid: PRODUCT_ID,
            limit: limit,
            offset: offset
        }),
        extractItems: (data) => Array.isArray(data.reviews) ? data.reviews : [],
        renderRow: renderReviewCard,
        onPage: (items) => {
            items.forEach((r) => {
                sumRating += Number(r.rating) || 0;
                totalCount++;
            });
            updateSummary();
        },
        errorLog: 'loadReviews error'
    });

    if (reviews) reviews.load();
});

// =====================================================
//  ПОИСК В МЕНЮ (автокомплит)
// =====================================================
Shopium.ready(() => {
    const searchInput = document.querySelector('.menu-search-input');
    const suggestions = document.getElementById('searchSuggestions');
    const wrapper = document.querySelector('.menu-search-wrapper');

    if (!searchInput || !suggestions || !wrapper) return;

    let debounceTimer = null;
    let controller = null;
    let activeIndex = -1;

    const hide = () => {
        suggestions.classList.remove('active');
        activeIndex = -1;
    };

    const show = () => suggestions.classList.add('active');

    const renderEmpty = () => {
        suggestions.innerHTML = '<div class="suggestion-empty">Ничего не найдено</div>';
        show();
    };

    const renderProducts = (products, query) => {
        activeIndex = -1;

        if (!products.length) {
            renderEmpty();
            return;
        }

        suggestions.innerHTML = products.map((p) => {
            const images = Shopium.normalizeImages(p.images);
            const img = images.length && images[0]
                ? Shopium.productImageUrl(images[0])
                : (p.image ? Shopium.productImageUrl(p.image) : '/static/images/product.webp');
            const href = '/product/' + encodeURIComponent(p.id);

            return `
                <a href="${href}" class="suggestion-item">
                    <img src="${Shopium.escapeHtml(img)}" class="suggestion-img" alt="">
                    <div class="suggestion-info">
                        <div class="suggestion-title">${Shopium.highlightText(p.title, query)}</div>
                        <div class="suggestion-price">${Shopium.formatPrice(p.price)}</div>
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
            const data = await Shopium.api({
                mode: 'products',
                prompt: query,
                limit: 6,
                status: 'active'
            }, { signal: controller.signal });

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
            items.forEach((el, i) => el.classList.toggle('kb-active', i === activeIndex));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeIndex = (activeIndex - 1 + items.length) % items.length;
            items.forEach((el, i) => el.classList.toggle('kb-active', i === activeIndex));
        } else if (e.key === 'Enter' && activeIndex >= 0) {
            e.preventDefault();
            items[activeIndex].click();
        } else if (e.key === 'Escape') {
            hide();
        }
    });
});
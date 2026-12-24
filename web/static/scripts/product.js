//  ТОВАР: ГАЛЕРЕЯ, КОРЗИНА, ЗАКАЗ, ОТЗЫВЫ, ПОИСК
function getProductId() {
    const page = document.querySelector('.product-page[data-product-id]');
    const raw = page && page.dataset.productId;
    return raw ? Number(raw) : null;
}
function goToRegister() {
    document.cookie = 'token=; path=/; max-age=0; samesite=Lax';
    window.location.href = '/auth/reg?next=' + encodeURIComponent(location.pathname + location.search);
}

//  ГАЛЕРЕЯ (несколько изображений)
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

//  КОЛИЧЕСТВО ТОВАРА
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
        if (data && data.msg === 'no_auth') {
            document.cookie = 'token=; path=/; max-age=0; samesite=Lax';
            return;
        }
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
        goToRegister();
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

        if (data && data.msg === 'no_auth') {
            goToRegister();
            return;
        }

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

//  ДОБАВЛЕНИЕ В КОРЗИНУ
async function addToCart(pid, successMsg) {
    const token = Shopium.getToken();
     if (!token) {
        goToRegister();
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
            } else if (data && data.msg === 'no_auth') {
                goToRegister();
                return;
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

//  ОФОРМЛЕНИЕ ЗАКАЗА (кнопка «Заказать»)
async function orderProduct(pid, quantity) {
    const token = Shopium.getToken();
    if (!token) {
        goToRegister();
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
        } else if (data && data.msg === 'no_auth') {
            goToRegister();
            return;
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

//  КНОПКИ ТОВАРА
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

//  АВТОРИЗАЦИЯ + ФОРМА ОТЗЫВА
let selectedRating = 0;
let currentUser = null;
let currentUserPromise = null;

function fetchCurrentUser() {
    if (!currentUserPromise) {
        const token = Shopium.getToken();
        currentUserPromise = token
            ? Shopium.api({ mode: 'auth', token })
                .then((d) => (currentUser = (d && d.ok && d.user) ? d.user : null))
                .catch(() => (currentUser = null))
            : Promise.resolve(null);
    }
    return currentUserPromise;
}

let myReview = null;
let myReviewPromise = null;

function fetchMyReview() {
    if (!myReviewPromise) {
        myReviewPromise = fetchCurrentUser().then(async (me) => {
            const pid = getProductId();
            if (!me || !pid) return null;
            try {
                const data = await Shopium.api({ mode: 'reviews', pid: pid, uid: me.id, limit: 1 });
                myReview = (data && data.ok && Array.isArray(data.reviews) && data.reviews.length) ? data.reviews[0] : null;
            } catch (err) {
                console.error('my review load error:', err);
                myReview = null;
            }
            return myReview;
        });
    }
    return myReviewPromise;
}

function goAuth() {
    document.cookie = 'token=; path=/; max-age=0; samesite=Lax';
    window.location.href = '/auth/reg?next=' + encodeURIComponent(location.pathname + location.search);
}

Shopium.ready(async () => {
    const ratingInput = document.getElementById('ratingInput');
    const stars = ratingInput ? ratingInput.querySelectorAll('.star') : [];

    if (stars.length) {
        stars.forEach((star) => {
            star.addEventListener('mouseenter', () => {
                const val = Number(star.dataset.value);
                stars.forEach((s) => s.classList.toggle('hover', Number(s.dataset.value) <= val));
            });
            star.addEventListener('click', () => {
                selectedRating = Number(star.dataset.value);
                stars.forEach((s) => s.classList.toggle('active', Number(s.dataset.value) <= selectedRating));
            });
        });
        ratingInput.addEventListener('mouseleave', () => {
            stars.forEach((s) => s.classList.remove('hover'));
        });
    }

    const formCard = document.getElementById('reviewFormCard');
    const me = await fetchCurrentUser();
    await fetchMyReview();
    if (me && !myReview && formCard) formCard.classList.remove('hidden');

    const submitBtn = document.getElementById('reviewSubmitBtn');
    if (submitBtn) {
        submitBtn.addEventListener('click', async () => {
            if (selectedRating === 0) {
                Shopium.showToast('Поставьте оценку', 'error');
                return;
            }
            const currentToken = Shopium.getToken();
            if (!currentToken) { goAuth(); return; }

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
                } else if (data && data.msg === 'no_auth') {
                    goAuth();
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

//  ДИНАМИЧЕСКАЯ ЗАГРУЗКА ОТЗЫВОВ
Shopium.ready(async() => {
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

    const me = await fetchCurrentUser();
    const MY_UID = me ? Number(me.id) : null;

    await fetchMyReview();

    let sumRating = 0;
    let totalCount = 0;
    let activeRating = 0;

    const ICON_DOTS = '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>';
    const ICON_EDIT = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
    const ICON_TRASH = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>';

    const parseReviewDate = (value) => {
        if (!value) return '';
        if (typeof value === 'number') return Shopium.formatDate(value);
        const ts = Date.parse(value);
        return Number.isFinite(ts) ? Shopium.formatDate(ts) : String(value);
    };

    function updateSummary() {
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
    }

    function enterEditMode(card, review) {
        if (card.dataset.editing) return;
        card.dataset.editing = '1';
        Array.from(card.children).forEach((ch) => ch.classList.add('review-hidden'));

        const box = document.createElement('div');
        box.className = 'review-edit';
        box.innerHTML = `
            <div class="review-edit-title">Редактирование отзыва</div>
            <div class="rating-input review-edit-stars" aria-label="Оценка">
                ${[1, 2, 3, 4, 5].map((i) => `<span class="star${i <= (Number(review.rating) || 0) ? ' active' : ''}" data-value="${i}"><img src="/static/images/star.webp" alt="" class="icon"></span>`).join('')}
            </div>
            <textarea class="form-textarea review-textarea" rows="3" placeholder="Расскажите о товаре…">${Shopium.escapeHtml(review.comment || '')}</textarea>
            <div class="review-edit-actions">
                <button class="btn btn-outline btn-sm" type="button" data-edit="cancel">Отмена</button>
                <button class="btn btn-primary btn-sm" type="button" data-edit="save">Сохранить</button>
            </div>`;
        card.appendChild(box);

        let pending = Number(review.rating) || 0;
        const stars = box.querySelectorAll('.star');
        const paint = (val, cls) => stars.forEach((s) => s.classList.toggle(cls, Number(s.dataset.value) <= val));
        stars.forEach((s) => {
            s.addEventListener('mouseenter', () => paint(Number(s.dataset.value), 'hover'));
            s.addEventListener('click', () => { pending = Number(s.dataset.value); paint(pending, 'active'); });
        });
        box.querySelector('.review-edit-stars').addEventListener('mouseleave', () => {
            stars.forEach((s) => s.classList.remove('hover'));
        });

        const textarea = box.querySelector('textarea');
        const saveBtn = box.querySelector('[data-edit="save"]');
        const cancelBtn = box.querySelector('[data-edit="cancel"]');

        const exit = () => {
            box.remove();
            delete card.dataset.editing;
            Array.from(card.children).forEach((ch) => ch.classList.remove('review-hidden'));
        };
        cancelBtn.addEventListener('click', exit);

        saveBtn.addEventListener('click', async () => {
            if (pending < 1) { Shopium.showToast('Поставьте оценку', 'error'); return; }
            saveBtn.disabled = true;
            cancelBtn.disabled = true;
            saveBtn.textContent = 'Сохраняем…';
            const comment = textarea.value.trim();
            try {
                const data = await Shopium.api({
                    mode: 'update_my_review',
                    token: Shopium.getToken(),
                    rid: review.id,
                    rating: pending,
                    comment: comment
                });
                if (data && data.ok) {
                    sumRating += pending - (Number(review.rating) || 0);
                    review.rating = pending;
                    review.comment = comment;
                    card.replaceWith(renderReviewCard(review));
                    updateSummary();
                    Shopium.showToast('Отзыв обновлён', 'success');
                } else if (data && data.msg === 'no_auth') {
                    goAuth();
                } else {
                    Shopium.showToast('Не удалось сохранить отзыв', 'error');
                    saveBtn.disabled = false;
                    cancelBtn.disabled = false;
                    saveBtn.textContent = 'Сохранить';
                }
            } catch (err) {
                console.error('update_my_review error:', err);
                Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
                saveBtn.disabled = false;
                cancelBtn.disabled = false;
                saveBtn.textContent = 'Сохранить';
            }
        });

        textarea.focus();
    }

    async function deleteReview(card, review) {
        const confirmed = await Shopium.confirm('Отзыв будет удалён без возможности восстановления.', {
            title: 'Удалить отзыв?',
            okText: 'Удалить',
            cancelText: 'Отмена',
            danger: true
        });
        if (!confirmed) return;

        card.classList.add('review-card--busy');
        try {
            const data = await Shopium.api({
                mode: 'delete_my_review',
                token: Shopium.getToken(),
                rid: review.id
            });
            if (data && data.ok) {
                sumRating -= Number(review.rating) || 0;
                totalCount = Math.max(0, totalCount - 1);
                card.remove();
                updateSummary();
                if (totalCount === 0 && emptyEl) emptyEl.classList.remove('hidden');
                if (myReview && Number(review.id) === Number(myReview.id)) {
                    myReview = null;
                    myReviewPromise = Promise.resolve(null);
                    const formCard = document.getElementById('reviewFormCard');
                    if (formCard) formCard.classList.remove('hidden');
                }
                Shopium.showToast('Отзыв удалён', 'success');
            } else if (data && data.msg === 'no_auth') {
                goAuth();
            } else {
                card.classList.remove('review-card--busy');
                Shopium.showToast('Не удалось удалить отзыв', 'error');
            }
        } catch (err) {
            console.error('delete_my_review error:', err);
            card.classList.remove('review-card--busy');
            Shopium.showToast('Ошибка сети. Попробуйте позже.', 'error');
        }
    }

    const renderReviewCard = (review) => {
        const user = review.user || null;
        const authorName = (user && user.username) || 'Аноним';
        const initial = authorName ? authorName[0].toUpperCase() : '?';
        const date = parseReviewDate(review.create);
        const comment = review.comment || review.text || '';
        const rating = Number(review.rating) || 0;
        const id = review.id || '';
        const isMine = MY_UID != null && Number(review.uid) === MY_UID;

        const avatarUrl = (user && user.avatar) ? Shopium.avatarUrl(user.avatar) : '';

        const card = document.createElement('div');
        card.className = 'review-card';
        if (id) card.dataset.reviewId = id;

        card.innerHTML = `
             <div class="review-card-header">
                <div class="review-avatar">
                    ${avatarUrl
                        ? `<img src="${Shopium.escapeHtml(avatarUrl)}" alt="" loading="lazy" data-fallback-text="${Shopium.escapeHtml(initial)}">`
                        : `<span class="review-avatar-fallback">${Shopium.escapeHtml(initial)}</span>`}
                </div>
                <div class="review-meta">
                    <div class="review-author">${Shopium.escapeHtml(authorName)}</div>
                    <div class="review-date">${Shopium.escapeHtml(date)}</div>
                </div>
                <div class="review-header-side">
                    <div class="review-stars">${Shopium.renderStarSpans(rating)}</div>
                    ${isMine ? `
                   <div class="review-menu">
                        <button class="review-icon-btn" type="button" data-action="menu"
                                title="Действия с отзывом" aria-label="Действия с отзывом" aria-haspopup="true">${ICON_DOTS}</button>
                        <div class="review-menu-popup hidden">
                            <button class="review-menu-item" type="button" data-action="edit">${ICON_EDIT}<span>Изменить</span></button>
                            <button class="review-menu-item review-menu-item--danger" type="button" data-action="delete">${ICON_TRASH}<span>Удалить</span></button>
                        </div>
                    </div>` : ''}
                </div>
            </div>
            ${comment ? `<div class="review-comment">${Shopium.escapeHtml(comment)}</div>` : ''}
        `;

        const img = card.querySelector('.review-avatar img');
        if (img) {
            img.addEventListener('error', () => {
                const span = document.createElement('span');
                span.className = 'review-avatar-fallback';
                span.textContent = img.dataset.fallbackText || '?';
                img.replaceWith(span);
            });
        }

        if (isMine) {
            const menuBtn = card.querySelector('[data-action="menu"]');
            const menu = card.querySelector('.review-menu-popup');
            menuBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                const wasHidden = menu.classList.contains('hidden');
                document.querySelectorAll('.review-menu-popup').forEach((m) => m.classList.add('hidden'));
                menu.classList.toggle('hidden', !wasHidden);
            });
            card.querySelector('[data-action="edit"]').addEventListener('click', () => {
                menu.classList.add('hidden');
                enterEditMode(card, review);
            });
            card.querySelector('[data-action="delete"]').addEventListener('click', () => {
                menu.classList.add('hidden');
                deleteReview(card, review);
            });
        }

        return card;
    };

    function pinMyReview() {
        if (!myReview) return;
        if (activeRating && Number(myReview.rating) !== activeRating) return;
        sumRating += Number(myReview.rating) || 0;
        totalCount++;
        listEl.appendChild(renderReviewCard(myReview));
        updateSummary();
    }
    pinMyReview();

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
            rating: activeRating || null,
            limit: limit,
            offset: offset
        }),
        onEmpty: () => {
            if (emptyEl) emptyEl.textContent = activeRating
                ? 'Нет отзывов с такой оценкой.'
                : 'Отзывов пока нет. Будьте первым, кто оставит отзыв!';
        },
        extractItems: (data) => Array.isArray(data.reviews) ? data.reviews : [],
        renderRow: (review) => (myReview && Number(review.id) === Number(myReview.id)) ? null : renderReviewCard(review),
        onPage: (items) => {
            items.forEach((r) => {
                if (myReview && Number(r.id) === Number(myReview.id)) return;
                sumRating += Number(r.rating) || 0;
                totalCount++;
            });
            updateSummary();
        },
        errorLog: 'loadReviews error'
    });

    if (reviews) reviews.load();

    const filterEl = document.getElementById('reviewsFilter');
    if (filterEl) {
        filterEl.addEventListener('click', (event) => {
            const chip = event.target.closest('.chip');
            if (!chip || !reviews) return;
            const rating = Number(chip.dataset.rating) || 0;
            if (rating === activeRating) return;
            activeRating = rating;
            filterEl.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
            sumRating = 0;
            totalCount = 0;
            reviews.reload();
            pinMyReview();
        });
    }

    document.addEventListener('click', (event) => {
        if (event.target.closest('.review-menu')) return;
        document.querySelectorAll('.review-menu-popup:not(.hidden)').forEach((m) => m.classList.add('hidden'));
    });
});

//  ПОИСК В МЕНЮ (автокомплит)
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
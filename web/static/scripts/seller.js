// Хэлпер
function getSellerId() {
    const el = document.querySelector('[data-seller-id]');
    if (!el) return null;
    const id = el.dataset.sellerId;
    return /^\d+$/.test(id) ? Number(id) : id;
}

// =====================================================
//  ВКЛАДКИ
// =====================================================
document.querySelectorAll('.seller-tab[data-tab]').forEach(function (tab) {
    tab.addEventListener('click', function () {
        document.querySelectorAll('.seller-tab[data-tab]').forEach(function (t) {
            t.classList.remove('active');
        });
        document.querySelectorAll('.seller-panel').forEach(function (p) {
            p.classList.remove('active');
        });
        tab.classList.add('active');
        document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
    });
});

// =====================================================
//  ДИНАМИЧЕСКАЯ ЗАГРУЗКА ОТЗЫВОВ
// =====================================================
(function () {
    const SELLER_ID = getSellerId();
    const PAGE_SIZE = 10;

    const listEl    = document.getElementById('reviewsList');
    const emptyEl   = document.getElementById('reviewsEmpty');
    const loaderEl  = document.getElementById('reviewsLoader');
    const moreBtn   = document.getElementById('loadMoreReviewsBtn');

    const starsEl   = document.getElementById('sellerRatingStars');
    const valueEl   = document.getElementById('sellerRatingValue');
    const countEl   = document.getElementById('sellerRatingCount');

    if (!listEl || !SELLER_ID) return;

    let offset = 0;
    let loading = false;
    let finished = false;
    let sumRating = 0;
    let totalCount = 0;

    // ---- Утилиты ----
    const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const renderStars = (rating) => {
        const r = Math.max(0, Math.min(5, Number(rating) || 0));
        let html = '';
        for (let i = 1; i <= 5; i++) {
            html += i <= r ? '★' : '☆';
        }
        return html;
    };

    const updateRatingHeader = () => {
        if (totalCount === 0) {
            starsEl.textContent = '☆☆☆☆☆';
            valueEl.textContent = '0.0';
            countEl.textContent = '(0 отзывов)';
            return;
        }
        const avg = sumRating / totalCount;
        starsEl.textContent = renderStars(Math.round(avg));
        valueEl.textContent = avg.toFixed(1);

        let word = 'отзывов';
        const lastDigit = totalCount % 10;
        const lastTwo = totalCount % 100;
        if (lastDigit === 1 && lastTwo !== 11) word = 'отзыв';
        else if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwo)) word = 'отзыва';

        countEl.textContent = `(${totalCount} ${word})`;
    };

    const renderReviewCard = (review) => {
        const authorName = review.username || review.author || 'Пользователь';
        const comment = review.comment || review.text || '';
        const rating = review.rating || 0;
        const productTitle = review.product_title || (review.product && review.product.title) || '';

        const card = document.createElement('div');
        card.className = 'review-card';
        if (review.id) card.dataset.reviewId = review.id;

        card.innerHTML = `
            <div class="review-head">
                <span class="review-user">${escapeHtml(authorName)}</span>
                <span class="review-stars">${renderStars(rating)}</span>
            </div>
            <div class="review-text">${escapeHtml(comment)}</div>
            ${productTitle ? `<div class="review-product">Товар: ${escapeHtml(productTitle)}</div>` : ''}
        `;
        return card;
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
                    sid: SELLER_ID,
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
            updateRatingHeader();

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
})();

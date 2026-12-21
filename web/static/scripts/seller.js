// =====================================================
//  ПРОФИЛЬ МАГАЗИНА: ВКЛАДКИ + ОТЗЫВЫ
// =====================================================
function getSellerId() {
    const el = document.querySelector('[data-seller-id]');
    if (!el) return null;
    const id = el.dataset.sellerId;
    return /^\d+$/.test(id) ? Number(id) : id;
}

function initSellerTabs() {
    const tabs = document.querySelectorAll('.seller-tab[data-tab]');
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach((t) => t.classList.remove('active'));
            document.querySelectorAll('.seller-panel').forEach((p) => p.classList.remove('active'));
            tab.classList.add('active');
            const panel = document.getElementById('panel-' + tab.dataset.tab);
            if (panel) panel.classList.add('active');
        });
    });
}

function initSellerReviews() {
    const SELLER_ID = getSellerId();
    const PAGE_SIZE = 10;

    const listEl = document.getElementById('reviewsList');
    const emptyEl = document.getElementById('reviewsEmpty');
    const loaderEl = document.getElementById('reviewsLoader');
    const moreBtn = document.getElementById('loadMoreReviewsBtn');

    const starsEl = document.getElementById('sellerRatingStars');
    const valueEl = document.getElementById('sellerRatingValue');
    const countEl = document.getElementById('sellerRatingCount');

    if (!listEl || !SELLER_ID) return;

    let sumRating = 0;
    let totalCount = 0;

    const updateRatingHeader = () => {
        if (!starsEl || !valueEl || !countEl) return;
        if (totalCount === 0) {
            starsEl.innerHTML = Shopium.renderStarString(0);
            valueEl.textContent = '0.0';
            countEl.textContent = '(0 отзывов)';
            return;
        }
        const avg = sumRating / totalCount;
        starsEl.innerHTML = Shopium.renderStarString(Math.round(avg));
        valueEl.textContent = avg.toFixed(1);
        countEl.textContent = `(${totalCount} ${Shopium.reviewsWord(totalCount)})`;
    };

    const renderReviewCard = (review) => {
        const authorName = review.username || review.author || 'Пользователь';
        const comment = review.comment || review.text || '';
        const rating = review.rating || 0;
        const productTitle = review.product_title || (review.product && review.product.title) || '';

        const initial = authorName ? authorName[0].toUpperCase() : '?';
        const avatar = Shopium.avatarUrl(review.avatar);

        const card = document.createElement('div');
        card.className = 'review-card';
        if (review.id) card.dataset.reviewId = review.id;

        card.innerHTML = `
            <div class="review-head">
                <div class="review-author-row">
                    <span class="review-user-avatar">
                        <img src="${Shopium.escapeHtml(avatar)}"
                             alt=""
                             loading="lazy"
                             data-fallback-text="${Shopium.escapeHtml(initial)}">
                    </span>
                    <span class="review-user">${Shopium.escapeHtml(authorName)}</span>
                </div>
                <span class="review-stars">${Shopium.renderStarString(rating)}</span>
            </div>
            <div class="review-text">${Shopium.escapeHtml(comment)}</div>
            ${productTitle ? `<div class="review-product">Товар: ${Shopium.escapeHtml(productTitle)}</div>` : ''}
        `;
        return card;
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
            sid: SELLER_ID,
            limit: limit,
            offset: offset
        }),
        extractItems: (data) => Array.isArray(data.reviews)
            ? data.reviews
            : (Array.isArray(data.products) ? data.products : []),
        renderRow: renderReviewCard,
        onPage: (items) => {
            items.forEach((r) => {
                sumRating += Number(r.rating) || 0;
                totalCount++;
            });
            updateRatingHeader();
        },
        errorLog: 'loadReviews error'
    });

    if (reviews) reviews.load();
}

Shopium.ready(() => {
    initSellerTabs();
    initSellerReviews();
});

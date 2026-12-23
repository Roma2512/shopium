const LIMIT = 24;
const PRELOAD = 500;
const DEBOUNCE_MS = 400;

const grid = document.getElementById('productsGrid');
const loader = document.getElementById('loader');
const endBlock = document.getElementById('end');
const sentinel = document.getElementById('sentinel');
const searchEl = document.getElementById('search');
const searchForm = document.getElementById('searchForm');
const categoryFilters = document.getElementById('categoryFilters');

let offset = 0;
let loading = false;
let finished = false;
let query = '';
let currentCategory = '';
let requestSeq = 0;

const urlParams = new URLSearchParams(window.location.search);
const urlCategory = urlParams.get('category');
if (urlCategory && categoryFilters) {
    currentCategory = urlCategory;
    categoryFilters.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    const targetChip = categoryFilters.querySelector(`.chip[data-category="${urlCategory}"]`);
    if (targetChip) {
        targetChip.classList.add('active');
    }
}

function productCover(p) {
    const images = Shopium.normalizeImages(p.images);
    if (images.length && images[0]) return Shopium.productImageUrl(images[0]);
    if (p.image) return Shopium.productImageUrl(p.image);
    return '/static/images/product.webp';
}

function renderProduct(p) {
    const card = document.createElement('a');
    card.className = 'product-card';
    card.href = '/product/' + encodeURIComponent(p.id);

    const img = document.createElement('img');
    img.src = productCover(p);
    img.alt = p.title || '';
    img.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'info';

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = p.title || 'Без названия';

    const rating = document.createElement('div');
    rating.className = 'rating';
    const ratingValue = Number(p.rating) || 0;
    const reviewsCount = Number(p.reviews_count) || 0;
    if (reviewsCount > 0) {
        rating.innerHTML =
            '<span class="rating-stars">' + Shopium.renderStarSpans(Math.round(ratingValue)) + '</span>' +
            '<span class="rating-value">' + ratingValue.toFixed(1) + '</span>' +
            '<span class="rating-count">' + reviewsCount + ' ' + Shopium.reviewsWord(reviewsCount) + '</span>';
    } else {
        rating.innerHTML = '<span class="rating-count">Нет отзывов</span>';
    }

    const stock = document.createElement('div');
    stock.className = 'stock';
    stock.textContent = 'В наличии: ' + (p.stock ?? 0);

    const price = document.createElement('div');
    price.className = 'price';
    price.textContent = Shopium.formatRub(p.price);

    info.append(title, rating, stock, price);
    card.append(img, info);
    return card;
}

function resetFeed() {
    offset = 0;
    finished = false;
    grid.innerHTML = '';
    endBlock.classList.remove('active');
    endBlock.textContent = 'Товаров больше нет';
}

async function loadProducts() {
    if (loading || finished) return false;

    const seq = ++requestSeq;
    loading = true;
    loader.classList.add('active');

    try {
        const data = await Shopium.api({
            mode: 'products',
            prompt: query,
            category: currentCategory || null,
            status: 'active',
            limit: LIMIT,
            offset: offset
        });

        if (seq !== requestSeq) return false;

        if (!data || data.ok !== true) {
            console.error('API error:', data);
            finished = true;
            endBlock.textContent = 'Не удалось загрузить товары';
            endBlock.classList.add('active');
            return false;
        }

        const items = Array.isArray(data.products) ? data.products : [];

        if (items.length === 0) {
            finished = true;
            endBlock.textContent = query
                ? 'По запросу «' + query + '» ничего не найдено'
                : 'Товаров больше нет';
            endBlock.classList.add('active');
            return false;
        }

        const fragment = document.createDocumentFragment();
        items.forEach((p) => fragment.appendChild(renderProduct(p)));
        grid.appendChild(fragment);

        offset += items.length;

        if (items.length < LIMIT) {
            finished = true;
            endBlock.classList.add('active');
        }
        return true;
    } catch (e) {
        if (seq !== requestSeq) return false;
        console.error('loadProducts failed:', e);
        finished = true;
        endBlock.textContent = 'Ошибка загрузки';
        endBlock.classList.add('active');
        return false;
    } finally {
        if (seq === requestSeq) {
            loading = false;
            loader.classList.remove('active');
        }
    }
}

async function checkAndLoad() {
    if (loading || finished) return;
    if (sentinel.getBoundingClientRect().top > window.innerHeight + PRELOAD) return;

    await loadProducts();

    if (!finished && sentinel.getBoundingClientRect().top <= window.innerHeight + PRELOAD) {
        setTimeout(checkAndLoad, 30);
    }
}

function resetAndLoad() {
    requestSeq++;
    loading = false;
    resetFeed();
    checkAndLoad();
}

function startSearch(text) {
    const newQuery = (text || '').trim();
    if (newQuery === query) return;

    query = newQuery;
    resetAndLoad();
}

if (categoryFilters) {
    const hiddenChips = Array.from(categoryFilters.querySelectorAll('.chip.cat-hidden'));
    if (hiddenChips.length) {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'chip chip-toggle';
        categoryFilters.appendChild(toggle);

        const setExpanded = (expanded) => {
            hiddenChips.forEach((c) => c.classList.toggle('cat-hidden', !expanded));
            toggle.textContent = expanded ? 'Свернуть ▴' : 'Показать все ▾';
        };

        toggle.addEventListener('click', () => {
            setExpanded(hiddenChips[0].classList.contains('cat-hidden'));
        });

        const activeChip = categoryFilters.querySelector('.chip.active');
        setExpanded(!!(activeChip && activeChip.classList.contains('cat-hidden')));
    }
    categoryFilters.addEventListener('click', (event) => {
        const chip = event.target.closest('.chip[data-category]');
        if (!chip) return;

        categoryFilters.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        currentCategory = chip.dataset.category || '';
        resetAndLoad();
    });
}

Shopium.bindSearch(searchForm, searchEl, startSearch);

let debounceTimer = null;
searchEl.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        startSearch(searchEl.value);
    }, DEBOUNCE_MS);
});

window.addEventListener('scroll', checkAndLoad, { passive: true });
window.addEventListener('resize', checkAndLoad);

checkAndLoad();

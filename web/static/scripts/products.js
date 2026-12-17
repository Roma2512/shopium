const LIMIT   = 24;
const PRELOAD = 500;
const DEBOUNCE_MS = 400;

const grid      = document.getElementById("productsGrid");
const loader    = document.getElementById("loader");
const endBlock  = document.getElementById("end");
const sentinel  = document.getElementById("sentinel");
const searchEl  = document.getElementById("search");
const searchForm = document.getElementById("searchForm");

let offset   = 0;
let loading  = false;
let finished = false;
let query    = "";
let requestSeq = 0;

function renderProduct(p) {
    const card = document.createElement("div");
    card.className = "product-card";
    card.onclick = () => { window.location = `/product/${p.id}` }

    const img = document.createElement("img");
    img.src = p.image || "/static/images/placeholder.png";
    img.alt = p.title || "";
    img.loading = "lazy";
    img.onerror = () => { img.src = "/static/images/placeholder.png"; };

    const info = document.createElement("div");
    info.className = "info";

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = p.title || "Без названия";

    const stock = document.createElement("div");
    stock.className = "stock";
    stock.textContent = "В наличии: " + (p.stock ?? 0);

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = Number(p.price || 0).toFixed(2) + " ₽";

    info.append(title, stock, price);
    card.append(img, info);
    return card;
}

// Сброс ленты перед новым поиском
function resetFeed() {
    offset   = 0;
    finished = false;
    grid.innerHTML = "";
    endBlock.classList.remove("active");
    endBlock.textContent = "Товаров больше нет";
}

async function loadProducts() {
    if (loading || finished) return false;

    const seq = ++requestSeq;
    loading = true;
    loader.classList.add("active");

    try {
        const res = await fetch("/api", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                mode: "products",
                prompt: query,
                status: "active",
                limit: LIMIT,
                offset: offset
            })
        });

        const data = await res.json();

        if (seq !== requestSeq) return false;

        if (!data || data.ok !== true) {
            console.error("API error:", data);
            finished = true;
            endBlock.textContent = "Не удалось загрузить товары";
            endBlock.classList.add("active");
            return false;
        }

        const items = Array.isArray(data.products) ? data.products : [];

        if (items.length === 0) {
            finished = true;
            endBlock.textContent = query
                ? "По запросу «" + query + "» ничего не найдено"
                : "Товаров больше нет";
            endBlock.classList.add("active");
            return false;
        }

        const fragment = document.createDocumentFragment();
        items.forEach(p => fragment.appendChild(renderProduct(p)));
        grid.appendChild(fragment);

        offset += items.length;

        if (items.length < LIMIT) {
            finished = true;
            endBlock.classList.add("active");
        }
        return true;
    } catch (e) {
        if (seq !== requestSeq) return false;
        console.error("loadProducts failed:", e);
        finished = true;
        endBlock.textContent = "Ошибка загрузки";
        endBlock.classList.add("active");
        return false;
    } finally {
        if (seq === requestSeq) {
            loading = false;
            loader.classList.remove("active");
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

// ---- Поиск ----

// Новый поиск: сбрасываем ленту и грузим заново с offset = 0
function startSearch(text) {
    const newQuery = (text || "").trim();
    if (newQuery === query) return;  // ничего не изменилось

    query = newQuery;
    requestSeq++;                    // инвалидируем летящие запросы
    loading = false;                 // сбрасываем флаг, чтобы новый запрос пошёл

    resetFeed();
    checkAndLoad();
}

// Enter или клик по кнопке
searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    startSearch(searchEl.value);
});

// Поиск по вводу с дебаунсом
let debounceTimer = null;
searchEl.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        startSearch(searchEl.value);
    }, DEBOUNCE_MS);
});

// ---- Скролл ----
window.addEventListener("scroll", checkAndLoad, { passive: true });
window.addEventListener("resize", checkAndLoad);

checkAndLoad();
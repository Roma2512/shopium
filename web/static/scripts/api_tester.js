const apiModes = {
    auth: { mode: "auth", token: "your_token_here" },
    login: { mode: "login", identifier: "admin@example.com", password: "password123" },
    registration: { mode: "registration", username: "newuser", email: "new@example.com", password: "password123" },
    settings: { mode: "settings", token: "your_token_here", username: "newname", email: "new@example.com" },
    password: { mode: "password", token: "your_token_here", password: "old_pass", new_password: "new_pass123" },
    products: { mode: "products", prompt: "", limit: 10, offset: 0 },
    categories: { mode: "categories", prompt: "", limit: 10, offset: 0 },
    sellers: { mode: "sellers", prompt: "", limit: 10, offset: 0 },
    users: { mode: "users", prompt: "", limit: 10, offset: 0 },
    orders: { mode: "orders", token: "your_token_here", limit: 10, offset: 0 },
    cart: { mode: "cart", token: "your_token_here" },
    add_cart: { mode: "add_cart", token: "your_token_here", pid: 1, quantity: 1 },
    set_quantity: { mode: "set_quantity", token: "your_token_here", cid: 1, quantity: 2 },
    order: { mode: "order", token: "your_token_here", pid: 1, quantity: 1, address: "Test Address" },
    order_cart: { mode: "order_cart", token: "your_token_here", address: "Test Address" },
    reviews: { mode: "reviews", pid: 1, limit: 10, offset: 0 },
    send_review: { mode: "send_review", token: "your_token_here", pid: 1, rating: 5, text: "Great!" },
    admin_reviews: { mode: "admin_reviews", token: "your_token_here", limit: 10, offset: 0 },
    edit_review: { mode: "edit_review", token: "your_token_here", rid: 1, rating: 4, comment: "Updated" },
    delete_review: { mode: "delete_review", token: "your_token_here", rid: 1 },
    product_action: { mode: "product_action", token: "your_token_here", pid: 1, action: "approve" },
    category_add: { mode: "category_add", token: "your_token_here", name: "New Category" },
    category_update: { mode: "category_update", token: "your_token_here", cid: 1, name: "Updated Category" },
    category_delete: { mode: "category_delete", token: "your_token_here", cid: 1 },
    seller_action: { mode: "seller_action", token: "your_token_here", sid: 1, action: "approve" },
    user_action: { mode: "user_action", token: "your_token_here", uid: 1, action: "to_seller" },
    order_action: { mode: "order_action", token: "your_token_here", oid: 1, action: "send" },
    seller_create: { mode: "seller_create", token: "your_token_here", store_name: "My Store" },
    seller_save: { mode: "seller_save", token: "your_token_here", pid: null, title: "Product", price: 100, stock: 10 },
    product_image: { mode: "product_image", token: "your_token_here", pid: 1, image: "data:image/webp;base64,..." },
    del_product_image: { mode: "del_product_image", token: "your_token_here", pid: 1, image: "hash.webp" }
};

const navContainer = document.getElementById('api-nav');
const jsonInput = document.getElementById('json-input');
const jsonOutput = document.getElementById('json-output');
const pageTitle = document.getElementById('page-title');
const statusBadge = document.getElementById('status-badge');
const sendBtn = document.getElementById('send-btn');

function init() {
    Object.keys(apiModes).forEach(mode => {
        const btn = document.createElement('button');
        btn.className = 'nav-item';
        btn.textContent = mode.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        btn.onclick = () => selectMode(mode, btn);
        navContainer.appendChild(btn);
    });
    
    const firstBtn = navContainer.querySelector('.nav-item');
    if (firstBtn) selectMode(Object.keys(apiModes)[0], firstBtn);
}

function selectMode(mode, element) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    pageTitle.textContent = `Mode: ${mode}`;
    jsonInput.value = JSON.stringify(apiModes[mode], null, 4);
    jsonOutput.textContent = '// Response will appear here';
    statusBadge.style.display = 'none';
}

async function sendRequest() {
    let data;
    try {
        data = JSON.parse(jsonInput.value);
    } catch (e) {
        jsonOutput.textContent = `Invalid JSON: ${e.message}`;
        showStatus('error', 'Invalid JSON');
        return;
    }

    jsonOutput.textContent = 'Loading...';
    statusBadge.style.display = 'none';
    sendBtn.disabled = true;

    try {
        const response = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        jsonOutput.textContent = JSON.stringify(result, null, 4);
        
        if (result.ok) {
            showStatus('success', `Success (${response.status})`);
        } else {
            showStatus('error', `Error: ${result.msg || 'Unknown'}`);
        }
    } catch (e) {
        jsonOutput.textContent = `Network Error: ${e.message}`;
        showStatus('error', 'Network Error');
    } finally {
        sendBtn.disabled = false;
    }
}

function showStatus(type, text) {
    statusBadge.textContent = text;
    statusBadge.className = `status-badge status-${type}`;
    statusBadge.style.display = 'inline-block';
}

sendBtn.addEventListener('click', sendRequest);
init();
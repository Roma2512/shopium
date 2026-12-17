// --- Серверные данные ---
const INIT_MODE = "{{ mode|default('login') }}";   // "login" или "reg"

// --- Элементы ---
const tabs         = document.querySelectorAll(".auth-tab");
const loginForm    = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const errBox       = document.getElementById("authError");
const okBox        = document.getElementById("authOk");
const loginBtn     = document.getElementById("loginBtn");
const registerBtn  = document.getElementById("registerBtn");

// --- Запись токена в cookie ---
function setTokenCookie(token, days = 30) {
    const maxAge = days * 24 * 60 * 60;
    document.cookie =
        "token=" + encodeURIComponent(token) +
        "; path=/; max-age=" + maxAge +
        "; samesite=Lax";
}

function showError(msg) {
    okBox.classList.remove("active");
    errBox.textContent = msg;
    errBox.classList.add("active");
}
function showOk(msg) {
    errBox.classList.remove("active");
    okBox.textContent = msg;
    okBox.classList.add("active");
}
function clearMsgs() {
    errBox.classList.remove("active");
    okBox.classList.remove("active");
}

// Переключение вкладок + подсветка + обновление URL
function switchTab(name, pushUrl) {
    if (name !== "reg") name = "login";

    tabs.forEach(t => {
        t.classList.toggle("active", t.dataset.tab === name);
    });
    if (name === "login") {
        loginForm.classList.remove("auth-hide");
        registerForm.classList.add("auth-hide");
    } else {
        loginForm.classList.add("auth-hide");
        registerForm.classList.remove("auth-hide");
    }
    clearMsgs();

    if (pushUrl !== false) {
        const url = name === "reg" ? "/auth/reg" : "/auth";
        history.replaceState({ mode: name }, "", url);
    }
}

// Инициализация по {{ mode }}
switchTab(INIT_MODE, false);

// Клик по вкладкам
tabs.forEach(tab => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

// Ссылки "Зарегистрироваться" / "Войти" в подвале формы
document.querySelectorAll("[data-tab-link]").forEach(a => {
    a.addEventListener("click", (e) => {
        e.preventDefault();
        switchTab(a.dataset.tabLink);
    });
});

// --- Логин ---
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMsgs();
    loginBtn.disabled = true;
    loginBtn.textContent = "Вход…";

    try {
        const res = await fetch("/api", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
                mode: "login",
                identifier: document.getElementById("loginIdentifier").value.trim(),
                password: document.getElementById("loginPassword").value
            })
        });
        const data = await res.json();

        if (!data || data.ok !== true) {
            showError("Неверный email или пароль");
            return;
        }
        if (data.token) setTokenCookie(data.token);
        window.location.href = "/";
    } catch (err) {
        console.error(err);
        showError("Ошибка сети. Попробуйте ещё раз.");
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Войти";
    }
});

// --- Регистрация ---
registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearMsgs();

    const username  = document.getElementById("regUsername").value.trim();
    const email     = document.getElementById("regEmail").value.trim();
    const password  = document.getElementById("regPassword").value;
    const password2 = document.getElementById("regPassword2").value;

    if (password !== password2) { showError("Пароли не совпадают"); return; }
    if (password.length < 6)    { showError("Пароль должен быть не короче 6 символов"); return; }

    registerBtn.disabled = true;
    registerBtn.textContent = "Регистрация…";

    try {
        const res = await fetch("/api", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
                mode: "registration",
                username: username,
                email: email,
                password: password
            })
        });
        const data = await res.json();

        if (!data || data.ok !== true) {
            const map = {
                1: "Заполните все поля",
                2: "Имя пользователя: от 2 до 32 символов",
                3: "Имя пользователя не должно содержать @",
                4: "Пароль должен быть не короче 6 символов",
                5: "Некорректный email",
                6: "Имя пользователя уже занято",
                7: "Не удалось создать аккаунт (возможно, email уже занят)"
            };
            showError(map[data && data.err] || "Не удалось зарегистрироваться");
            return;
        }
        if (data.token) setTokenCookie(data.token);
        showOk("Аккаунт создан. Входим…");
        setTimeout(() => { window.location.href = "/"; }, 800);
    } catch (err) {
        console.error(err);
        showError("Ошибка сети. Попробуйте ещё раз.");
    } finally {
        registerBtn.disabled = false;
        registerBtn.textContent = "Зарегистрироваться";
    }
});
// --- Серверные данные ---
const authWrap = document.querySelector('.auth-wrap');
const INIT_MODE = (authWrap && authWrap.dataset.mode) || 'login';

const tabs         = document.querySelectorAll('.auth-tab');
const loginForm    = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const errBox       = document.getElementById('authError');
const okBox        = document.getElementById('authOk');
const loginBtn     = document.getElementById('loginBtn');
const registerBtn  = document.getElementById('registerBtn');

function showError(msg) {
    okBox.classList.remove('active');
    errBox.textContent = msg;
    errBox.classList.add('active');
}

function showOk(msg) {
    errBox.classList.remove('active');
    okBox.textContent = msg;
    okBox.classList.add('active');
}

function clearMsgs() {
    errBox.classList.remove('active');
    okBox.classList.remove('active');
}

function switchTab(name, pushUrl) {
    if (name !== 'reg') name = 'login';

    tabs.forEach((t) => {
        t.classList.toggle('active', t.dataset.tab === name);
    });
    if (name === 'login') {
        loginForm.classList.remove('auth-hide');
        registerForm.classList.add('auth-hide');
    } else {
        loginForm.classList.add('auth-hide');
        registerForm.classList.remove('auth-hide');
    }
    clearMsgs();

    if (pushUrl !== false) {
        const url = name === 'reg' ? '/auth/reg' : '/auth';
        history.replaceState({ mode: name }, '', url);
    }
}

switchTab(INIT_MODE, false);

tabs.forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
});

document.querySelectorAll('[data-tab-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
        e.preventDefault();
        switchTab(a.dataset.tabLink);
    });
});

// --- Логин ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsgs();
    loginBtn.disabled = true;
    loginBtn.textContent = 'Вход…';

    try {
        const data = await Shopium.api({
            mode: 'login',
            identifier: document.getElementById('loginIdentifier').value.trim(),
            password: document.getElementById('loginPassword').value
        });

        if (!data || data.ok !== true) {
            if (data.err === 1){
                showError('Неверный email или пароль');
            } else {
                showError('Много попыток попробуйте позже');
            }

            return;
        }
        if (data.token) Shopium.setTokenCookie(data.token);
        const nextUrl = new URLSearchParams(location.search).get('next');
        const back = (nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) ? nextUrl : '/';
        window.location.href = back;
    } catch (err) {
        console.error(err);
        showError('Ошибка сети. Попробуйте ещё раз.');
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Войти';
    }
});

// --- Регистрация ---
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearMsgs();

    const username  = document.getElementById('regUsername').value.trim();
    const email     = document.getElementById('regEmail').value.trim();
    const password  = document.getElementById('regPassword').value;
    const password2 = document.getElementById('regPassword2').value;

    if (password !== password2) {
        showError('Пароли не совпадают');
        return;
    }
    if (password.length < 6) {
        showError('Пароль должен быть не короче 6 символов');
        return;
    }

    registerBtn.disabled = true;
    registerBtn.textContent = 'Регистрация…';

    try {
        const data = await Shopium.api({
            mode: 'registration',
            username: username,
            email: email,
            password: password
        });

        if (!data || data.ok !== true) {
            const map = {
                1: 'Заполните все поля',
                2: 'Имя пользователя: от 2 до 32 символов',
                3: 'Имя пользователя не должно содержать @',
                4: 'Пароль должен быть не короче 6 символов',
                5: 'Некорректный email',
                6: 'Имя пользователя уже занято',
                7: 'Не удалось создать аккаунт (возможно, email уже занят)'
            };
            showError(map[data && data.err] || 'Не удалось зарегистрироваться');
            return;
        }
        if (data.token) Shopium.setTokenCookie(data.token);
        showOk('Аккаунт создан. Входим…');
        setTimeout(() => { window.location.href = back; }, 800);
    } catch (err) {
        console.error(err);
        showError('Ошибка сети. Попробуйте ещё раз.');
    } finally {
        registerBtn.disabled = false;
        registerBtn.textContent = 'Зарегистрироваться';
    }
});

# Shopium

Shopium — кроссплатформенная e-commerce платформа с несколькими клиентскими приложениями для разных типов пользователей.

## 👥 Роли пользователей по платформам

| Платформа | Роли | Разработчик |
| --------- | ---- | ----------- |
| **Web** | Клиент, Продавец, Администратор | [Roma2512](https://github.com/Roma2512),[gammaqwer5-lab](https://github.com/gammaqwer5-lab) |
| **Android** | Клиент, Продавец | [j4nqq](https://github.com/j4nqq),[gammaqwer5-lab](https://github.com/gammaqwer5-lab) |
| **WPF (Desktop)** | Продавец, Администратор | [xeroxives](https://github.com/xeroxives),[gammaqwer5-lab](https://github.com/gammaqwer5-lab) |

## 📂 Структура проекта

- **`web/`** — Веб-клиент и серверная часть (Flask). Поддерживает все роли.
- **`Shopium.Android/`** — Мобильное приложение для Android (.NET MAUI). Для клиентов и продавцов.
- **`Shopium.WPF/`** — Десктопное приложение для Windows (WPF). Для продавцов и администраторов.

## 🛠 Стек технологий

### Web
- **Backend:** Python, Flask
- **ORM:** SQLAlchemy
- **Безопасность:** argon2-cffi
- **Медиа:** Pillow

### Android
- **Фреймворк:** .NET MAUI
- **Язык:** C#
- **Архитектура:** MVVM (CommunityToolkit.Mvvm, CommunityToolkit.Maui)
- **Платформа:** .NET 9.0 / 10.0

### Desktop (WPF)
- **Фреймворк:** Windows Presentation Foundation
- **Язык:** C#
- **Платформа:** .NET 8.0

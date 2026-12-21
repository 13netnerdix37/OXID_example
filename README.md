# MyApp

Базовая оболочка **Telegram Mini App** с премиальным тёмным интерфейсом.

Современный, минималистичный мобильный UI на **React + TypeScript + Vite + Tailwind CSS**.
Без бизнес-логики, баз данных, платежей и авторизации — только качественная визуальная основа,
готовая к расширению.

---

## ✨ Возможности

- 🎨 Premium Dark UI: карточки, градиенты, glassmorphism, мягкое свечение
- 📱 Полная адаптивность: 320px → 480px (контент по центру на больших экранах)
- ⚙️ Интеграция с **Telegram Web Apps SDK** (ready / expand / цвета / данные пользователя)
- 🧭 Работает **внутри Telegram** и в **обычном браузере** (демо-данные: Александр, @username)
- 🎬 Плавные анимации на **Framer Motion** с учётом `prefers-reduced-motion`
- 🧩 Чистая архитектура: компоненты, конфиг, хуки, типы
- 🔤 Иконки — **Lucide React** (без эмодзи)

---

## 🛠 Технологии

| Технология | Назначение |
|---|---|
| React 18 | UI |
| TypeScript 5 | Строгая типизация |
| Vite 5 | Сборка и dev-сервер |
| Tailwind CSS 3 | Стили |
| Lucide React | Иконки |
| Framer Motion | Анимации |
| Telegram Web Apps SDK | Интеграция с Telegram |
| Express | REST API (бэкенд) |
| SQLite (better-sqlite3) | База данных одним файлом |

---

## 📁 Структура проекта

```
src/
├── components/
│   ├── Header.tsx            # Шапка: аватар, приветствие, настройки
│   ├── WelcomeCard.tsx       # Приветственная градиентная карточка
│   ├── ActionCard.tsx        # Карточка раздела (кнопка 2x2)
│   ├── ActionGrid.tsx        # Сетка основных разделов
│   └── BottomNavigation.tsx  # Нижняя панель навигации
├── hooks/
│   └── useTelegram.ts        # Инициализация SDK и данные пользователя
├── config/
│   └── appConfig.ts          # Названия, иконки, цвета, настройки
├── types/
│   └── telegram.d.ts         # Типы Telegram Web Apps SDK
├── App.tsx
├── main.tsx
└── index.css
```

Все названия кнопок, иконки и цвета вынесены в `src/config/appConfig.ts` —
меняйте их в одном месте без правки компонентов.

---

## 🚀 Локальный запуск

Требуется **Node.js 18+**.

```bash
# 1. Установка зависимостей
npm install

# 2. Настройка окружения (токен бота для API)
cp .env.example .env        # Windows: copy .env.example .env
# откройте .env и впишите BOT_TOKEN от @BotFather

# 3. Запуск: API-сервер (:3001) + фронтенд (:5173) одной командой
npm run dev
```

Откройте в браузере: `http://localhost:5173`

> Без `BOT_TOKEN` приложение тоже запускается: API отвечает 503,
> история хранится локально (localStorage / CloudStorage).

### Полезные команды

```bash
npm run dev:client    # только фронтенд (Vite)
npm run dev:server    # только API-сервер (с авто-reload)
npm run build         # сборка фронта в dist/
npm run preview       # предпросмотр собранного фронта
npm start             # продакшен: API + раздача dist/ одним сервером
node server/e2e-test.mjs  # e2e-тесты API (сервер должен быть запущен)
```

## 🗄 Бэкенд (API)

**Структура:**

```
server/
├── index.js        # Express: маршруты, авторизация, раздача dist/
├── auth.js         # Валидация Telegram initData (HMAC-SHA256)
├── db.js           # SQLite: запросы, транзакции, лимиты
├── e2e-test.mjs    # автотесты API
└── data/users.db   # база (создаётся сама, в .gitignore)
```

**Авторизация — строгая.** Каждый запрос несёт заголовок
`X-Telegram-Init-Data` (из `Telegram.WebApp.initData`). Сервер проверяет
HMAC-подпись по алгоритму Telegram с `BOT_TOKEN` из `.env`, свежесть
`auth_date` (24 ч, настраивается `MAX_INITDATA_AGE`) и берёт `user.id`
из подписанного payload. Подделать чужой запрос без токена бота нельзя.
Вне Telegram заголовка нет → фронт работает на локальном хранилище.

**Маршруты** (все, кроме `/api/health`, требуют авторизации):

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/health` | Проверка живости сервера |
| GET | `/api/usernames` | История (новые сверху, макс. 50) |
| POST | `/api/usernames` | Добавить `{ "username": "@name" }` |
| POST | `/api/usernames/reject` | Отказ от нового, если совпадает |
| DELETE | `/api/usernames/:index` | Удалить по индексу (0 — новый) |
| POST | `/api/usernames/merge` | Миграция локальной истории на сервер |

Правила на сервере (зеркало клиента): `@` + минимум 5 символов, без
дубликатов подряд, лимит 50 записей, данные изолированы по `user_id`.

**Хранение:** SQLite-файл `server/data/users.db` (режим WAL). Бэкап —
скопировать файл.

### Деплой бэкенда

Любой хостинг с Node.js (**Render**, Railway, VPS):

```bash
# на хостинге
npm install
npm run build        # собрать фронт в dist/
npm start            # API + фронт на одном порту (PORT задаётся хостингом)
```

Environment: `BOT_TOKEN` (обязательно), `PORT` (обычно задаёт хостинг).

⚠️ На бесплатных хостингах с «временным диском» файл БД сотрётся при
перезапуске — подключите persistent disk (Render: Settings → Disks,
монтировать в `server/data`) или используйте VPS.

> Vercel подходит только для фронта (serverless не держит SQLite-файл):
> задеплойте фронт как раньше, бэкенд — отдельно. Без бэкенда приложение
> работает автономно на локальном хранилище.

---

## 🌐 Размещение на Vercel

1. Залейте проект в репозиторий **GitHub / GitLab / Bitbucket**.
2. На [vercel.com](https://vercel.com) нажмите **Add New → Project** и выберите репозиторий.
3. Vercel автоматически определит Vite. Настройки по умолчанию подходят:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Нажмите **Deploy**.
5. После деплоя получите публичный URL вида `https://myapp.vercel.app`.

Альтернативно — через CLI:

```bash
npm i -g vercel
vercel
```

---

## 🤖 Подключение к Telegram

### 1. Создайте бота

Откройте [@BotFather](https://t.me/BotFather) в Telegram:

```
/newbot
```

Получите **токен бота** (храните его только на сервере, **не в клиентском коде**).

### 2. Создайте Mini App

В BotFather:

```
/newapp
```

Выберите бота, укажите название **MyApp**, короткое описание и логотип.

В поле **URL** укажите адрес развёрнутого приложения (например, `https://myapp.vercel.app`).

### 3. Настройте меню

```
/mycommands
```

Добавьте команду, например `/start` → откроет ваше Mini App.

Также можно добавить кнопку в меню бота: **Bot → Menu Button → Configure**.

### 4. Проверка

Откройте бота в Telegram и запустите Mini App. Приложение:

- вызовет `Telegram.WebApp.ready()` и `expand()`
- установит цвета фона и верхней панели
- покажет имя, `@username` и аватар пользователя из `initDataUnsafe.user`

> ⚠️ Данные `initDataUnsafe` используются **исключительно для отображения интерфейса**.
> Для авторизации и проверки подписи запроса используйте серверную валидацию `initData`
> (в этом шаблоне backend отсутствует намеренно).

### 5. Работа в браузере

При открытии вне Telegram SDK недоступен — приложение автоматически
переключается на демонстрационные данные:

- Имя: **Александр**
- Username: **@username**
- Аватар: градиатный круг с первой буквой имени

---

## 📱 Адаптивность

- Ширина от **320px**, максимум контента — **480px** по центру
- Единицы **dvh** с fallback на **vh**
- **Safe Area Insets** (`env(safe-area-inset-…)`) для iPhone
- Поддержка Telegram viewport и изменения высоты окна
- Отсутствие горизонтальной прокрутки
- Нижняя навигация не перекрывает контент (запас снизу)

---

## 🎛 Кастомизация

Всё основное — в `src/config/appConfig.ts`:

- `ACTION_ITEMS` — названия, иконки и цвета разделов
- `NAV_ITEMS` — пункты нижней навигации
- `WELCOME_CARD`, `SECTIONS_TITLE` — тексты
- `COLORS`, `ACCENT_COLORS` — палитра
- `DEMO_USER` — данные для режима вне Telegram

Цвета Tailwind — в `tailwind.config.js`.

---

## 📄 Лицензия

Свободно используйте для своих проектов.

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
api/                  # Vercel Functions (продакшен-роуты, те же контракты)
├── health.js         # GET  /api/health
├── usernames.js      # GET  /api/usernames, POST /api/usernames
└── usernames/
    ├── reject.js     # POST /api/usernames/reject
    ├── merge.js      # POST /api/usernames/merge
    └── [index].js    # DELETE /api/usernames/:index

server/
├── index.js          # Express (локальная разработка / VPS): маршруты + раздача dist/
├── handlers.js       # общая бизнес-логика API ( Express и Vercel используют одно и то же )
├── auth.js           # валидация Telegram initData (HMAC-SHA256)
├── store.js          # выбор БД: DATABASE_URL → PostgreSQL, иначе SQLite
├── db-sqlite.js      # адаптер SQLite ( server/data/users.db )
├── db-pg.js          # адаптер PostgreSQL (Neon и др.), схема создаётся сама
├── constants.js      # правила валидации (общие с клиентом)
├── e2e-test.mjs      # автотесты API (21 проверка)
└── data/users.db     # SQLite-база (создаётся сама, в .gitignore)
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

**Хранение:** локально — SQLite-файл `server/data/users.db` (режим WAL,
бэкап = скопировать файл). На Vercel — PostgreSQL из Neon
(переменная `DATABASE_URL`), схема создаётся автоматически.

### Деплой: Vercel + Neon (бесплатно)

Схема: **Vercel** (Hobby — фронт + API-функции) + **Neon** (Free —
серверный PostgreSQL). Постоянный диск не нужен: вся история живёт в
Neon и переживает redeploy.

**Шаг 1 — Neon (база данных):**

1. Регистрация на [neon.tech](https://neon.tech) — карта не нужна.
2. **Create Project** → регион (для EU — Frankfurt).
3. Раздел **Connect** → скопируйте строку
   `postgresql://user:ep-xxx.aws.neon.tech/neondb?sslmode=require` — это `DATABASE_URL`.

**Шаг 2 — Vercel (проект):**

1. Репозиторий на GitHub → [vercel.com](https://vercel.com) → **Add New → Project**.
2. Vercel сам определит Vite и папку `api/` (Framework Preset: Vite,
   Build: `npm run build`, Output: `dist`) — править не нужно.
3. **Settings → Environment Variables**:

   | Имя | Значение |
   |---|---|
   | `BOT_TOKEN` | токен бота от @BotFather |
   | `DATABASE_URL` | строка подключения из Neon |

4. **Deploy.**

**Шаг 3 — проверка:**

- `https://<домен>/api/health` → `{"ok":true,"authReady":true}`;
- история переживает redeploy: добавьте имя, задеплойте — данные на месте;
- в BotFather: `/mybots` → Bot Settings → Menu Button → адрес Vercel-приложения.

Команды для ручного/серверного запуска:

```bash
npm install
npm run build        # собрать фронт в dist/
npm start            # API + фронт на одном порту (PORT задаётся хостингом)
node server/e2e-test.mjs   # автотесты API
```

Environment: `BOT_TOKEN` (обязательно), `DATABASE_URL` (PostgreSQL —
задаётся на Vercel), `PORT`, `MAX_INITDATA_AGE` (необязательно).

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

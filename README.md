# exam-project — Библиотека

Учебное веб-приложение для практической части экзамена №1 и №2. Vite + Tailwind CSS v4 собирают фронтенд в `public/`, Express раздаёт готовую сборку, Firebase Authentication отвечает за вход и регистрацию, а Cloud Firestore хранит пользователей и книги.

## Возможности

- Регистрация по email и паролю; при регистрации в коллекции `users` создаётся документ `users/{uid}` с полем `role: "user"`.
- Вход только для администратора: после входа роль читается из `users/{uid}`. Если роль не `admin`, сессия завершается и выводится «Нет доступа».
- Защита страницы администратора: при прямом открытии `admin.html` роль проверяется ещё раз.
- Страница «Книги»: получение списка (`getDocs`), добавление (`addDoc`), редактирование по кнопке «Изменить» с сохранением по ✓ (`updateDoc`), удаление (`deleteDoc`), выход из аккаунта.
- Ограничивающие правила Firestore лежат в [firestore.rules](firestore.rules).

## Стек

- Node.js 24.12+ и npm
- Express 5
- Firebase 13 (Authentication + Cloud Firestore)
- Vite 8
- Tailwind CSS 4 и плагин `@tailwindcss/vite`

## Структура

```
exam-project/
├── src/
│   ├── css/input.css          # Tailwind и дизайн-токены @theme
│   ├── js/auth.js             # регистрация, вход, проверка роли, выход
│   ├── js/books.js            # CRUD книг и защита админ-страницы
│   ├── js/firebase-config.js  # initializeApp, getAuth, getFirestore
│   ├── admin.html             # управление книгами
│   ├── index.html             # вход
│   └── register.html          # регистрация
├── server.js                  # Express, статика из public/
├── vite.config.mjs            # Vite: root src, outDir ../public, 3 HTML-входа
├── firestore.rules            # правила Cloud Firestore
├── firebase.json              # подключение правил для Firebase CLI
├── Dockerfile
├── .dockerignore
├── .env.example               # шаблон переменных окружения
├── .gitignore
├── package.json
└── README.md
```

## Запуск

1. Установить зависимости (если папка `node_modules` отсутствует):

   ```bash
   npm install
   ```

2. Создать проект в [консоли Firebase](https://console.firebase.google.com/), подключить веб-приложение и включить сервисы:
   - **Authentication → Sign-in method → Email/Password**;
   - **Firestore Database** (создать базу);
   - вставить правила из `firestore.rules` в **Firestore → Rules** и опубликовать их.

3. Файл `.env` уже заполнен ключами веб-приложения проекта `exam-project-6310a` (переменные `VITE_FIREBASE_*`). Для подключения другого проекта используйте `.env.example`: скопируйте его в `.env` и замените заглушки `...` реальными значениями из настроек Firebase.

   ```env
   PORT=3000
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```

   `.env` в Git не коммитится. Параметр `measurementId` из настроек Firebase необязателен и не используется: Analytics в проект по методичке не входит. Переменные `VITE_FIREBASE_*` подставляются Vite при сборке, поэтому после изменения ключей нужно заново выполнить `npm run build`.

4. Собрать фронтенд и запустить Express-сервер:

   ```bash
   npm run build
   npm start
   ```

   Приложение откроется по адресу http://localhost:3000.

Для разработки с горячей перезагрузкой Vite: `npm run dev`. Для просмотра уже собранного фронтенда без Express: `npm run preview`.

## Скрипты

| Скрипт | Что делает |
| --- | --- |
| `npm run dev` | локальный dev-сервер Vite |
| `npm run build` | собирает `src/` в `public/` и подставляет `VITE_*` |
| `npm run preview` | предпросмотр собранного фронтенда силами Vite |
| `npm start` | запускает `server.js` с `--env-file-if-exists=.env` |

## Docker

```bash
docker build -t exam-library .
docker run --rm -p 3000:3000 --env-file .env exam-library
```


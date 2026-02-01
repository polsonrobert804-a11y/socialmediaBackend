# Stellar Backend API с PostgreSQL

Бэкенд для социальной сети Stellar на Express.js с PostgreSQL

## 🚀 Установка и запуск

### 1. Установка зависимостей
```bash
npm install
```

### 2. Настройка базы данных
Создайте базу данных PostgreSQL:
```sql
CREATE DATABASE "MVPSocialMedia";
```

### 3. Настройка переменных окружения
Создайте файл `.env` со следующими параметрами:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
JWT_SECRET=stellar_super_secret_key_2024
DB_HOST=localhost
DB_PORT=5432
DB_NAME=MVPSocialMedia
DB_USER=postgres
DB_PASSWORD=postgres
```

### 4. Создание таблиц
```bash
npm run db:create
```

### 5. Запуск сервера
```bash
npm run dev
```

Сервер запустится на порту 5000: http://localhost:5000

## 🗄️ Структура базы данных

### Таблицы:
- **users** - пользователи
- **posts** - посты
- **post_likes** - лайки постов
- **comments** - комментарии
- **follows** - подписки
- **chats** - чаты
- **chat_participants** - участники чатов
- **messages** - сообщения

### Автоматические триггеры:
- Обновление счетчиков лайков при добавлении/удалении лайка
- Обновление счетчиков комментариев при добавлении/удалении комментария
- Обновление счетчиков постов при создании/удалении поста
- Обновление счетчиков подписчиков при подписке/отписке

## 📚 API Эндпоинты

### Авторизация (`/api/auth`)

#### POST `/api/auth/register`
Регистрация нового пользователя
```json
{
  "username": "cosmic_user",
  "email": "user@stellar.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

#### POST `/api/auth/login`
Вход в систему
```json
{
  "email": "user@stellar.com",
  "password": "password123"
}
```

#### GET `/api/auth/me`
Получить информацию о текущем пользователе (требует токен)

#### POST `/api/auth/logout`
Выход из системы

### Пользователи (`/api/users`)

#### GET `/api/users/:id`
Получить профиль пользователя по ID

#### GET `/api/users?search=query&limit=10&offset=0`
Поиск пользователей

#### PUT `/api/users/profile`
Обновить профиль (требует авторизации)
```json
{
  "bio": "Новая биография",
  "avatar": "🌟"
}
```

#### POST `/api/users/:id/follow`
Подписаться на пользователя (требует авторизации)

#### DELETE `/api/users/:id/follow`
Отписаться от пользователя (требует авторизации)

#### GET `/api/users/:id/follow-status`
Проверить статус подписки (требует авторизации)

### Посты (`/api/posts`)

#### GET `/api/posts?page=1&limit=10`
Получить ленту постов

#### GET `/api/posts/user/:userId?page=1&limit=10`
Получить посты пользователя

#### POST `/api/posts`
Создать новый пост (требует авторизации)
```json
{
  "content": "Содержимое поста"
}
```

#### POST `/api/posts/:id/like`
Лайкнуть/убрать лайк с поста (требует авторизации)

#### GET `/api/posts/:id/comments`
Получить комментарии к посту

#### POST `/api/posts/:id/comments`
Добавить комментарий к посту (требует авторизации)
```json
{
  "content": "Текст комментария"
}
```

#### DELETE `/api/posts/:id`
Удалить пост (только автор, требует авторизации)

### Чаты (`/api/chats`)

#### GET `/api/chats`
Получить список чатов пользователя (требует авторизации)

#### GET `/api/chats/:chatId/messages?page=1&limit=50`
Получить сообщения чата (требует авторизации)

#### POST `/api/chats/:chatId/messages`
Отправить сообщение в чат (требует авторизации)
```json
{
  "content": "Текст сообщения"
}
```

#### POST `/api/chats/create`
Создать новый чат с пользователем (требует авторизации)
```json
{
  "userId": 2
}
```

#### PUT `/api/chats/:chatId/read`
Отметить сообщения как прочитанные (требует авторизации)

#### GET `/api/chats/users/search?q=username`
Поиск пользователей для создания чата (требует авторизации)

## 🔐 Авторизация

Для защищенных эндпоинтов используйте JWT токен в заголовке:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

## 📝 Структура ответов

### Успешный ответ
```json
{
  "message": "Операция выполнена успешно",
  "data": { ... }
}
```

### Ошибка
```json
{
  "error": "Описание ошибки",
  "details": [ ... ] // для ошибок валидации
}
```

## 🌟 Особенности

- PostgreSQL с автоматическими триггерами
- CORS настроен для фронтенда на localhost:3000
- Валидация данных с помощью express-validator
- JWT токены для авторизации
- Логирование всех запросов
- Обработка ошибок
- Пагинация для списков
- Поиск пользователей и постов
- Индексы для оптимизации запросов

## 🔧 Команды

- `npm start` - запуск продакшн сервера
- `npm run dev` - запуск сервера разработки с nodemon
- `npm run db:create` - создание таблиц в базе данных
[![Build and Deploy](https://github.com/AleksandrMuzhev/ahj-cloud-dashboard/actions/workflows/web.yml/badge.svg)](https://github.com/AleksandrMuzhev/ahj-cloud-dashboard/actions/workflows/web.yml)

# Cloud Dashboard

Панель управления облачными инстансами с использованием SSE (Server-Sent Events) и WebSocket.

## Функциональность

- Создание новых инстансов
- Запуск и остановка инстансов
- Удаление инстансов
- Real-time обновление статусов через SSE
- Лог событий (Worklog) с историей действий

## Локальный запуск

### 1. Клонирование репозитория
```bash
git clone https://github.com/AleksandrMuzhev/ahj-cloud-dashboard.git
cd ahj-cloud-dashboard
```

### 2. Запуск бэкенда
```bash
cd backend
npm install
npm start
# Сервер запустится на http://localhost:3000
```

### 3. Запуск фронтенда (в новом терминале)
```bash
cd frontend 
npm install
npm start
# Приложение откроется на http://localhost:9000
```

### 4. Открыть в браузере
Перейдите на `http://localhost:9000` и начните управлять инстансами!

## Как это работает

### Server-Sent Events (SSE)
- Подключение к `/sse` для получения событий в реальном времени
- События: `received`, `created`, `started`, `stopped`, `removed`
- Автоматическое переподключение при обрыве

### REST API
| Метод | Эндпоинт | Описание |
|-------|----------|----------|
| GET | `/` | Получение списка всех инстансов |
| POST | `/` | Создание нового инстанса |
| DELETE | `/?id=` | Удаление инстанса по ID |

### WebSocket
- Подключение для отправки команд на изменение состояния
- Формат: `{ "id": "uuid" }`

## Структура проекта

```
ahj-cloud-dashboard/
├── frontend/          # Фронтенд (деплой на GitHub Pages)
│   ├── src/
│   ├── webpack.config.js
│   └── package.json
├── backend/           # Бэкенд (SSE + REST + WebSocket)
│   ├── server.js
│   └── package.json
├── .github/workflows/ # CI/CD
└── README.md
```

## Деплой

- **Фронтенд**: автоматически деплоится на GitHub Pages при пуше в ветку `main`
- **Бэкенд**: разворачивается на Render (для production)

## Ссылки

- [GitHub Pages](https://AleksandrMuzhev.github.io/ahj-cloud-dashboard/)
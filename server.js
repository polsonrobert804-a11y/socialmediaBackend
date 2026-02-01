import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

// Импорт роутов
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import postRoutes from './routes/posts.js';
import chatRoutes from './routes/chats.js';

// Загрузка переменных окружения
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Статические файлы для загруженных изображений
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Логирование запросов
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// WebSocket обработка
io.on('connection', (socket) => {
  console.log('Пользователь подключился:', socket.id);

  // Присоединение к комнате чата
  socket.on('join_chat', (chatId) => {
    socket.join(`chat_${chatId}`);
    console.log(`Пользователь ${socket.id} присоединился к чату ${chatId}`);
  });

  // Покидание комнаты чата
  socket.on('leave_chat', (chatId) => {
    socket.leave(`chat_${chatId}`);
    console.log(`Пользователь ${socket.id} покинул чат ${chatId}`);
  });

  // Отправка сообщения
  socket.on('send_message', (data) => {
    const { chatId, message } = data;
    // Отправляем сообщение всем в комнате чата, кроме отправителя
    socket.to(`chat_${chatId}`).emit('new_message', message);
    console.log(`Сообщение отправлено в чат ${chatId}`);
  });

  // Уведомление о том, что пользователь печатает
  socket.on('typing', (data) => {
    const { chatId, username } = data;
    socket.to(`chat_${chatId}`).emit('user_typing', { username });
  });

  // Уведомление о том, что пользователь перестал печатать
  socket.on('stop_typing', (data) => {
    const { chatId } = data;
    socket.to(`chat_${chatId}`).emit('user_stop_typing');
  });

  // Отключение пользователя
  socket.on('disconnect', () => {
    console.log('Пользователь отключился:', socket.id);
  });
});

// Добавляем io в req для использования в роутах
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Роуты
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/chats', chatRoutes);

console.log('🔥 ВСЕ РОУТЫ ПОДКЛЮЧЕНЫ');

// Базовый роут
app.get('/', (req, res) => {
  res.json({ 
    message: 'Stellar Backend API работает с JSON файлами и WebSocket!',
    version: '2.0.0',
    database: 'JSON Files',
    websocket: 'Socket.IO',
    features: ['Real-time Chat', 'File Management'],
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      posts: '/api/posts',
      chats: '/api/chats'
    }
  });
});

// Обработка 404
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Эндпоинт не найден',
    path: req.originalUrl 
  });
});

// Глобальная обработка ошибок
app.use((err, req, res, next) => {
  console.error('Ошибка сервера:', err);
  res.status(500).json({ 
    error: 'Внутренняя ошибка сервера',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Что-то пошло не так'
  });
});

// Запуск сервера
server.listen(PORT, () => {
  console.log(`Stellar Backend запущен на порту ${PORT}`);
  console.log(`API доступен по адресу: http://localhost:${PORT}`);
  console.log(`Документация: http://localhost:${PORT}/`);
  console.log(`База данных: JSON Files`);
  console.log(`WebSocket: Socket.IO`);
  console.log(`Загрузка файлов: /uploads`);
});
import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { getGlobalMessages, addMessage, findUser } from '../utils/jsonDB.js';

const router = express.Router();

// Вспомогательная функция для вычисления времени
function getTimeAgo(timestamp) {
  const now = new Date();
  const messageTime = new Date(timestamp);
  const diffInMinutes = Math.floor((now - messageTime) / (1000 * 60));

  if (diffInMinutes < 1) return 'только что';
  if (diffInMinutes < 60) return `${diffInMinutes} мин назад`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} ч назад`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} дн назад`;
  
  return messageTime.toLocaleDateString('ru-RU');
}

// Middleware для проверки авторизации
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({
      error: 'Токен не предоставлен'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Недействительный токен'
    });
  }
};

// ГЛОБАЛЬНЫЙ ЧАТ - получить сообщения
router.get('/global', authenticateToken, async (req, res) => {
  try {
    const messages = getGlobalMessages();
    
    const messagesWithDetails = messages.map(message => {
      const sender = findUser(u => u.id === message.sender_id);
      return {
        id: message.id,
        content: message.content,
        timestamp: message.created_at,
        timeAgo: getTimeAgo(message.created_at),
        sender: {
          id: message.sender_id,
          username: sender?.username || 'Неизвестный',
          avatar: sender?.avatar || null // null вместо эмодзи
        }
      };
    });

    res.json({
      messages: messagesWithDetails,
      pagination: {
        currentPage: 1,
        totalMessages: messagesWithDetails.length
      }
    });

  } catch (error) {
    console.error('Ошибка получения глобального чата:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

// ГЛОБАЛЬНЫЙ ЧАТ - отправить сообщение
router.post('/global/messages', authenticateToken, [
  body('content')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Сообщение должно быть от 1 до 1000 символов')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Ошибка валидации',
        details: errors.array()
      });
    }

    const userId = req.userId;
    const { content } = req.body;

    // Получаем данные пользователя
    const user = findUser(u => u.id === userId);
    if (!user) {
      return res.status(404).json({
        error: 'Пользователь не найден'
      });
    }

    // Сохраняем сообщение
    const newMessage = addMessage({
      chat_id: 'global',
      sender_id: userId,
      content
    });

    const messageData = {
      id: newMessage.id,
      content: newMessage.content,
      timestamp: newMessage.created_at,
      timeAgo: 'только что',
      sender: {
        id: user.id,
        username: user.username,
        avatar: user.avatar
      }
    };

    res.status(201).json({
      message: 'Сообщение отправлено в глобальный чат!',
      messageData
    });

  } catch (error) {
    console.error('Ошибка отправки сообщения в глобальный чат:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

export default router;
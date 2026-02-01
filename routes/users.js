import express from 'express';
import { body, validationResult } from 'express-validator';
import { findUser, updateUser, getUsers } from '../utils/jsonDB.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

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

// Получить профиль пользователя по ID
router.get('/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const user = findUser(u => u.id === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'Пользователь не найден'
      });
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        followers: user.followers_count,
        following: user.following_count,
        posts: user.posts_count,
        joinDate: user.created_at
      }
    });

  } catch (error) {
    console.error('Ошибка получения профиля:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

// Поиск пользователей
router.get('/', async (req, res) => {
  try {
    const { search, limit = 10 } = req.query;
    let users = getUsers();

    if (search) {
      users = users.filter(user => 
        user.username.toLowerCase().includes(search.toLowerCase()) ||
        user.bio.toLowerCase().includes(search.toLowerCase())
      );
    }

    users = users.slice(0, parseInt(limit));

    const usersData = users.map(user => ({
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      bio: user.bio,
      followers: user.followers_count,
      following: user.following_count,
      posts: user.posts_count
    }));

    res.json({
      users: usersData,
      total: usersData.length
    });

  } catch (error) {
    console.error('Ошибка поиска пользователей:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

// Обновить профиль
router.put('/profile', authenticateToken, [
  body('bio')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Биография не должна превышать 200 символов'),
  body('username')
    .optional()
    .isLength({ min: 3, max: 20 })
    .withMessage('Имя пользователя должно быть от 3 до 20 символов')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Имя пользователя может содержать только буквы, цифры и подчеркивания'),
  body('avatar')
    .optional()
    .isLength({ min: 1, max: 500 })
    .withMessage('Аватар должен быть от 1 до 500 символов')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Ошибка валидации',
        details: errors.array()
      });
    }

    const { bio, avatar, username } = req.body;
    const userId = req.userId;

    // Проверяем уникальность имени пользователя
    if (username) {
      const existingUser = findUser(u => u.username === username && u.id !== userId);
      if (existingUser) {
        return res.status(400).json({
          error: 'Пользователь с таким именем уже существует'
        });
      }
    }

    const updates = {};
    if (bio !== undefined) updates.bio = bio;
    if (username !== undefined) updates.username = username;
    if (avatar !== undefined) updates.avatar = avatar;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: 'Нет данных для обновления'
      });
    }

    const updatedUser = updateUser(userId, updates);
    
    if (!updatedUser) {
      return res.status(404).json({
        error: 'Пользователь не найден'
      });
    }

    res.json({
      message: 'Профиль обновлен успешно!',
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        avatar: updatedUser.avatar,
        bio: updatedUser.bio,
        followers: updatedUser.followers_count,
        following: updatedUser.following_count,
        posts: updatedUser.posts_count,
        joinDate: updatedUser.created_at
      }
    });

  } catch (error) {
    console.error('Ошибка обновления профиля:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

export default router;
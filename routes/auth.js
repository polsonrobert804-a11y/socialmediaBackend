import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { getUsers, findUser, addUser } from '../utils/jsonDB.js';

const router = express.Router();

// Генерация JWT токена
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// Регистрация
router.post('/register', [
  body('username')
    .isLength({ min: 3, max: 20 })
    .withMessage('Имя пользователя должно быть от 3 до 20 символов')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Имя пользователя может содержать только буквы, цифры и подчеркивания'),
  body('email')
    .isEmail()
    .withMessage('Введите корректный email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Пароль должен содержать минимум 6 символов')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Ошибка валидации',
        details: errors.array()
      });
    }

    const { username, email, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({
        error: 'Пароли не совпадают'
      });
    }

    // Проверка существования пользователя
    const existingUser = findUser(u => u.email === email || u.username === username);
    if (existingUser) {
      return res.status(400).json({
        error: 'Пользователь с таким email или именем уже существует'
      });
    }

    // Хеширование пароля
    const hashedPassword = await bcrypt.hash(password, 12);

    // Создание нового пользователя
    const newUser = addUser({
      username,
      email,
      password_hash: hashedPassword,
      avatar: null, // Пустой аватар по умолчанию
      bio: 'Новая звезда в галактике Stellar',
      followers_count: 0,
      following_count: 0,
      posts_count: 0
    });

    // Генерация токена
    const token = generateToken(newUser.id);

    res.status(201).json({
      message: 'Регистрация успешна! Добро пожаловать в Stellar!',
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        avatar: newUser.avatar,
        bio: newUser.bio,
        followers: newUser.followers_count,
        following: newUser.following_count,
        posts: newUser.posts_count,
        joinDate: newUser.created_at
      },
      token
    });

  } catch (error) {
    console.error('Ошибка регистрации:', error);
    res.status(500).json({
      error: 'Ошибка сервера при регистрации'
    });
  }
});

// Вход
router.post('/login', [
  body('email')
    .isEmail()
    .withMessage('Введите корректный email'),
  body('password')
    .notEmpty()
    .withMessage('Пароль обязателен')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Ошибка валидации',
        details: errors.array()
      });
    }

    const { email, password } = req.body;

    // Поиск пользователя
    const user = findUser(u => u.email === email);
    if (!user) {
      return res.status(401).json({
        error: 'Неверный email или пароль'
      });
    }

    // Проверка пароля
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Неверный email или пароль'
      });
    }

    // Генерация токена
    const token = generateToken(user.id);

    res.json({
      message: 'Вход выполнен успешно! Добро пожаловать обратно!',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        followers: user.followers_count,
        following: user.following_count,
        posts: user.posts_count,
        joinDate: user.created_at
      },
      token
    });

  } catch (error) {
    console.error('Ошибка входа:', error);
    res.status(500).json({
      error: 'Ошибка сервера при входе'
    });
  }
});

// Проверка токена
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        error: 'Токен не предоставлен'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = findUser(u => u.id === decoded.userId);

    if (!user) {
      return res.status(401).json({
        error: 'Пользователь не найден'
      });
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        followers: user.followers_count,
        following: user.following_count,
        posts: user.posts_count,
        joinDate: user.created_at
      }
    });

  } catch (error) {
    console.error('Ошибка проверки токена:', error);
    res.status(401).json({
      error: 'Недействительный токен'
    });
  }
});

// Выход
router.post('/logout', (req, res) => {
  res.json({
    message: 'Выход выполнен успешно! До встречи!'
  });
});

export default router;
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

// Middleware для проверки авторизации
export const authenticateToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        error: 'Токен не предоставлен'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Проверяем, что пользователь существует в базе данных
    const userResult = await query(
      'SELECT id, username, email, avatar FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        error: 'Пользователь не найден'
      });
    }

    // Добавляем информацию о пользователе в запрос
    req.user = userResult.rows[0];
    req.userId = decoded.userId;
    
    next();
  } catch (error) {
    console.error('Ошибка авторизации:', error);
    return res.status(401).json({
      error: 'Недействительный токен'
    });
  }
};

// Middleware для опциональной авторизации (не обязательный токен)
export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      req.user = null;
      req.userId = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const userResult = await query(
      'SELECT id, username, email, avatar FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (userResult.rows.length > 0) {
      req.user = userResult.rows[0];
      req.userId = decoded.userId;
    } else {
      req.user = null;
      req.userId = null;
    }
    
    next();
  } catch (error) {
    // Если токен недействителен, просто продолжаем без авторизации
    req.user = null;
    req.userId = null;
    next();
  }
};
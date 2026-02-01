import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { getPosts, addPost, deletePost, toggleLike, getPostLikes, findUser } from '../utils/jsonDB.js';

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

// Вспомогательная функция для времени
function getTimeAgo(timestamp) {
  const now = new Date();
  const postTime = new Date(timestamp);
  const diffInMinutes = Math.floor((now - postTime) / (1000 * 60));

  if (diffInMinutes < 1) return 'только что';
  if (diffInMinutes < 60) return `${diffInMinutes} мин назад`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} ч назад`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} дн назад`;
  
  return postTime.toLocaleDateString('ru-RU');
}

// Получить ленту постов
router.get('/', async (req, res) => {
  try {
    const posts = getPosts();
    
    const postsWithDetails = posts.map(post => {
      const author = findUser(u => u.id === post.user_id);
      const likesCount = getPostLikes(post.id);
      
      return {
        id: post.id,
        content: post.content,
        created_at: post.created_at,
        author_id: post.user_id,
        author: author?.username || 'Неизвестный',
        author_avatar: author?.avatar || null, // null вместо эмодзи
        likes_count: likesCount,
        comments_count: 0,
        timeAgo: getTimeAgo(post.created_at)
      };
    });

    res.json({
      posts: postsWithDetails
    });

  } catch (error) {
    console.error('Ошибка получения постов:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

// Создать новый пост
router.post('/', authenticateToken, [
  body('content')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Содержимое поста должно быть от 1 до 1000 символов')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Ошибка валидации',
        details: errors.array()
      });
    }

    const { content } = req.body;
    const user = findUser(u => u.id === req.userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'Пользователь не найден'
      });
    }

    // Создаем пост
    const newPost = addPost({
      user_id: req.userId,
      content
    });

    res.status(201).json({
      message: 'Пост создан успешно',
      post: {
        id: newPost.id,
        content: newPost.content,
        created_at: newPost.created_at,
        author: user.username,
        author_id: req.userId,
        author_avatar: user.avatar,
        likes_count: 0,
        comments_count: 0,
        timeAgo: 'только что'
      }
    });

  } catch (error) {
    console.error('Ошибка создания поста:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

// Лайкнуть/убрать лайк с поста
router.post('/:id/like', authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.userId;
    
    // Проверяем существование поста
    const posts = getPosts();
    const post = posts.find(p => p.id === postId);
    if (!post) {
      return res.status(404).json({
        error: 'Пост не найден'
      });
    }

    const result = toggleLike(userId, postId);

    res.json({
      message: result.liked ? 'Лайк добавлен' : 'Лайк убран',
      liked: result.liked,
      likesCount: result.likesCount
    });

  } catch (error) {
    console.error('Ошибка лайка:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

// Удалить пост
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.userId;
    
    const success = deletePost(postId, userId);
    
    if (!success) {
      return res.status(404).json({
        error: 'Пост не найден или нет прав для удаления'
      });
    }

    res.json({
      message: 'Пост удален успешно'
    });

  } catch (error) {
    console.error('Ошибка удаления поста:', error);
    res.status(500).json({
      error: 'Ошибка сервера'
    });
  }
});

export default router;
import multer from 'multer';
import path from 'path';
import fs from 'fs-extra';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Создаем папки для загрузок если их нет
const uploadsDir = path.join(__dirname, '../uploads');
const avatarsDir = path.join(uploadsDir, 'avatars');
const postsDir = path.join(uploadsDir, 'posts');
const messagesDir = path.join(uploadsDir, 'messages');

await fs.ensureDir(avatarsDir);
await fs.ensureDir(postsDir);
await fs.ensureDir(messagesDir);

// Конфигурация хранения
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = uploadsDir;
    
    // Определяем папку в зависимости от типа загрузки
    if (req.route.path.includes('avatar')) {
      uploadPath = avatarsDir;
    } else if (req.route.path.includes('posts')) {
      uploadPath = postsDir;
    } else if (req.route.path.includes('messages')) {
      uploadPath = messagesDir;
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Генерируем уникальное имя файла
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + extension);
  }
});

// Фильтр файлов - только изображения
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Разрешены только изображения (JPEG, JPG, PNG, GIF, WebP)'));
  }
};

// Конфигурация multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB по умолчанию
  },
  fileFilter: fileFilter
});

// Middleware для разных типов загрузок
export const uploadAvatar = upload.single('avatar');
export const uploadPostImage = upload.single('image');
export const uploadMessageImage = upload.single('image');

// Middleware для обработки ошибок загрузки
export const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'Файл слишком большой. Максимальный размер: 10MB'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Неожиданное поле файла'
      });
    }
  }
  
  if (error.message.includes('Разрешены только изображения')) {
    return res.status(400).json({
      error: error.message
    });
  }
  
  next(error);
};

// Функция для получения URL файла
export const getFileUrl = (req, filename, type = 'posts') => {
  if (!filename) return null;
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/${type}/${filename}`;
};

// Функция для удаления файла
export const deleteFile = async (filePath) => {
  try {
    if (filePath && await fs.pathExists(filePath)) {
      await fs.remove(filePath);
      console.log('🗑️ Файл удален:', filePath);
    }
  } catch (error) {
    console.error('❌ Ошибка удаления файла:', error);
  }
};
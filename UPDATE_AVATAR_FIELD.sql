-- Обновление поля avatar для поддержки URL изображений
ALTER TABLE users ALTER COLUMN avatar TYPE VARCHAR(500);

-- Обновляем значения по умолчанию для существующих пользователей
UPDATE users SET avatar = NULL WHERE avatar = '🌟';
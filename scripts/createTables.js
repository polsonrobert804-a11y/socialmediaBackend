import { query, testConnection } from '../config/database.js';

const createTables = async () => {
  try {
    console.log('🚀 Начинаем создание таблиц...');
    
    // Проверяем подключение
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Не удалось подключиться к базе данных');
    }

    // Создаем таблицу пользователей
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        avatar VARCHAR(10) DEFAULT '🌟',
        bio TEXT DEFAULT 'Новая звезда в галактике Stellar',
        followers_count INTEGER DEFAULT 0,
        following_count INTEGER DEFAULT 0,
        posts_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Таблица users создана');

    // Создаем таблицу постов
    await query(`
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        likes_count INTEGER DEFAULT 0,
        comments_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Таблица posts создана');

    // Создаем таблицу лайков
    await query(`
      CREATE TABLE IF NOT EXISTS post_likes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, post_id)
      )
    `);
    console.log('✅ Таблица post_likes создана');

    // Создаем таблицу комментариев
    await query(`
      CREATE TABLE IF NOT EXISTS comments (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Таблица comments создана');

    // Создаем таблицу подписок
    await query(`
      CREATE TABLE IF NOT EXISTS follows (
        id SERIAL PRIMARY KEY,
        follower_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        following_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(follower_id, following_id),
        CHECK (follower_id != following_id)
      )
    `);
    console.log('✅ Таблица follows создана');

    // Создаем таблицу чатов
    await query(`
      CREATE TABLE IF NOT EXISTS chats (
        id SERIAL PRIMARY KEY,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Таблица chats создана');

    // Создаем таблицу участников чатов
    await query(`
      CREATE TABLE IF NOT EXISTS chat_participants (
        id SERIAL PRIMARY KEY,
        chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(chat_id, user_id)
      )
    `);
    console.log('✅ Таблица chat_participants создана');

    // Создаем таблицу сообщений
    await query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        chat_id INTEGER REFERENCES chats(id) ON DELETE CASCADE,
        sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Таблица messages создана');

    // Создаем индексы для оптимизации
    await query(`CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_post_likes_user_post ON post_likes(user_id, post_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_chat_participants_user ON chat_participants(user_id)`);
    console.log('✅ Индексы созданы');

    // Создаем триггеры для обновления счетчиков
    await query(`
      CREATE OR REPLACE FUNCTION update_post_likes_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          UPDATE posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await query(`
      DROP TRIGGER IF EXISTS trigger_update_post_likes_count ON post_likes;
      CREATE TRIGGER trigger_update_post_likes_count
        AFTER INSERT OR DELETE ON post_likes
        FOR EACH ROW EXECUTE FUNCTION update_post_likes_count();
    `);

    await query(`
      CREATE OR REPLACE FUNCTION update_post_comments_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          UPDATE posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await query(`
      DROP TRIGGER IF EXISTS trigger_update_post_comments_count ON comments;
      CREATE TRIGGER trigger_update_post_comments_count
        AFTER INSERT OR DELETE ON comments
        FOR EACH ROW EXECUTE FUNCTION update_post_comments_count();
    `);

    await query(`
      CREATE OR REPLACE FUNCTION update_user_posts_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          UPDATE users SET posts_count = posts_count + 1 WHERE id = NEW.user_id;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          UPDATE users SET posts_count = posts_count - 1 WHERE id = OLD.user_id;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await query(`
      DROP TRIGGER IF EXISTS trigger_update_user_posts_count ON posts;
      CREATE TRIGGER trigger_update_user_posts_count
        AFTER INSERT OR DELETE ON posts
        FOR EACH ROW EXECUTE FUNCTION update_user_posts_count();
    `);

    await query(`
      CREATE OR REPLACE FUNCTION update_follow_counts()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          UPDATE users SET following_count = following_count + 1 WHERE id = NEW.follower_id;
          UPDATE users SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          UPDATE users SET following_count = following_count - 1 WHERE id = OLD.follower_id;
          UPDATE users SET followers_count = followers_count - 1 WHERE id = OLD.following_id;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await query(`
      DROP TRIGGER IF EXISTS trigger_update_follow_counts ON follows;
      CREATE TRIGGER trigger_update_follow_counts
        AFTER INSERT OR DELETE ON follows
        FOR EACH ROW EXECUTE FUNCTION update_follow_counts();
    `);

    console.log('✅ Триггеры созданы');

    console.log('🎉 Все таблицы успешно созданы!');
    console.log('📋 Созданные таблицы:');
    console.log('   - users (пользователи)');
    console.log('   - posts (посты)');
    console.log('   - post_likes (лайки постов)');
    console.log('   - comments (комментарии)');
    console.log('   - follows (подписки)');
    console.log('   - chats (чаты)');
    console.log('   - chat_participants (участники чатов)');
    console.log('   - messages (сообщения)');
    console.log('');
    console.log('🔧 Для запуска выполните: npm run db:create');

  } catch (error) {
    console.error('❌ Ошибка при создании таблиц:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
};

// Запускаем создание таблиц
createTables();
// Создание тестовых пользователей
import bcrypt from 'bcryptjs';
import { query, testConnection } from './config/database.js';

async function createTestUsers() {
  try {
    console.log('🚀 Создаем тестовых пользователей...');
    
    // Проверяем подключение
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Не удалось подключиться к базе данных');
    }

    // Хешируем пароли
    const adminPassword = await bcrypt.hash('admin123', 12);
    const user1Password = await bcrypt.hash('user123', 12);
    const user2Password = await bcrypt.hash('user123', 12);

    // Создаем пользователей
    const users = [
      {
        username: 'admin',
        email: 'admin@example.com',
        password_hash: adminPassword,
        avatar: '👑',
        bio: 'Администратор Stellar'
      },
      {
        username: 'user1',
        email: 'user1@example.com',
        password_hash: user1Password,
        avatar: '🌟',
        bio: 'Первый пользователь'
      },
      {
        username: 'user2',
        email: 'user2@example.com',
        password_hash: user2Password,
        avatar: '⭐',
        bio: 'Второй пользователь'
      }
    ];

    for (const user of users) {
      // Проверяем, существует ли пользователь
      const existing = await query(
        'SELECT id FROM users WHERE email = $1 OR username = $2',
        [user.email, user.username]
      );

      if (existing.rows.length === 0) {
        const result = await query(
          `INSERT INTO users (username, email, password_hash, avatar, bio) 
           VALUES ($1, $2, $3, $4, $5) 
           RETURNING id, username, email`,
          [user.username, user.email, user.password_hash, user.avatar, user.bio]
        );
        
        console.log(`✅ Создан пользователь: ${result.rows[0].username} (ID: ${result.rows[0].id})`);
      } else {
        console.log(`⚠️ Пользователь ${user.username} уже существует`);
      }
    }

    console.log('🎉 Тестовые пользователи готовы!');
    console.log('📋 Данные для входа:');
    console.log('   admin@example.com / admin123');
    console.log('   user1@example.com / user123');
    console.log('   user2@example.com / user123');

  } catch (error) {
    console.error('❌ Ошибка создания пользователей:', error);
  } finally {
    process.exit(0);
  }
}

createTestUsers();
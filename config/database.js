import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Конфигурация подключения к PostgreSQL через DATABASE_URL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // максимальное количество соединений в пуле
  idleTimeoutMillis: 30000, // время ожидания перед закрытием неактивного соединения
  connectionTimeoutMillis: 2000, // время ожидания подключения
});

// Обработка событий пула
pool.on('connect', () => {
  console.log('✅ Подключение к PostgreSQL установлено');
});

pool.on('error', (err) => {
  console.error('❌ Ошибка PostgreSQL:', err);
  process.exit(-1);
});

// Функция для выполнения запросов
export const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log(`🔍 Запрос выполнен за ${duration}ms:`, text.substring(0, 50) + '...');
    return res;
  } catch (error) {
    console.error('❌ Ошибка выполнения запроса:', error);
    throw error;
  }
};

// Функция для получения клиента из пула (для транзакций)
export const getClient = async () => {
  const client = await pool.connect();
  const query = client.query;
  const release = client.release;
  
  // Переопределяем release для логирования
  client.release = () => {
    client.release = release;
    console.log('🔓 Клиент возвращен в пул');
    return release.apply(client);
  };
  
  return client;
};

// Функция для проверки подключения
export const testConnection = async () => {
  try {
    const result = await query('SELECT NOW() as current_time');
    console.log('🕒 Время сервера БД:', result.rows[0].current_time);
    return true;
  } catch (error) {
    console.error('❌ Не удалось подключиться к базе данных:', error);
    return false;
  }
};

export default pool;
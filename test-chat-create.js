// Тестовый скрипт для проверки создания чата
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Сначала логинимся, чтобы получить токен
async function testChatCreate() {
  try {
    console.log('🔍 Тестируем создание чата...');
    
    // 1. Логинимся
    console.log('1. Логинимся...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    const token = loginResponse.data.token;
    console.log('✅ Токен получен:', token.substring(0, 20) + '...');
    
    // 2. Создаем чат
    console.log('2. Создаем чат...');
    const createResponse = await axios.post(`${API_URL}/chats/create`, {
      userId: 2
    }, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Чат создан успешно:', createResponse.data);
    
  } catch (error) {
    console.error('❌ Ошибка:', error.response?.data || error.message);
    console.error('❌ Статус:', error.response?.status);
    console.error('❌ URL:', error.config?.url);
  }
}

testChatCreate();
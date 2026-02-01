import { query } from './config/database.js';
import fs from 'fs';

async function updateSchema() {
  try {
    console.log('🔄 Обновляем схему базы данных...');
    
    // Обновляем поле avatar
    await query('ALTER TABLE users ALTER COLUMN avatar TYPE VARCHAR(500);');
    console.log('✅ Поле avatar обновлено');
    
    // Обновляем значения по умолчанию
    await query("UPDATE users SET avatar = NULL WHERE avatar = '🌟';");
    console.log('✅ Значения по умолчанию обновлены');
    
    console.log('🎉 Схема базы данных обновлена успешно!');
  } catch (error) {
    console.error('❌ Ошибка обновления схемы:', error);
  }
  process.exit(0);
}

updateSchema();
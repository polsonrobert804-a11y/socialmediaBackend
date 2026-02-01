import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '../data');

// Утилиты для работы с JSON файлами
export const readJSON = (filename) => {
  try {
    const filePath = path.join(dataDir, filename);
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Ошибка чтения ${filename}:`, error);
    return [];
  }
};

export const writeJSON = (filename, data) => {
  try {
    const filePath = path.join(dataDir, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Ошибка записи ${filename}:`, error);
    return false;
  }
};

// Генерация ID
export const generateId = () => {
  return Date.now() + Math.random().toString(36).substr(2, 9);
};

// Пользователи
export const getUsers = () => readJSON('users.json');
export const saveUsers = (users) => writeJSON('users.json', users);

export const findUser = (predicate) => {
  const users = getUsers();
  return users.find(predicate);
};

export const addUser = (user) => {
  const users = getUsers();
  const newUser = { ...user, id: generateId(), created_at: new Date().toISOString() };
  users.push(newUser);
  saveUsers(users);
  return newUser;
};

export const updateUser = (id, updates) => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === id);
  if (index !== -1) {
    users[index] = { ...users[index], ...updates, updated_at: new Date().toISOString() };
    saveUsers(users);
    return users[index];
  }
  return null;
};

// Посты
export const getPosts = () => readJSON('posts.json');
export const savePosts = (posts) => writeJSON('posts.json', posts);

export const addPost = (post) => {
  const posts = getPosts();
  const newPost = { ...post, id: generateId(), created_at: new Date().toISOString() };
  posts.unshift(newPost);
  savePosts(posts);
  return newPost;
};

export const deletePost = (id, userId) => {
  const posts = getPosts();
  const index = posts.findIndex(p => p.id === id && p.user_id === userId);
  if (index !== -1) {
    posts.splice(index, 1);
    savePosts(posts);
    return true;
  }
  return false;
};

// Лайки
export const getLikes = () => readJSON('likes.json');
export const saveLikes = (likes) => writeJSON('likes.json', likes);

export const toggleLike = (userId, postId) => {
  const likes = getLikes();
  const existingIndex = likes.findIndex(l => l.user_id === userId && l.post_id === postId);
  
  if (existingIndex !== -1) {
    likes.splice(existingIndex, 1);
    saveLikes(likes);
    return { liked: false, likesCount: likes.filter(l => l.post_id === postId).length };
  } else {
    likes.push({ id: generateId(), user_id: userId, post_id: postId, created_at: new Date().toISOString() });
    saveLikes(likes);
    return { liked: true, likesCount: likes.filter(l => l.post_id === postId).length };
  }
};

export const getPostLikes = (postId) => {
  const likes = getLikes();
  return likes.filter(l => l.post_id === postId).length;
};

// Сообщения
export const getMessages = () => readJSON('messages.json');
export const saveMessages = (messages) => writeJSON('messages.json', messages);

export const addMessage = (message) => {
  const messages = getMessages();
  const newMessage = { ...message, id: generateId(), created_at: new Date().toISOString() };
  messages.push(newMessage);
  saveMessages(messages);
  return newMessage;
};

export const getGlobalMessages = () => {
  const messages = getMessages();
  return messages.filter(m => m.chat_id === 'global').slice(-50);
};
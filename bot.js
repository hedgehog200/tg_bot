// bot.js
require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const fs = require('fs');

// Импорт функций базы данных
const {
  saveUser,
  saveFeedback,
  getUserInfo,
  getTotalUsers,
  getRecentUsers,
  getRecentFeedback,
  getAllUserIds,
  exportUsersToCSV,
  backupDatabase
} = require('./db');

// Проверка токена
const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error('❌ ОШИБКА: BOT_TOKEN не задан в файле .env');
  console.error('Создайте файл .env с содержимым:');
  console.error('BOT_TOKEN=ваш_токен_от_BotFather');
  process.exit(1);
}

const OWNER_ID = 5253359276;

// Создание бота
const bot = new Telegraf(BOT_TOKEN);

// Простая сессия в памяти (без external зависимостей)
const sessions = {};
bot.use((ctx, next) => {
  if (ctx.from?.id) {
    ctx.session = sessions[ctx.from.id] = sessions[ctx.from.id] || {};
  }
  return next();
});

// Меню для обычных пользователей
const userMenu = Markup.keyboard([
  ['ℹ️ Информация', '📨 Отзыв']
]).resize().oneTime();

// Меню для администраторов
const adminMenu = Markup.keyboard([
  ['ℹ️ Информация', '📨 Отзыв'],
  ['📊 Статистика']
]).resize().oneTime();

// Команда /start
bot.start((ctx) => {
  const userId = ctx.from?.id;
  if (!userId) return;
  
  saveUser(ctx.from);
  
  const name = ctx.from.first_name || 'Пользователь';
  const menuToUse = isOwner(ctx) ? adminMenu : userMenu;
  
  ctx.reply(
    `👋 Привет, ${name}!\n\nЯ - продвинутый бот для аналитики и управления.\n\nВыберите действие из меню ниже или используйте команды:\n/help - справка\n/info - информация о вас`,
    menuToUse
  );
});

// Команда /help
bot.help((ctx) => {
  let helpText = `ℹ️ <b>Справка по командам</b>\n\n`;
  helpText += `/start - начать работу с ботом\n`;
  helpText += `/help - показать эту справку\n`;
  helpText += `/info - получить информацию о вашем аккаунте\n`;
  helpText += `/feedback - отправить отзыв или предложение\n`;
  
  if (isOwner(ctx)) {
    helpText += `\n🛠 <b>Админ-команды</b>\n`;
    helpText += `/stats - общая статистика\n`;
    helpText += `/users - последние пользователи\n`;
    helpText += `/logs - последние отзывы\n`;
    helpText += `/export - экспорт пользователей в CSV\n`;
    helpText += `/backup - создать бэкап базы\n`;
    helpText += `/broadcast - рассылка сообщения всем пользователям`;
  }
  
  ctx.reply(helpText, { parse_mode: 'HTML' });
});

// Функция для обработки /info
async function handleInfo(ctx) {
  const userId = ctx.from?.id;
  if (!userId) return;
  
  const user = getUserInfo(userId);
  if (!user) {
    return ctx.reply('❌ Сначала напишите /start для регистрации');
  }
  
  let infoText = `👤 <b>Ваша информация</b>\n\n`;
  infoText += `🆔 ID: <code>${user.id}</code>\n`;
  infoText += `📛 Имя: ${user.first_name || '—'}\n`;
  infoText += `🔖 Username: ${user.username ? `@${user.username}` : '—'}\n`;
  infoText += `🕒 Зарегистрирован: ${new Date(user.created_at).toLocaleString('ru-RU')}`;
  
  return ctx.reply(infoText, { parse_mode: 'HTML' });
}

// Регистрация команды
bot.command('info', handleInfo);

bot.hears('ℹ️ Информация', (ctx) => {
  if (!ctx.from?.id) return;
  
  const user = getUserInfo(ctx.from.id);
  if (!user) {
    return ctx.reply('❌ Сначала напишите /start для регистрации');
  }
  
  let infoText = `👤 <b>Ваша информация</b>\n\n`;
  infoText += `🆔 ID: <code>${user.id}</code>\n`;
  infoText += `📛 Имя: ${user.first_name || '—'}\n`;
  infoText += `🔖 Username: ${user.username ? `@${user.username}` : '—'}\n`;
  infoText += `🕒 Зарегистрирован: ${new Date(user.created_at).toLocaleString('ru-RU')}`;
  
  ctx.reply(infoText, { parse_mode: 'HTML' });
});

// Кнопка "📨 Отзыв" - ВЫЗЫВАЕМ ЛОГИКУ НАПРЯМУЮ
bot.hears('📨 Отзыв', (ctx) => {
  const userId = ctx.from?.id;
  if (!userId) return;
  
  ctx.session.awaitingFeedback = true;
  ctx.reply('📝 Пожалуйста, напишите ваш отзыв или предложение:');
});

// Кнопка "📊 Статистика" - ВЫЗЫВАЕМ ЛОГИКУ АДМИНА НАПРЯМУЮ
bot.hears('📊 Статистика', (ctx) => {
  if (!isOwner(ctx)) return;
  
  const totalUsers = getTotalUsers();
  ctx.reply(`📊 <b>Статистика бота</b>\n\n👥 Всего пользователей: ${totalUsers}`, {
    parse_mode: 'HTML'
  });
});


// === АДМИНСКИЕ КОМАНДЫ ===
function isOwner(ctx) {
  return ctx.from?.id === OWNER_ID;
}

// Команда /stats
bot.hears('📊 Статистика', (ctx) => {
  if (isOwner(ctx)) {
    bot.handleUpdate({ message: { text: '/stats', chat: ctx.chat, from: ctx.from, date: Date.now() }, update_id: Date.now() }, ctx);
  } else {
    ctx.reply('🚫 Эта функция доступна только администратору.');
  }
});

// Кнопка "📊 Статистика" (для админа)
bot.hears('📊 Статистика', (ctx) => {
  if (isOwner(ctx)) {
    ctx.reply('/stats');
  } else {
    ctx.reply('🚫 Эта функция доступна только администратору.');
  }
});

// Команда /users
bot.command('users', (ctx) => {
  if (!isOwner(ctx)) return;
  
  const users = getRecentUsers(10);
  if (users.length === 0) return ctx.reply('👥 Пользователи не найдены.');
  
  let message = `📋 <b>Последние ${users.length} пользователей:</b>\n\n`;
  users.forEach((user, index) => {
    const name = user.first_name || '—';
    const username = user.username ? `@${user.username}` : '—';
    message += `${index + 1}. ${name} (${username}) - ID: <code>${user.id}</code>\n`;
  });
  
  ctx.reply(message, { parse_mode: 'HTML' });
});

// Команда /logs
bot.command('logs', (ctx) => {
  if (!isOwner(ctx)) return;
  
  const logs = getRecentFeedback(10);
  if (logs.length === 0) return ctx.reply('📝 Отзывы не найдены.');
  
  let message = `🗒️ <b>Последние ${logs.length} отзывов:</b>\n\n`;
  logs.forEach((log, index) => {
    const name = log.first_name || log.username || 'Аноним';
    message += `${index + 1}. <b>${name}:</b>\n${log.message}\n\n`;
  });
  
  ctx.reply(message, { parse_mode: 'HTML' });
});

// Команда /export
bot.command('export', (ctx) => {
  if (!isOwner(ctx)) return;
  
  try {
    const csv = exportUsersToCSV();
    const filePath = './users_export.csv';
    fs.writeFileSync(filePath, csv);
    
    ctx.replyWithDocument(
      { source: fs.readFileSync(filePath), filename: 'users_export.csv' },
      { caption: '📊 Экспорт пользователей в формате CSV' }
    );
    
    // Удаляем временный файл после отправки
    setTimeout(() => fs.unlinkSync(filePath), 5000);
  } catch (error) {
    console.error('Ошибка экспорта:', error);
    ctx.reply('❌ Ошибка при создании экспорта. Попробуйте позже.');
  }
});

// Команда /backup
bot.command('backup', (ctx) => {
  if (!isOwner(ctx)) return;
  
  try {
    const backupPath = backupDatabase();
    ctx.reply(`✅ Бэкап базы создан:\n\`${backupPath}\``, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Ошибка бэкапа:', error);
    ctx.reply('❌ Ошибка при создании бэкапа.');
  }
});

// Команда /broadcast
bot.command('broadcast', (ctx) => {
  if (!isOwner(ctx)) return;
  
  ctx.session.awaitingBroadcast = true;
  ctx.reply('📣 Введите сообщение для рассылки всем пользователям:');
});

// Запуск бота
bot.launch().then(() => {
  console.log('✅ Бот успешно запущен!');
  console.log('⚙️ Для настройки админки замените OWNER_ID в bot.js на ваш Telegram ID');
  console.log('💡 Узнайте ваш ID с помощью бота @userinfobot в Telegram');
  
  // Автоматический бэкап раз в сутки
  setInterval(() => {
    try {
      backupDatabase();
      console.log('🔃 Автоматический бэкап выполнен');
    } catch (error) {
      console.error('Ошибка автоматического бэкапа:', error);
    }
  }, 24 * 60 * 60 * 1000); // 24 часа
});

// === ЭТО ДОЛЖНО БЫТЬ В САМОМ КОНЦЕ ФАЙЛА ===
bot.on('text', async (ctx) => {
  const userId = ctx.from?.id;
  if (!userId) return;
  
  // Если ожидаем отзыв
  if (ctx.session.awaitingFeedback) {
    saveFeedback(userId, ctx.message.text);
    ctx.session.awaitingFeedback = false;
    await ctx.reply('✅ Спасибо за ваш отзыв! Он сохранён.');
    return;
  }
  
  // Если ожидаем сообщение для рассылки
  if (ctx.session.awaitingBroadcast && isOwner(ctx)) {
    const message = ctx.message.text;
    const userIds = getAllUserIds();
    let successCount = 0;
    
    for (const id of userIds) {
      try {
        await bot.telegram.sendMessage(id, `📢 <b>Рассылка от администратора:</b>\n\n${message}`, {
          parse_mode: 'HTML'
        });
        successCount++;
      } catch (error) {
        console.log(`Не удалось отправить сообщение пользователю ${id}:`, error.message);
      }
    }
    
    ctx.session.awaitingBroadcast = false;
    return ctx.reply(`✅ Рассылка отправлена ${successCount} из ${userIds.length} пользователей.`);
  }
  
  // Обычное сообщение - предлагаем команды
  ctx.reply('❓ Неизвестная команда. Используйте /help для просмотра доступных команд.');
});

// Обработка завершения работы
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

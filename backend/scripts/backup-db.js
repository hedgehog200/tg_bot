#!/usr/bin/env node
/**
 * Скрипт для резервного копирования базы данных SQLite
 * 
 * Использование:
 *   node backup-db.js                    # Создать бэкап с автоматическим именем
 *   node backup-db.js my-backup.db       # Создать бэкап с указанным именем
 * 
 * Можно настроить автоматический запуск через cron:
 *   # Ежедневно в 2:00
 *   0 2 * * * cd /path/to/backend && node backup-db.js
 * 
 *   # Каждые 6 часов
 *   0 */6 * * * cd /path/to/backend && node backup-db.js
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');

// Конфигурация
const DB_PATH = path.join(__dirname, '..', 'kanban.db');
const BACKUP_DIR = path.join(__dirname, '..', 'backups');

// Создаем директорию для бэкапов если не существует
if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    logger.info('Создана директория для бэкапов', { backupDir: BACKUP_DIR });
}

/**
 * Получить имя файла бэкапа
 */
function getBackupFileName(customName = null) {
    if (customName) {
        return customName.endsWith('.db') ? customName : `${customName}.db`;
    }
    
    const timestamp = new Date().toISOString()
        .replace(/[:.]/g, '-')
        .replace('T', '_')
        .split('.')[0]; // Убираем миллисекунды
    
    return `kanban_backup_${timestamp}.db`;
}

/**
 * Удалить старые бэкапы (оставляем только последние N)
 */
function cleanupOldBackups(maxBackups = 30) {
    try {
        const files = fs.readdirSync(BACKUP_DIR)
            .filter(file => file.startsWith('kanban_backup_') && file.endsWith('.db'))
            .map(file => ({
                name: file,
                path: path.join(BACKUP_DIR, file),
                time: fs.statSync(path.join(BACKUP_DIR, file)).mtime
            }))
            .sort((a, b) => b.time - a.time); // Сортируем по дате (новые первыми)

        // Удаляем старые бэкапы
        if (files.length > maxBackups) {
            const toDelete = files.slice(maxBackups);
            let deletedCount = 0;
            
            toDelete.forEach(file => {
                try {
                    fs.unlinkSync(file.path);
                    deletedCount++;
                    logger.debug('Удален старый бэкап', { file: file.name });
                } catch (error) {
                    logger.error('Ошибка при удалении старого бэкапа', error, { file: file.name });
                }
            });
            
            if (deletedCount > 0) {
                logger.info(`Удалено старых бэкапов: ${deletedCount}`, { 
                    total: files.length,
                    kept: maxBackups 
                });
            }
        }
    } catch (error) {
        logger.error('Ошибка при очистке старых бэкапов', error);
    }
}

/**
 * Создать резервную копию базы данных
 */
function createBackup(backupFileName = null) {
    try {
        // Проверяем существование исходной БД
        if (!fs.existsSync(DB_PATH)) {
            logger.error('Исходная база данных не найдена', null, { dbPath: DB_PATH });
            process.exit(1);
        }

        const backupFileNameFinal = getBackupFileName(backupFileName);
        const backupPath = path.join(BACKUP_DIR, backupFileNameFinal);

        // Получаем статистику исходной БД
        const dbStats = fs.statSync(DB_PATH);
        const dbSize = (dbStats.size / 1024 / 1024).toFixed(2); // MB

        logger.info('Начало создания бэкапа', {
            source: DB_PATH,
            destination: backupPath,
            size: `${dbSize} MB`
        });

        // Копируем файл
        fs.copyFileSync(DB_PATH, backupPath);

        // Проверяем, что копирование прошло успешно
        const backupStats = fs.statSync(backupPath);
        if (backupStats.size !== dbStats.size) {
            logger.error('Размеры файлов не совпадают! Бэкап может быть поврежден', null, {
                sourceSize: dbStats.size,
                backupSize: backupStats.size
            });
            fs.unlinkSync(backupPath); // Удаляем поврежденный бэкап
            process.exit(1);
        }

        const backupSize = (backupStats.size / 1024 / 1024).toFixed(2); // MB
        
        logger.success('Бэкап успешно создан', {
            backupFile: backupFileNameFinal,
            size: `${backupSize} MB`,
            path: backupPath
        });

        // Очищаем старые бэкапы
        cleanupOldBackups(parseInt(process.env.MAX_BACKUPS || '30'));

        return backupPath;
    } catch (error) {
        logger.error('Ошибка при создании бэкапа', error, { dbPath: DB_PATH });
        process.exit(1);
    }
}

// Запуск скрипта
if (require.main === module) {
    const customName = process.argv[2];
    logger.info('Запуск скрипта резервного копирования', {
        dbPath: DB_PATH,
        backupDir: BACKUP_DIR,
        customName: customName || 'auto'
    });

    createBackup(customName);
    
    logger.info('Скрипт резервного копирования завершен');
}

module.exports = { createBackup, cleanupOldBackups };


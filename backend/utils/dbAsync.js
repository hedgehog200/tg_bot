/**
 * Промис-обертка для sqlite3 для использования async/await
 * Преобразует callback-based API в Promise-based
 */

const util = require('util');
const db = require('../config/database');

/**
 * Промис-версии методов базы данных
 */
const dbAsync = {
    /**
     * Выполнить запрос и получить одну строку
     * @param {string} sql - SQL запрос
     * @param {Array} params - Параметры запроса
     * @returns {Promise<Object|null>}
     */
    get: util.promisify(db.get.bind(db)),
    
    /**
     * Выполнить запрос и получить все строки
     * @param {string} sql - SQL запрос
     * @param {Array} params - Параметры запроса
     * @returns {Promise<Array>}
     */
    all: util.promisify(db.all.bind(db)),
    
    /**
     * Выполнить запрос (INSERT, UPDATE, DELETE)
     * @param {string} sql - SQL запрос
     * @param {Array} params - Параметры запроса
     * @returns {Promise<{lastID: number, changes: number}>}
     */
    run: function(sql, params = []) {
        return new Promise((resolve, reject) => {
            db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({
                        lastID: this.lastID,
                        changes: this.changes
                    });
                }
            });
        });
    }
};

module.exports = dbAsync;


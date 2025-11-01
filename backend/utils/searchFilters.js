/**
 * Утилиты для поиска и фильтрации
 */

/**
 * Построение SQL запроса с фильтрами для клиентов
 * @param {Object} filters - Объект с фильтрами
 * @param {string} filters.search - Поисковый запрос (имя, email, компания)
 * @param {number} filters.limit - Лимит записей
 * @param {number} filters.offset - Смещение для пагинации
 * @param {string} filters.sortBy - Поле для сортировки (name, created_at, email)
 * @param {string} filters.sortOrder - Порядок сортировки (ASC, DESC)
 * @returns {Object} - { query, params }
 */
function buildClientSearchQuery(filters = {}) {
    const {
        search = '',
        limit = null,
        offset = 0,
        sortBy = 'created_at',
        sortOrder = 'DESC'
    } = filters;

    let query = "SELECT * FROM clients WHERE user_id = ?";
    const params = [];

    // Добавляем поиск
    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (name LIKE ? OR email LIKE ? OR company LIKE ?)";
        params.push(searchTerm, searchTerm, searchTerm);
    }

    // Валидация sortBy для безопасности
    const allowedSortFields = ['name', 'created_at', 'email', 'company'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${safeSortBy} ${safeSortOrder}`;

    // Добавляем лимит и offset
    if (limit !== null && limit > 0) {
        query += " LIMIT ?";
        params.push(parseInt(limit));
        
        if (offset > 0) {
            query += " OFFSET ?";
            params.push(parseInt(offset));
        }
    }

    return { query, params };
}

/**
 * Построение SQL запроса с фильтрами для сделок
 * @param {Object} filters - Объект с фильтрами
 * @param {string} filters.search - Поисковый запрос (название, описание)
 * @param {number} filters.column_id - Фильтр по колонке (стадии)
 * @param {number} filters.client_id - Фильтр по клиенту
 * @param {number} filters.limit - Лимит записей
 * @param {number} filters.offset - Смещение для пагинации
 * @param {string} filters.sortBy - Поле для сортировки
 * @param {string} filters.sortOrder - Порядок сортировки
 * @returns {Object} - { query, params }
 */
function buildTicketSearchQuery(filters = {}, userId) {
    const {
        search = '',
        column_id = null,
        client_id = null,
        limit = null,
        offset = 0,
        sortBy = 'column_id',
        sortOrder = 'ASC'
    } = filters;

    // Оптимизированный запрос: выбираем только нужные поля вместо t.*
    // Используем подзапросы для column_name только когда нужно, чтобы уменьшить JOIN
    let query = `SELECT t.id, t.title, t.description, t.amount, t.column_id, 
                        t.client_id, t.position, t.created_at, t.user_id, t.project_id,
                        c.name as column_name, 
                        cl.name as client_name, cl.email as client_email, cl.company as client_company,
                        p.name as project_name, p.id as project_id
                 FROM tickets t 
                 INNER JOIN columns c ON t.column_id = c.id 
                 LEFT JOIN clients cl ON t.client_id = cl.id
                 LEFT JOIN projects p ON t.project_id = p.id
                 WHERE t.user_id = ?`;
    const params = [userId];

    // Поиск по названию или описанию
    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (t.title LIKE ? OR t.description LIKE ?)";
        params.push(searchTerm, searchTerm);
    }

    // Фильтр по колонке
    if (column_id !== null && !isNaN(column_id)) {
        query += " AND t.column_id = ?";
        params.push(parseInt(column_id));
    }

    // Фильтр по клиенту
    if (client_id !== null && !isNaN(client_id)) {
        query += " AND t.client_id = ?";
        params.push(parseInt(client_id));
    }

    // Валидация sortBy
    const allowedSortFields = ['title', 'created_at', 'amount', 'column_id', 'position'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'column_id';
    const safeSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY t.${safeSortBy} ${safeSortOrder}`;

    // Добавляем лимит и offset
    if (limit !== null && limit > 0) {
        query += " LIMIT ?";
        params.push(parseInt(limit));
        
        if (offset > 0) {
            query += " OFFSET ?";
            params.push(parseInt(offset));
        }
    }

    return { query, params };
}

/**
 * Получить общее количество записей для клиентов
 */
function getClientsCountQuery(filters = {}) {
    const { search = '' } = filters;
    
    let query = "SELECT COUNT(*) as count FROM clients WHERE user_id = ?";
    const params = [];

    // Поиск должен быть добавлен после user_id, но user_id передается отдельно
    // Поэтому возвращаем только часть WHERE для поиска
    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (name LIKE ? OR email LIKE ? OR company LIKE ?)";
        params.push(searchTerm, searchTerm, searchTerm);
    }

    return { query, params };
}

/**
 * Получить общее количество записей для сделок
 */
function getTicketsCountQuery(filters = {}, userId) {
    const { search = '', column_id = null, client_id = null } = filters;
    
    let query = "SELECT COUNT(*) as count FROM tickets WHERE user_id = ?";
    const params = [userId];

    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (title LIKE ? OR description LIKE ?)";
        params.push(searchTerm, searchTerm);
    }

    if (column_id !== null && !isNaN(column_id)) {
        query += " AND column_id = ?";
        params.push(parseInt(column_id));
    }

    if (client_id !== null && !isNaN(client_id)) {
        query += " AND client_id = ?";
        params.push(parseInt(client_id));
    }

    return { query, params };
}

module.exports = {
    buildClientSearchQuery,
    buildTicketSearchQuery,
    getClientsCountQuery,
    getTicketsCountQuery
};


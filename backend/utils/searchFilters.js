// Поиск и фильтрация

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

    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (name LIKE ? OR email LIKE ? OR company LIKE ?)";
        params.push(searchTerm, searchTerm, searchTerm);
    }

    const allowedSortFields = ['name', 'created_at', 'email', 'company'];
    const normalizedSortBy = String(sortBy).toLowerCase().trim();
    const safeSortBy = allowedSortFields.includes(normalizedSortBy) && /^[a-z_]+$/.test(normalizedSortBy)
        ? normalizedSortBy
        : 'created_at';
    const safeSortOrder = /^(ASC|DESC)$/i.test(String(sortOrder).trim())
        ? String(sortOrder).trim().toUpperCase()
        : 'DESC';

    query += ` ORDER BY ${safeSortBy} ${safeSortOrder}`;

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

    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (t.title LIKE ? OR t.description LIKE ?)";
        params.push(searchTerm, searchTerm);
    }

    if (column_id !== null && !isNaN(column_id)) {
        query += " AND t.column_id = ?";
        params.push(parseInt(column_id));
    }

    if (client_id !== null && !isNaN(client_id)) {
        query += " AND t.client_id = ?";
        params.push(parseInt(client_id));
    }

    const allowedSortFields = ['title', 'created_at', 'amount', 'column_id', 'position'];
    const normalizedSortBy = String(sortBy).toLowerCase().trim();
    const safeSortBy = allowedSortFields.includes(normalizedSortBy) && /^[a-z_]+$/.test(normalizedSortBy)
        ? normalizedSortBy
        : 'column_id';
    const safeSortOrder = /^(ASC|DESC)$/i.test(String(sortOrder).trim())
        ? String(sortOrder).trim().toUpperCase()
        : 'ASC';

    query += ` ORDER BY t.${safeSortBy} ${safeSortOrder}`;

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

function getClientsCountQuery(filters = {}) {
    const { search = '' } = filters;
    
    let query = "SELECT COUNT(*) as count FROM clients WHERE user_id = ?";
    const params = [];

    if (search && search.trim()) {
        const searchTerm = `%${search.trim()}%`;
        query += " AND (name LIKE ? OR email LIKE ? OR company LIKE ?)";
        params.push(searchTerm, searchTerm, searchTerm);
    }

    return { query, params };
}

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


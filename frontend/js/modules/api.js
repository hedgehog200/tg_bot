import { CONFIG } from '../core/config.js';
import { unescapeHtml } from '../utils/html-unescape.js';
import { logger } from '../utils/logger.js';

export class ApiModule {
    constructor(authModule) {
        this.auth = authModule;
        this.apiUrl = CONFIG.apiUrl;
        this.cache = new Map();
    }

    // Базовые методы запросов


    async cachedApiRequest(endpoint, options = {}) {
        const cacheKey = `${endpoint}-${JSON.stringify(options)}`;
        const cacheTime = CONFIG.cacheTime;
        
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < cacheTime) {
                logger.debug('Используем кешированные данные', { endpoint });
                return cached.response.clone();
            }
        }

        const response = await fetch(`${this.apiUrl}${endpoint}`, {
            headers: this.auth.getAuthHeaders(),
            ...options
        });

        if (response.ok) {
            this.cache.set(cacheKey, {
                response: response.clone(),
                timestamp: Date.now()
            });
        }

        return response;
    }

    
    async apiRequest(endpoint, options = {}) {
        const response = await fetch(`${this.apiUrl}${endpoint}`, {
            headers: this.auth.getAuthHeaders(),
            ...options
        });
        return response;
    }

    //  Загрузка данных 

    
    async loadAppData() {
        try {
            logger.debug('Загрузка данных приложения');
            
            const [tasks, columns, clients] = await Promise.all([
                this.loadTasks(),
                this.loadColumns(),
                this.loadClients()
            ]);

            logger.success('Данные загружены', {
                tasks: tasks.length,
                columns: columns.length,
                clients: clients.length
            });

            return { tasks, columns, clients };
        } catch (error) {
            logger.error('Ошибка загрузки данных', error);
            throw error;
        }
    }

    
    async loadTasks() {
        try {
            const response = await this.cachedApiRequest('/tickets');
            if (!response.ok) {
                const errorText = await response.text();
                logger.error('Ошибка API при загрузке задач', null, { status: response.status, errorText });
                throw new Error('Ошибка загрузки задач');
            }
            
            const result = await response.json();
            const tasks = result.data || result; 
            logger.debug('Задач загружено', { count: tasks.length });
            return Array.isArray(tasks) ? tasks : [];
        } catch (error) {
            logger.error('Ошибка загрузки задач', error);
            return [];
        }
    }

    
    async loadColumns() {
        try {
            const response = await this.cachedApiRequest('/columns');
            if (!response.ok) throw new Error('Ошибка загрузки колонок');
            
            const columns = await response.json();
            logger.debug('Колонок загружено', { count: columns.length });
            return columns;
        } catch (error) {
            logger.error('Ошибка загрузки колонок', error);
            return [];
        }
    }

    
    async loadClients() {
        try {
            const response = await this.cachedApiRequest('/clients');
            if (!response.ok) {
                const errorText = await response.text();
                logger.error('Ошибка API при загрузке клиентов', null, { status: response.status, errorText });
                throw new Error('Ошибка загрузки клиентов');
            }
            
            const result = await response.json();
            const clients = result.data || result; 
            logger.debug('Клиентов загружено', { count: clients.length });
            const decodedClients = Array.isArray(clients) ? clients.map(client => ({
                ...client,
                name: unescapeHtml(client.name || ''),
                company: unescapeHtml(client.company || '')
            })) : [];
            return decodedClients;
        } catch (error) {
            logger.error('Ошибка загрузки клиентов', error);
            return [];
        }
    }

    // Задачи 

    
    async createTask(taskData) {
        const response = await this.apiRequest('/tickets', {
            method: 'POST',
            body: JSON.stringify(taskData)
        });
        
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            logger.error('Ошибка создания задачи', null, errorData);
            const error = new Error(errorData.error || `HTTP ${response.status}`);
            error.errors = errorData.errors || [];
            error.response = response;
            throw error;
        }
        
        const task = await response.json();
        
        this.clearCache();
        return task;
    }

    
    async updateTask(taskId, taskData) {
        const response = await this.apiRequest(`/tickets/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify(taskData)
        });
        const task = await response.json();
        this.clearCache();
        return task;
    }

    async deleteTask(taskId) {
        const response = await this.apiRequest(`/tickets/${taskId}`, {
            method: 'DELETE'
        });
        return response.json();
    }

    async moveTask(taskId, columnId, position) {
        const response = await this.apiRequest(`/tickets/${taskId}/move`, {
            method: 'PATCH',
            body: JSON.stringify({ column_id: columnId, position })
        });
        return response.json();
    }

    //  Клиенты 

    async createClient(clientData) {
        const response = await this.apiRequest('/clients', {
            method: 'POST',
            body: JSON.stringify(clientData)
        });
        const client = await response.json();

        return {
            ...client,
            name: unescapeHtml(client.name || ''),
            company: unescapeHtml(client.company || '')
        };
    }

    async updateClient(clientId, clientData) {
        const response = await this.apiRequest(`/clients/${clientId}`, {
            method: 'PUT',
            body: JSON.stringify(clientData)
        });
        const client = await response.json();
        return {
            ...client,
            name: unescapeHtml(client.name || ''),
            company: unescapeHtml(client.company || '')
        };
    }


    async deleteClient(clientId) {
        const response = await this.apiRequest(`/clients/${clientId}`, {
            method: 'DELETE'
        });
        return response.json();
    }

    //  Колонки 

    async createColumn(columnData) {
        const response = await this.apiRequest('/columns', {
            method: 'POST',
            body: JSON.stringify(columnData)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            const error = new Error(errorData.error || `Ошибка ${response.status}`);
            error.response = response;
            throw error;
        }
        
        return response.json();
    }

    async updateColumn(columnId, columnData) {
        const response = await this.apiRequest(`/columns/${columnId}`, {
            method: 'PUT',
            body: JSON.stringify(columnData)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            const error = new Error(errorData.error || `Ошибка ${response.status}`);
            error.response = response;
            throw error;
        }
        
        return response.json();
    }

    async deleteColumn(columnId) {
        const response = await this.apiRequest(`/columns/${columnId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            const error = new Error(errorData.error || `Ошибка ${response.status}`);
            error.response = response;
            throw error;
        }
        
        return response.json();
    }

    //  Проекты 

    async loadProjects() {
        try {
            const response = await this.cachedApiRequest('/projects');
            if (!response.ok) {
                const errorText = await response.text();
                logger.error('Ошибка API при загрузке проектов', null, { status: response.status, errorText });
                throw new Error('Ошибка загрузки проектов');
            }
            
            const result = await response.json();
            const projects = result.data || result;
            logger.debug('Проектов загружено', { count: projects.length });
            return Array.isArray(projects) ? projects : [];
        } catch (error) {
            logger.error('Ошибка загрузки проектов', error);
            return [];
        }
    }

    async createProject(projectData) {
        const response = await this.apiRequest('/projects', {
            method: 'POST',
            body: JSON.stringify(projectData)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            logger.error('Ошибка создания проекта', null, errorData);
            const error = new Error(errorData.error || `HTTP ${response.status}`);
            error.errors = errorData.errors || [];
            error.response = response;
            throw error;
        }
        
        const project = await response.json();
        this.clearCache();
        return project;
    }

    async updateProject(projectId, projectData) {
        const response = await this.apiRequest(`/projects/${projectId}`, {
            method: 'PUT',
            body: JSON.stringify(projectData)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            const error = new Error(errorData.error || `HTTP ${response.status}`);
            error.errors = errorData.errors || [];
            error.response = response;
            throw error;
        }
        
        const project = await response.json();
        this.clearCache();
        return project;
    }

    async deleteProject(projectId) {
        const response = await this.apiRequest(`/projects/${projectId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();
        this.clearCache();
        return result;
    }

    //  Дашборд 

    async getDashboardStats() {
        try {
            const response = await this.apiRequest('/dashboard/stats');
            if (!response.ok) {
                throw new Error('Ошибка загрузки статистики');
            }
            return await response.json();
        } catch (error) {
            logger.error('Ошибка загрузки статистики', error);
            throw error;
        }
    }

    async getDashboardMetrics() {
        try {
            const response = await this.apiRequest('/dashboard/metrics');
            if (!response.ok) {
                throw new Error('Ошибка загрузки метрик');
            }
            return await response.json();
        } catch (error) {
            logger.error('Ошибка загрузки метрик', error);
            throw error;
        }
    }

    async getSalesChartData() {
        try {
            const response = await this.apiRequest('/dashboard/charts/sales');
            if (!response.ok) {
                throw new Error('Ошибка загрузки данных графика продаж');
            }
            const result = await response.json();
            return result.data;
        } catch (error) {
            logger.error('Ошибка загрузки данных графика продаж', error);
            throw error;
        }
    }

    async getActivityChartData() {
        try {
            const response = await this.apiRequest('/dashboard/charts/activity');
            if (!response.ok) {
                throw new Error('Ошибка загрузки данных графика активности');
            }
            const result = await response.json();
            return result.data;
        } catch (error) {
            logger.error('Ошибка загрузки данных графика активности', error);
            throw error;
        }
    }

    async exportData(type) {
        try {
            const response = await this.apiRequest('/dashboard/export', {
                method: 'POST',
                body: JSON.stringify({ type })
            });
            if (!response.ok) {
                throw new Error('Ошибка экспорта данных');
            }
            return await response.json();
        } catch (error) {
            logger.error('Ошибка экспорта данных', error);
            throw error;
        }
    }

    //  Утилиты 

    clearCache() {
        this.cache.clear();
        logger.debug('Кеш очищен');
    }
}


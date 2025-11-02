/**
 * Модуль API запросов
 * Управляет всеми запросами к backend
 */

import { CONFIG } from '../core/config.js';
import { unescapeHtml } from '../utils/html-unescape.js';

export class ApiModule {
    constructor(authModule) {
        this.auth = authModule;
        this.apiUrl = CONFIG.apiUrl;
        this.cache = new Map();
    }

    /**
     * Кешированный API запрос
     */
    async cachedApiRequest(endpoint, options = {}) {
        const cacheKey = `${endpoint}-${JSON.stringify(options)}`;
        const cacheTime = CONFIG.cacheTime;
        
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < cacheTime) {
                console.log('📦 Используем кешированные данные:', endpoint);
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

    /**
     * API запрос без кеша
     */
    async apiRequest(endpoint, options = {}) {
        const response = await fetch(`${this.apiUrl}${endpoint}`, {
            headers: this.auth.getAuthHeaders(),
            ...options
        });
        return response;
    }

    /**
     * Загрузка всех данных приложения
     */
    async loadAppData() {
        try {
            console.log('📥 Загрузка данных приложения...');
            
            const [tasks, columns, clients] = await Promise.all([
                this.loadTasks(),
                this.loadColumns(),
                this.loadClients()
            ]);

            console.log('✅ Данные загружены:', {
                tasks: tasks.length,
                columns: columns.length,
                clients: clients.length
            });

            return { tasks, columns, clients };
        } catch (error) {
            console.error('❌ Ошибка загрузки данных:', error);
            throw error;
        }
    }

    /**
     * Загрузка задач
     */
    async loadTasks() {
        try {
            const response = await this.cachedApiRequest('/tickets');
            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Ошибка API при загрузке задач:', response.status, errorText);
                throw new Error('Ошибка загрузки задач');
            }
            
            const result = await response.json();
            // API возвращает объект с data и pagination, извлекаем данные
            const tasks = result.data || result; // Поддержка старого формата (массив) и нового (объект)
            console.log('✅ Задач загружено:', tasks.length);
            return Array.isArray(tasks) ? tasks : [];
        } catch (error) {
            console.error('❌ Ошибка загрузки задач:', error);
            return [];
        }
    }

    /**
     * Загрузка колонок
     */
    async loadColumns() {
        try {
            const response = await this.cachedApiRequest('/columns');
            if (!response.ok) throw new Error('Ошибка загрузки колонок');
            
            const columns = await response.json();
            console.log('✅ Колонок загружено:', columns.length);
            return columns;
        } catch (error) {
            console.error('❌ Ошибка загрузки колонок:', error);
            return [];
        }
    }

    /**
     * Загрузка клиентов
     */
    async loadClients() {
        try {
            const response = await this.cachedApiRequest('/clients');
            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Ошибка API при загрузке клиентов:', response.status, errorText);
                throw new Error('Ошибка загрузки клиентов');
            }
            
            const result = await response.json();
            // API возвращает объект с data и pagination, извлекаем данные
            const clients = result.data || result; // Поддержка старого формата (массив) и нового (объект)
            console.log('✅ Клиентов загружено:', clients.length);
            // Декодируем HTML-сущности в именах и компаниях
            const decodedClients = Array.isArray(clients) ? clients.map(client => ({
                ...client,
                name: unescapeHtml(client.name || ''),
                company: unescapeHtml(client.company || '')
            })) : [];
            return decodedClients;
        } catch (error) {
            console.error('❌ Ошибка загрузки клиентов:', error);
            return [];
        }
    }

    /**
     * Создать задачу
     */
    async createTask(taskData) {
        const response = await this.apiRequest('/tickets', {
            method: 'POST',
            body: JSON.stringify(taskData)
        });
        
        // Проверяем статус ответа
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            console.error('❌ Ошибка создания задачи:', errorData);
            const error = new Error(errorData.error || `HTTP ${response.status}`);
            error.errors = errorData.errors || [];
            error.response = response;
            throw error;
        }
        
        const task = await response.json();
        // Очищаем кеш после создания задачи
        this.clearCache();
        return task;
    }

    /**
     * Обновить задачу
     */
    async updateTask(taskId, taskData) {
        const response = await this.apiRequest(`/tickets/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify(taskData)
        });
        const task = await response.json();
        // Очищаем кеш после обновления задачи
        this.clearCache();
        return task;
    }

    /**
     * Удалить задачу
     */
    async deleteTask(taskId) {
        const response = await this.apiRequest(`/tickets/${taskId}`, {
            method: 'DELETE'
        });
        return response.json();
    }

    /**
     * Переместить задачу
     */
    async moveTask(taskId, columnId, position) {
        const response = await this.apiRequest(`/tickets/${taskId}/move`, {
            method: 'PATCH',
            body: JSON.stringify({ column_id: columnId, position })
        });
        return response.json();
    }

    /**
     * Создать клиента
     */
    async createClient(clientData) {
        const response = await this.apiRequest('/clients', {
            method: 'POST',
            body: JSON.stringify(clientData)
        });
        const client = await response.json();
        // Декодируем HTML-сущности
        return {
            ...client,
            name: unescapeHtml(client.name || ''),
            company: unescapeHtml(client.company || '')
        };
    }

    /**
     * Обновить клиента
     */
    async updateClient(clientId, clientData) {
        const response = await this.apiRequest(`/clients/${clientId}`, {
            method: 'PUT',
            body: JSON.stringify(clientData)
        });
        const client = await response.json();
        // Декодируем HTML-сущности
        return {
            ...client,
            name: unescapeHtml(client.name || ''),
            company: unescapeHtml(client.company || '')
        };
    }

    /**
     * Удалить клиента
     */
    async deleteClient(clientId) {
        const response = await this.apiRequest(`/clients/${clientId}`, {
            method: 'DELETE'
        });
        return response.json();
    }

    /**
     * Создать колонку
     */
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

    /**
     * Обновить колонку
     */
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

    /**
     * Удалить колонку
     */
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

    /**
     * Загрузить проекты
     */
    async loadProjects() {
        try {
            const response = await this.cachedApiRequest('/projects');
            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Ошибка API при загрузке проектов:', response.status, errorText);
                throw new Error('Ошибка загрузки проектов');
            }
            
            const result = await response.json();
            const projects = result.data || result;
            console.log('✅ Проектов загружено:', projects.length);
            return Array.isArray(projects) ? projects : [];
        } catch (error) {
            console.error('❌ Ошибка загрузки проектов:', error);
            return [];
        }
    }

    /**
     * Создать проект
     */
    async createProject(projectData) {
        const response = await this.apiRequest('/projects', {
            method: 'POST',
            body: JSON.stringify(projectData)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
            console.error('❌ Ошибка создания проекта:', errorData);
            const error = new Error(errorData.error || `HTTP ${response.status}`);
            error.errors = errorData.errors || [];
            error.response = response;
            throw error;
        }
        
        const project = await response.json();
        this.clearCache();
        return project;
    }

    /**
     * Обновить проект
     */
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

    /**
     * Удалить проект
     */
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

    /**
     * Очистить кеш
     */
    clearCache() {
        this.cache.clear();
        console.log('🧹 Кеш очищен');
    }
}


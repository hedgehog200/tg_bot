/**
 * Модуль API запросов
 * Управляет всеми запросами к backend
 */

import { CONFIG } from '../core/config.js';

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
            if (!response.ok) throw new Error('Ошибка загрузки задач');
            
            const tasks = await response.json();
            console.log('✅ Задач загружено:', tasks.length);
            return tasks;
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
            if (!response.ok) throw new Error('Ошибка загрузки клиентов');
            
            const clients = await response.json();
            console.log('✅ Клиентов загружено:', clients.length);
            return clients;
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
        return response.json();
    }

    /**
     * Обновить задачу
     */
    async updateTask(taskId, taskData) {
        const response = await this.apiRequest(`/tickets/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify(taskData)
        });
        return response.json();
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
        return response.json();
    }

    /**
     * Обновить клиента
     */
    async updateClient(clientId, clientData) {
        const response = await this.apiRequest(`/clients/${clientId}`, {
            method: 'PUT',
            body: JSON.stringify(clientData)
        });
        return response.json();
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
     * Очистить кеш
     */
    clearCache() {
        this.cache.clear();
        console.log('🧹 Кеш очищен');
    }
}


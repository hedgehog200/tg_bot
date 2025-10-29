/**
 * Модуль управления задачами
 * Управляет CRUD операциями над задачами
 */

import { CONFIG } from '../core/config.js';

export class TasksModule {
    constructor(app, api) {
        this.app = app;
        this.api = api;
        this.tasks = [];
    }

    /**
     * Загрузить задачи
     */
    async loadTasks() {
        try {
            this.tasks = await this.api.loadTasks();
            return this.tasks;
        } catch (error) {
            console.error('❌ Ошибка загрузки задач:', error);
            return [];
        }
    }

    /**
     * Создать задачу
     */
    async createTask(taskData) {
        try {
            // Валидация
            const errors = this.validateTask(taskData);
            if (errors.length > 0) {
                throw new Error(errors.join(', '));
            }

            const newTask = await this.api.createTask(taskData);
            this.tasks.push(newTask);
            
            console.log('✅ Задача создана:', newTask.id);
            return newTask;
        } catch (error) {
            console.error('❌ Ошибка создания задачи:', error);
            throw error;
        }
    }

    /**
     * Обновить задачу
     */
    async updateTask(taskId, taskData) {
        try {
            // Валидация
            const errors = this.validateTask(taskData);
            if (errors.length > 0) {
                throw new Error(errors.join(', '));
            }

            const updatedTask = await this.api.updateTask(taskId, taskData);
            const index = this.tasks.findIndex(t => t.id === taskId);
            if (index !== -1) {
                this.tasks[index] = updatedTask;
            }
            
            console.log('✅ Задача обновлена:', taskId);
            return updatedTask;
        } catch (error) {
            console.error('❌ Ошибка обновления задачи:', error);
            throw error;
        }
    }

    /**
     * Удалить задачу (для внутреннего использования)
     */
    async deleteTaskInternal(taskId) {
        try {
            await this.api.deleteTask(taskId);
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            
            console.log('✅ Задача удалена:', taskId);
            return true;
        } catch (error) {
            console.error('❌ Ошибка удаления задачи:', error);
            throw error;
        }
    }

    /**
     * Переместить задачу
     */
    async moveTask(taskId, columnId, position) {
        try {
            await this.api.moveTask(taskId, columnId, position);
            
            // Обновляем локальное состояние
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                task.column_id = columnId;
                task.position = position;
            }
            
            console.log('✅ Задача перемещена:', taskId);
            return true;
        } catch (error) {
            console.error('❌ Ошибка перемещения задачи:', error);
            throw error;
        }
    }

    /**
     * Получить задачу по ID
     */
    getTaskById(taskId) {
        return this.tasks.find(t => t.id === taskId);
    }

    /**
     * Получить все задачи
     */
    getAllTasks() {
        return this.tasks;
    }

    /**
     * Получить задачи по колонке
     */
    getTasksByColumn(columnId) {
        return this.tasks
            .filter(t => t.column_id === columnId)
            .sort((a, b) => a.position - b.position);
    }
    
    /**
     * Показать модальное окно для создания/редактирования задачи
     */
    showTaskModal(taskId = null, columnId = null) {
        console.log('📝 Показываем модальное окно задачи:', { taskId, columnId });
        
        const modal = document.getElementById('taskModal');
        const form = document.getElementById('taskForm');
        const modalTitle = document.getElementById('modalTitle');
        
        if (!modal || !form) {
            console.error('❌ Модальное окно или форма не найдены');
            return;
        }
        
        // Заполняем заголовок
        if (modalTitle) modalTitle.textContent = taskId ? 'Редактировать задачу' : 'Создать задачу';
        
        // Очищаем форму
        form.reset();
        
        // Заполняем колонки
        this.updateColumnSelect();
        
        // Заполняем клиентов
        this.updateClientSelect();
        
        // Если это редактирование, заполняем форму
        if (taskId) {
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                const titleEl = document.getElementById('taskTitle');
                const descEl = document.getElementById('taskDescription');
                const colEl = document.getElementById('taskColumn');
                const clientEl = document.getElementById('taskClient');
                const amountEl = document.getElementById('taskAmount');
                const idEl = document.getElementById('taskId');
                
                if (titleEl) titleEl.value = task.title || '';
                if (descEl) descEl.value = task.description || '';
                if (colEl) colEl.value = task.column_id || '';
                if (clientEl) clientEl.value = task.client_id || '';
                if (amountEl) amountEl.value = task.amount || 0;
                if (idEl) idEl.value = task.id;
            }
        } else if (columnId) {
            // Если создание новой задачи, устанавливаем колонку
            const colEl = document.getElementById('taskColumn');
            if (colEl) colEl.value = columnId;
        }
        
        // Открываем модальное окно
        modal.classList.add('show');
    }
    
    /**
     * Обновить список колонок в селекте
     */
    updateColumnSelect() {
        const select = document.getElementById('taskColumn');
        if (!select || !this.app.columns) return;
        
        select.innerHTML = '<option value="">-- Выберите колонку --</option>';
        this.app.columns.forEach(column => {
            const option = document.createElement('option');
            option.value = column.id;
            option.textContent = column.name;
            select.appendChild(option);
        });
    }
    
    /**
     * Обновить список клиентов в селекте
     */
    updateClientSelect() {
        const select = document.getElementById('taskClient');
        if (!select || !this.app.clients) return;
        
        select.innerHTML = '<option value="">-- Выберите клиента --</option>';
        this.app.clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = `${client.name}${client.company ? ` (${client.company})` : ''}`;
            select.appendChild(option);
        });
    }
    
    /**
     * Обработка отправки формы задачи
     */
    async handleTaskSubmit(form) {
        try {
            const formData = new FormData(form);
            const taskId = formData.get('id');
            
            const taskData = {
                title: formData.get('title'),
                description: formData.get('description'),
                column_id: parseInt(formData.get('column_id')),
                client_id: formData.get('client_id') || null,
                amount: parseFloat(formData.get('amount')) || 0
            };
            
            if (taskId) {
                await this.updateTask(parseInt(taskId), taskData);
            } else {
                await this.createTask(taskData);
            }
            
            // Закрываем модальное окно
            form.closest('.modal').classList.remove('show');
            
            // Обновляем интерфейс
            this.app.renderColumns();
            
        } catch (error) {
            console.error('❌ Ошибка сохранения задачи:', error);
            alert('Ошибка сохранения задачи: ' + error.message);
        }
    }
    
    /**
     * Удалить задачу (пользовательский вызов)
     */
    async deleteTaskUI(taskId) {
        try {
            await this.deleteTaskInternal(taskId);
            // Обновляем интерфейс
            this.app.renderColumns();
        } catch (error) {
            console.error('❌ Ошибка удаления задачи:', error);
            alert('Ошибка удаления задачи');
        }
    }

    /**
     * Фильтрация задач по клиенту
     */
    filterTasksByClient(clientId) {
        if (!clientId) {
            return this.tasks;
        }
        return this.tasks.filter(task => task.client_id == clientId);
    }

    /**
     * Валидация данных задачи
     */
    validateTask(taskData) {
        const errors = [];

        if (!taskData.title || taskData.title.trim().length === 0) {
            errors.push('Название задачи обязательно');
        }
        
        if (taskData.title && taskData.title.trim().length > CONFIG.maxTitleLength) {
            errors.push(`Название не может превышать ${CONFIG.maxTitleLength} символов`);
        }

        if (taskData.description && taskData.description.length > CONFIG.maxDescriptionLength) {
            errors.push(`Описание не может превышать ${CONFIG.maxDescriptionLength} символов`);
        }

        if (!taskData.column_id) {
            errors.push('Колонка обязательна');
        }

        if (taskData.amount && taskData.amount < 0) {
            errors.push('Сумма не может быть отрицательной');
        }

        return errors;
    }

    /**
     * Получить статистику
     */
    getStats() {
        const totalTasks = this.tasks.length;
        const totalAmount = this.tasks.reduce((sum, task) => sum + (task.amount || 0), 0);
        const completedTasks = this.tasks.filter(t => t.column_name?.includes('Закрыто')).length;
        
        return {
            totalTasks,
            completedTasks,
            totalAmount,
            conversionRate: totalTasks > 0 ? (completedTasks / totalTasks * 100).toFixed(1) : 0
        };
    }
}


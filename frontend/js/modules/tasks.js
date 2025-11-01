/**
 * Модуль управления задачами
 * Управляет CRUD операциями над задачами
 */

import { CONFIG } from '../core/config.js';
import { initAllCustomSelects } from '../utils/custom-select.js';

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
            console.log('✅ Задача создана с сервера:', {
                id: newTask.id,
                title: newTask.title,
                column_id: newTask.column_id,
                column_id_type: typeof newTask.column_id,
                fullTask: newTask
            });
            
            // Проверяем, что column_id есть
            if (!newTask.column_id && newTask.column_id !== 0) {
                console.error('❌ КРИТИЧНО: Задача создана без column_id!', newTask);
                console.error('❌ Заданный column_id в taskData:', taskData.column_id);
            }
            
            // Добавляем в локальный массив модуля
            this.tasks.push(newTask);
            console.log('✅ Задача добавлена в tasksModule.tasks, всего:', this.tasks.length);
            
            // Синхронизируем с основным массивом приложения
            if (this.app.tasks) {
                this.app.tasks.push(newTask);
                this.app.allTasks = this.app.tasks;
                console.log('✅ Задача добавлена в app.tasks, всего задач:', this.app.tasks.length);
                console.log('📋 Все column_id в app.tasks:', this.app.tasks.map(t => `${t.id}:${t.column_id}`));
            } else {
                console.warn('⚠️ app.tasks не определен!');
            }
            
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
            
            // Синхронизируем с основным массивом приложения
            if (this.app.tasks) {
                const appIndex = this.app.tasks.findIndex(t => t.id === taskId);
                if (appIndex !== -1) {
                    this.app.tasks[appIndex] = updatedTask;
                    this.app.allTasks = this.app.tasks;
                }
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
            
            // Синхронизируем с основным массивом приложения
            if (this.app.tasks) {
                this.app.tasks = this.app.tasks.filter(t => t.id !== taskId);
                this.app.allTasks = this.app.tasks;
            }
            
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
        
        // Заполняем проекты
        this.updateProjectSelect();
        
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
                
                // Устанавливаем дату события если есть
                const eventDateEl = document.getElementById('taskEventDate');
                if (eventDateEl && task.event_date) {
                    const date = new Date(task.event_date);
                    eventDateEl.value = date.toISOString().slice(0, 16);
                }
            }
        } else if (columnId) {
            // Если создание новой задачи, устанавливаем колонку
            const colEl = document.getElementById('taskColumn');
            if (colEl) colEl.value = columnId;
        }
        
        // Открываем модальное окно
        modal.classList.add('show');
        
        // Инициализируем кастомные select после небольшой задержки для гарантии готовности DOM
        setTimeout(() => {
            initAllCustomSelects(modal, { searchable: true });
            
            // Обновляем значения кастомных select если они были установлены
            if (taskId) {
                const colEl = document.getElementById('taskColumn');
                const clientEl = document.getElementById('taskClient');
                const projectEl = document.getElementById('taskProject');
                if (colEl && colEl.customSelectInstance) colEl.customSelectInstance.updateValue();
                if (clientEl && clientEl.customSelectInstance) clientEl.customSelectInstance.updateValue();
                if (projectEl && projectEl.customSelectInstance) projectEl.customSelectInstance.updateValue();
            } else if (columnId) {
                const colEl = document.getElementById('taskColumn');
                if (colEl && colEl.customSelectInstance) colEl.customSelectInstance.updateValue();
            }
        }, 50);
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
        
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        select.innerHTML = `<option value="">${t('client.select')}</option>`;
        this.app.clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = `${client.name}${client.company ? ` (${client.company})` : ''}`;
            select.appendChild(option);
        });
    }

    /**
     * Обновить список проектов в селекте
     */
    updateProjectSelect() {
        const select = document.getElementById('taskProject');
        if (!select || !this.app.projects) return;
        
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        select.innerHTML = `<option value="">${t('task.noProject')}</option>`;
        this.app.projects.forEach(project => {
            const option = document.createElement('option');
            option.value = project.id;
            const client = this.app.clients.find(c => c.id === project.client_id);
            const clientText = client ? ` (${client.name})` : '';
            option.textContent = `${project.name}${clientText}`;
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
            
            const eventDate = formData.get('event_date');
            const eventEndDate = formData.get('event_end_date');
            
            // Преобразуем пустые строки в null
            const columnId = formData.get('column_id');
            const clientId = formData.get('client_id');
            const projectId = formData.get('project_id');
            
            // Валидация обязательных полей на клиенте
            if (!columnId || columnId === '' || columnId === 'null') {
                throw new Error('Колонка обязательна для выбора');
            }
            
            const parsedColumnId = parseInt(columnId);
            if (isNaN(parsedColumnId) || parsedColumnId < 1) {
                throw new Error('Некорректный ID колонки');
            }
            
            // Преобразуем даты из формата datetime-local в ISO 8601
            // НЕ добавляем поля в объект, если они null - чтобы валидатор их не проверял
            const taskData = {
                title: formData.get('title').trim(),
                description: (formData.get('description') || '').trim() || null,
                column_id: parsedColumnId,
                client_id: clientId && clientId !== '' && clientId !== 'null' ? parseInt(clientId) : null,
                project_id: projectId && projectId !== '' && projectId !== 'null' ? parseInt(projectId) : null,
                amount: parseFloat(formData.get('amount')) || 0
            };
            
            // Добавляем даты только если они указаны
            if (eventDate && eventDate !== '') {
                const date = new Date(eventDate);
                if (!isNaN(date.getTime())) {
                    taskData.event_date = date.toISOString();
                }
            }
            
            if (eventEndDate && eventEndDate !== '') {
                const date = new Date(eventEndDate);
                if (!isNaN(date.getTime())) {
                    taskData.event_end_date = date.toISOString();
                }
            }
            
            console.log('📝 Данные задачи перед отправкой:', taskData);
            
            if (taskId) {
                await this.updateTask(parseInt(taskId), taskData);
            } else {
                await this.createTask(taskData);
            }
            
            // Закрываем модальное окно
            form.closest('.modal').classList.remove('show');
            
            // Принудительно перезагружаем данные для надежности
            console.log('🔄 Перезагрузка данных после создания задачи...');
            console.log('📊 До загрузки - задач в app.tasks:', this.app.tasks?.length || 0);
            await this.app.loadAppData();
            console.log('📊 После загрузки - задач в app.tasks:', this.app.tasks?.length || 0);
            console.log('📝 Список задач:', this.app.tasks.map(t => ({
                id: t.id,
                title: t.title,
                column_id: t.column_id,
                column_id_type: typeof t.column_id
            })));
            
            // Обновляем интерфейс - обязательно перерисовываем колонки
            console.log('🎨 Рендеринг колонок после создания задачи...');
            this.app.renderColumns();
            
            // Проверяем после рендеринга
            setTimeout(() => {
                const taskCards = document.querySelectorAll('.task-card');
                console.log('✅ После рендеринга найдено карточек задач:', taskCards.length);
                if (taskCards.length === 0 && this.app.tasks.length > 0) {
                    console.warn('⚠️ Задачи есть в массиве, но не отображаются в DOM!');
                    console.log('🔍 Колонки в DOM:', document.querySelectorAll('.column').length);
                }
            }, 500);
            
            // Обновляем календарь если он открыт
            if (this.app.calendarModule && this.app.calendarModule.calendar) {
                await this.app.calendarModule.refresh();
            }
            
            // Показываем уведомление об успехе
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            const message = taskId ? t('task.updated') : t('task.created');
            this.app.showNotification(message, 'success');
            
        } catch (error) {
            console.error('❌ Ошибка сохранения задачи:', error);
            
            // Показываем детали ошибок валидации
            let errorMessage = error.message || 'Ошибка сохранения задачи';
            
            if (error.errors && Array.isArray(error.errors)) {
                const validationErrors = error.errors.map(e => {
                    const field = e.path || e.param || 'поле';
                    const msg = e.msg || e.message || String(e);
                    return `${field}: ${msg}`;
                }).join('; ');
                errorMessage = `Ошибки валидации: ${validationErrors}`;
                console.error('❌ Детали ошибок валидации:', error.errors.map(e => ({
                    path: e.path || e.param,
                    msg: e.msg || e.message,
                    value: e.value,
                    full: e
                })));
            }
            
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(errorMessage, 'error');
            
            alert(errorMessage);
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


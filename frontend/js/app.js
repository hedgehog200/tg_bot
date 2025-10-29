/**
 * Главный файл приложения ClientFlow
 * Объединяет все модули в единое приложение
 */

import { CONFIG } from './core/config.js';
import { AuthModule } from './modules/auth.js';
import { ApiModule } from './modules/api.js';
import { TasksModule } from './modules/tasks.js';
import { ClientsModule } from './modules/clients.js';
import { DashboardModule } from './modules/dashboard.js';
import { DragDropModule } from './interactions/drag-drop.js';
import { escapeHtml } from './utils/formatter.js';
import { showElement, hideElement, getElement } from './utils/dom.js';

class ClientFlowApp {
    constructor() {
        console.log('🚀 Инициализация ClientFlow', CONFIG.isMobile ? 'Мобильная версия' : 'Десктопная версия');
        
        // Модули
        this.auth = new AuthModule(this);
        this.api = new ApiModule(this.auth);
        this.tasksModule = new TasksModule(this, this.api);
        this.clientsModule = new ClientsModule(this, this.api);
        this.dashboardModule = new DashboardModule(this, this.tasksModule, this.clientsModule);
        this.dragDrop = new DragDropModule(this);
        
        // Состояние
        this.tasks = [];
        this.columns = [];
        this.allTasks = [];
        this.isLoading = false;
        
        // Инициализация
        this.init();
    }

    async init() {
        try {
            console.log('🔍 Проверка аутентификации...');
            
            // Проверяем токен
            const token = this.auth.getToken();
            if (!token) {
                console.log('❌ Токен не найден, показываем форму входа');
                this.auth.showAuthForms();
                return;
            }

            // Проверяем валидность токена
            const isValid = await this.auth.verifyToken(token);
            if (!isValid) {
                console.log('❌ Токен недействителен');
                localStorage.removeItem('token');
                this.auth.showAuthForms();
                return;
            }

            console.log('✅ Пользователь аутентифицирован');
            await this.loadAppData();
            this.showApp();
            
        } catch (error) {
            console.error('❌ Ошибка инициализации:', error);
            this.showError('Ошибка загрузки приложения');
            this.auth.showAuthForms();
        }
    }

    async loadAppData() {
        if (this.isLoading) return;
        
        try {
            this.isLoading = true;
            console.log('📊 Загрузка данных...');
            this.showLoading('Загрузка данных...');

            // Загружаем данные через модули
            this.columns = await this.api.loadColumns();
            this.tasks = await this.api.loadTasks();
            this.clients = await this.api.loadClients();
            
            this.allTasks = this.tasks;

            console.log('✅ Данные загружены:', {
                tasks: this.tasks.length,
                columns: this.columns.length,
                clients: this.clients.length
            });

            this.hideLoading();
            this.isLoading = false;
            
        } catch (error) {
            console.error('❌ Ошибка загрузки данных:', error);
            this.isLoading = false;
            this.hideLoading();
            throw error;
        }
    }

    showApp() {
        console.log('🎨 Отображение главного интерфейса');
        
        const appElement = getElement('app');
        const authElement = getElement('authContainer');
        
        if (appElement) showElement(appElement);
        if (authElement) hideElement(authElement);
        
        // Показываем информацию пользователя
        const currentUser = this.auth.getCurrentUser();
        if (currentUser) {
            const userSpan = getElement('currentUser');
            if (userSpan) {
                userSpan.textContent = currentUser.username;
            }
            // Обновляем аватар
            const userAvatar = getElement('userAvatar');
            if (userAvatar) {
                userAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.username)}&background=3b82f6&color=fff`;
            }
        }
        
        // Показываем вид Kanban по умолчанию
        this.switchView('kanban');
        
        // Рендерим колонки
        this.renderColumns();
        
        // Обновляем фильтр клиентов
        this.updateClientFilter();
        
        // Устанавливаем event listeners
        this.setupEventListeners();
        
        // Инициализируем Drag & Drop
        this.dragDrop.init();
    }

    /**
     * Переключение между видами
     */
    switchView(viewName) {
        console.log('🔄 Переключение на вид:', viewName);
        
        // Скрываем все виды
        document.querySelectorAll('.view-content').forEach(view => {
            view.classList.remove('active');
        });
        
        // Показываем выбранный вид
        const viewId = `${viewName}View`;
        const targetView = getElement(viewId);
        
        if (targetView) {
            targetView.classList.add('active');
            
            // Загружаем контент для специфичных видов
            if (viewName === 'dashboard') {
                this.loadDashboardContent();
            } else if (viewName === 'clients') {
                this.loadClientsContent();
            }
        } else {
            console.warn('⚠️ Вид не найден:', viewId);
            // Показываем Kanban по умолчанию
            const kanbanView = getElement('kanbanView');
            if (kanbanView) {
                kanbanView.classList.add('active');
            }
        }
    }

    /**
     * Загрузка контента дашборда
     */
    async loadDashboardContent() {
        const dashboardContent = getElement('dashboardContent');
        if (!dashboardContent) return;
        
        try {
            const stats = await this.dashboardModule.getStats();
            
            const formattedAmount = new Intl.NumberFormat('ru-RU').format(stats.totalAmount || 0);
            
            dashboardContent.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(59, 130, 246, 0.1); color: var(--primary-color);">
                            <i class="fas fa-dollar-sign"></i>
                        </div>
                        <div class="stat-info">
                            <div class="stat-label">Total Amount</div>
                            <div class="stat-value" id="totalAmount">${formattedAmount} ₽</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(16, 185, 129, 0.1); color: var(--success-color);">
                            <i class="fas fa-users"></i>
                        </div>
                        <div class="stat-info">
                            <div class="stat-label">Total Clients</div>
                            <div class="stat-value" id="totalClients">${stats.totalClients || 0}</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(245, 158, 11, 0.1); color: var(--warning-color);">
                            <i class="fas fa-tasks"></i>
                        </div>
                        <div class="stat-info">
                            <div class="stat-label">Active Tasks</div>
                            <div class="stat-value" id="totalTasks">${stats.totalTasks || 0}</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(59, 130, 246, 0.1); color: var(--info-color);">
                            <i class="fas fa-chart-line"></i>
                        </div>
                        <div class="stat-info">
                            <div class="stat-label">Conversion Rate</div>
                            <div class="stat-value" id="conversionRate">${stats.conversionRate || 0}%</div>
                        </div>
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('❌ Ошибка загрузки дашборда:', error);
            dashboardContent.innerHTML = '<p>Ошибка загрузки данных</p>';
        }
    }

    /**
     * Загрузка контента клиентов
     */
    async loadClientsContent() {
        const clientsContent = getElement('clientsContent');
        if (!clientsContent) return;
        
        try {
            // Используем существующий модуль клиентов для отображения
            // В будущем можно создать табличное представление
            clientsContent.innerHTML = '<p>Список клиентов загружается...</p>';
            // Можно открыть модальное окно или показать список здесь
        } catch (error) {
            console.error('❌ Ошибка загрузки клиентов:', error);
            clientsContent.innerHTML = '<p>Ошибка загрузки данных</p>';
        }
    }
    
    /**
     * Обновить фильтр клиентов
     */
    updateClientFilter() {
        const clientFilter = document.getElementById('clientFilter');
        if (!clientFilter || !this.clients) return;
        
        clientFilter.innerHTML = '<option value="">Все клиенты</option>';
        
        this.clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = `${client.name}${client.company ? ` (${client.company})` : ''}`;
            clientFilter.appendChild(option);
        });
        
        // Инициализируем Select2 если доступен
        if (typeof $ !== 'undefined' && $.fn.select2) {
            $(clientFilter).select2({
                theme: 'bootstrap-5',
                width: '100%',
                placeholder: 'Все клиенты',
                allowClear: true
            });
        }
        
        // Обработчик фильтрации
        clientFilter.addEventListener('change', (e) => {
            const clientId = e.target.value;
            if (clientId) {
                this.tasks = this.allTasks.filter(task => task.client_id == clientId);
            } else {
                this.tasks = [...this.allTasks];
            }
            this.renderColumns();
        });
    }
    
    setupEventListeners() {
        console.log('🎯 Установка event listeners');
        
        // Кнопки добавления задач
        document.addEventListener('click', (e) => {
            const addBtn = e.target.closest('.add-task-btn');
            if (addBtn) {
                const columnId = parseInt(addBtn.dataset.columnId);
                console.log('➕ Добавить задачу в колонку:', columnId);
                this.tasksModule.showTaskModal(null, columnId);
            }
        });
        
        // Кнопки действий с задачами
        document.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit');
            const deleteBtn = e.target.closest('.delete');
            
            if (editBtn) {
                const taskId = parseInt(editBtn.dataset.taskId);
                console.log('✏️ Редактировать задачу:', taskId);
                this.tasksModule.showTaskModal(taskId);
            }
            
            if (deleteBtn) {
                const taskId = parseInt(deleteBtn.dataset.taskId);
                console.log('🗑️ Удалить задачу:', taskId);
                if (confirm('Удалить эту задачу?')) {
                    this.tasksModule.deleteTaskUI(taskId);
                }
            }
        });
        
        // Навигация между видами
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const viewName = item.dataset.view;
                this.switchView(viewName);
                
                // Обновляем активное состояние навигации
                document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
            });
        });

        // Кнопки управления
        const exportBtn = getElement('exportBtn');
        const logoutBtn = getElement('logoutBtn');
        const addClientBtnHeader = getElement('addClientBtnHeader');
        
        if (exportBtn) exportBtn.onclick = () => this.dashboardModule.exportData();
        if (logoutBtn) logoutBtn.onclick = () => this.auth.logout();
        if (addClientBtnHeader) addClientBtnHeader.onclick = () => this.clientsModule.showClientsModal();
        
        // Профиль dropdown
        const profileDropdown = getElement('profileDropdown');
        if (profileDropdown) {
            profileDropdown.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        }
        
        // Модальное окно задач
        const taskForm = getElement('taskForm');
        if (taskForm) {
            taskForm.onsubmit = async (e) => {
                e.preventDefault();
                await this.tasksModule.handleTaskSubmit(e.target);
            };
        }
        
        // Закрытие модалок
        document.addEventListener('click', (e) => {
            if (e.target.closest('.close-btn') || e.target.classList.contains('close-btn')) {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.classList.remove('show');
                }
            }
        });
    }
    
    renderColumns() {
        console.log('🏗️ Рендеринг колонок');
        
        const container = getElement('columnsContainer');
        if (!container) {
            console.error('❌ Container not found');
            return;
        }
        
        container.innerHTML = '';
        
        // Создаем колонки
        this.columns.forEach(column => {
            const columnElement = this.createColumnElement(column);
            container.appendChild(columnElement);
        });
        
        console.log('✅ Колонки отрендерены:', this.columns.length);
        
        // Drag & Drop работает через делегирование событий
        // Не нужно переинициализировать
    }
    
    createColumnElement(column) {
        const columnDiv = document.createElement('div');
        columnDiv.className = 'column';
        columnDiv.dataset.columnId = column.id;
        
        const columnTasks = this.tasks.filter(task => task.column_id === column.id);
        
        columnDiv.innerHTML = `
            <div class="column-header">
                <div class="column-title">
                    ${escapeHtml(column.name)}
                    <span class="task-count">${columnTasks.length}</span>
                </div>
                <button class="add-task-btn" data-column-id="${column.id}">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
            <div class="tasks-container">
                ${columnTasks.map(task => this.createTaskCard(task)).join('')}
            </div>
        `;
        
        return columnDiv;
    }
    
    createTaskCard(task) {
        const isLongDescription = task.description && task.description.length > 100;
        
        return `
            <div class="task-card" data-task-id="${task.id}" draggable="true">
                <div class="task-header">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-actions">
                        <button class="task-action-btn edit" data-task-id="${task.id}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-action-btn delete" data-task-id="${task.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                ${task.description ? `
                    <div class="task-description ${isLongDescription ? 'collapsed' : ''}">
                        ${escapeHtml(task.description)}
                    </div>
                    ${isLongDescription ? `<button class="task-description-toggle">
                        <i class="fas fa-chevron-down"></i>
                        <span>Показать больше</span>
                    </button>` : ''}
                ` : ''}
                ${task.client_name ? `
                    <div class="task-client">
                        <i class="fas fa-user"></i>
                        ${escapeHtml(task.client_name)}
                        ${task.client_company ? `<span class="task-company"> (${escapeHtml(task.client_company)})</span>` : ''}
                    </div>
                ` : ''}
                ${task.amount > 0 ? `
                    <div class="task-amount">
                        <i class="fas fa-dollar-sign"></i>
                        ${new Intl.NumberFormat('ru-RU').format(task.amount)} ₽
                    </div>
                ` : ''}
                <div class="task-footer">
                    <div class="task-date">
                        <i class="fas fa-calendar-alt"></i>
                        ${this.formatDate(task.created_at)}
                    </div>
                </div>
            </div>
        `;
    }
    
    formatDate(dateString) {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const now = new Date();
        
        const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const nowOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        const diffTime = nowOnly - dateOnly;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Сегодня';
        if (diffDays === 1) return 'Вчера';
        if (diffDays > 1 && diffDays <= 7) return `${diffDays} дн. назад`;
        if (diffDays < 0 && diffDays >= -1) return 'Завтра';
        
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    showError(message) {
        console.error('❌ Ошибка:', message);
        // Можно показать уведомление
    }

    showLoading(message = 'Загрузка...') {
        const loader = getElement('loadingIndicator');
        if (loader) {
            loader.style.display = 'flex';
        }
    }

    hideLoading() {
        const loader = getElement('loadingIndicator');
        if (loader) {
            loader.style.display = 'none';
        }
    }

    showNotification(message, type = 'info') {
        console.log(`📢 Уведомление (${type}):`, message);
        
        const container = getElement('notifications');
        if (!container) return;

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        notification.innerHTML = `
            <div class="notification-content">
                <i class="${icons[type] || icons.info}"></i>
                <span>${escapeHtml(message)}</span>
            </div>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });

        container.appendChild(notification);

        setTimeout(() => {
            notification.classList.add('show');
        }, 100);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 5000);
    }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎬 DOM загружен, запуск приложения');
    
    // Проверяем доступность API
    fetch('http://localhost:3000/api/test')
        .then(response => {
            if (response.ok) {
                console.log('✅ API сервер доступен');
                new ClientFlowApp();
            } else {
                throw new Error(`API недоступен: ${response.status}`);
            }
        })
        .catch(error => {
            console.error('❌ Ошибка подключения к API:', error);
            document.body.innerHTML = `
                <div class="error-container">
                    <div class="error-content">
                        <div class="error-icon">
                            <i class="fas fa-server"></i>
                        </div>
                        <h2>Сервер недоступен</h2>
                        <p>Не удается подключиться к серверу. Проверьте:</p>
                        <ul class="error-list">
                            <li>Запущен ли сервер на порту 3000</li>
                            <li>Правильность URL API</li>
                            <li>Подключение к интернету</li>
                        </ul>
                        <div class="error-actions">
                            <button class="btn btn-primary" onclick="location.reload()">
                                <i class="fas fa-redo"></i> Попробовать снова
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
});

// Обработка ошибок JavaScript
window.addEventListener('error', (event) => {
    console.error('❌ Глобальная ошибка JavaScript:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('❌ Необработанное отклонение Promise:', event.reason);
});


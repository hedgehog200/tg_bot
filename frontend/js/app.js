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
import { LanguageModule } from './modules/language.js';
import { CalendarModule } from './modules/calendar.js';
import { ProjectsModule } from './modules/projects.js';
import { escapeHtml } from './utils/formatter.js';
import { showElement, hideElement, getElement } from './utils/dom.js';

class ClientFlowApp {
    constructor() {
        console.log('🚀 Инициализация ClientFlow', CONFIG.isMobile ? 'Мобильная версия' : 'Десктопная версия');
        
        // Модули
        this.auth = new AuthModule(this);
        this.api = new ApiModule(this.auth);
        this.language = new LanguageModule(this);
        this.tasksModule = new TasksModule(this, this.api);
        this.clientsModule = new ClientsModule(this, this.api);
        this.projectsModule = new ProjectsModule(this, this.api);
        this.dashboardModule = new DashboardModule(this, this.tasksModule, this.clientsModule);
        this.calendarModule = new CalendarModule(this, this.api);
        this.dragDrop = new DragDropModule(this);
        
        // Состояние
        this.tasks = [];
        this.columns = [];
        this.allTasks = [];
        this.projects = [];
        this.isLoading = false;
        this.notifications = this.loadNotifications(); // Загружаем из localStorage
        this.unreadCount = 0;
        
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
        if (this.isLoading) {
            console.log('⏳ Данные уже загружаются, пропускаем...');
            return;
        }
        
        try {
            this.isLoading = true;
            console.log('🔄 Начало загрузки данных...');
            console.log('📊 Загрузка данных...');
            this.showLoading('Загрузка данных...');

            // Загружаем данные через модули
            this.columns = await this.api.loadColumns();
            this.tasks = await this.api.loadTasks();
            this.clients = await this.api.loadClients();
            this.projects = await this.api.loadProjects();
            
            this.allTasks = this.tasks;

            console.log('✅ Данные загружены:', {
                tasks: this.tasks.length,
                columns: this.columns.length,
                clients: this.clients.length,
                projects: this.projects.length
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
        
        // Используем requestAnimationFrame для гарантии, что DOM готов
        // Это гарантирует, что все изменения DOM применены перед рендерингом
        requestAnimationFrame(() => {
            // Дополнительная проверка через небольшую задержку для гарантии готовности
            // Увеличиваем задержку для надежности после регистрации/входа
            setTimeout(() => {
                // Убеждаемся, что kanbanView активен перед рендерингом
                const kanbanView = getElement('kanbanView');
                if (!kanbanView || !kanbanView.classList.contains('active')) {
                    console.warn('Kanban вид не активен, переключаем');
                    this.switchView('kanban');
                }
                
                this.renderColumns();
                
                // Обновляем фильтр клиентов
                this.updateClientFilter();
                
                // Устанавливаем event listeners
                this.setupEventListeners();
                
                // Инициализируем Drag & Drop
                this.dragDrop.init();
                
                // Инициализируем систему уведомлений
                this.initNotifications();
                
                // Настройка переключателя языка (после загрузки DOM)
                this.setupLanguageSwitcher();
                
                // Применяем переводы к странице
                this.translateDynamicContent();
            }, 100);
        });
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
                // Загружаем данные если еще не загружены
                this.loadDashboardContent().then(() => {
                    // Показываем модальное окно дашборда
                    if (this.dashboardModule) {
                        this.dashboardModule.showDashboard();
                    }
                });
            } else if (viewName === 'clients') {
                this.loadClientsContent();
            } else if (viewName === 'calendar') {
                this.loadCalendarContent();
            } else if (viewName === 'projects') {
                this.loadProjectsContent();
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
     * Теперь дашборд показывается в модальном окне
     */
    async loadDashboardContent() {
        // Просто открываем модальное окно дашборда
        if (this.dashboardModule) {
            this.dashboardModule.showDashboard();
        }
        return Promise.resolve();
    }

    /**
     * Загрузка контента клиентов
     */
    async loadClientsContent() {
        const clientsContent = getElement('clientsContent');
        if (!clientsContent) return;
        
        try {
            // Показываем загрузку
            const loadingText = this.language ? this.language.t('message.loadingClients') : 'Список клиентов загружается...';
            clientsContent.innerHTML = `<div style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin"></i> <p>${loadingText}</p></div>`;
            
            // Загружаем клиентов если еще не загружены
            if (!this.clients || this.clients.length === 0) {
                await this.clientsModule.loadClients();
                this.clients = this.clientsModule.clients || [];
            }
            
            // Отображаем список клиентов
            this.renderClientsInView();
        } catch (error) {
            console.error('❌ Ошибка загрузки клиентов:', error);
            const errorText = this.language ? this.language.t('message.loadError') : 'Ошибка загрузки данных';
            clientsContent.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--error-color);"><i class="fas fa-exclamation-circle"></i> <p>${errorText}</p></div>`;
        }
    }

    /**
     * Отображение списка клиентов в основном виде
     */
    renderClientsInView() {
        const clientsContent = getElement('clientsContent');
        if (!clientsContent) return;

        const clients = this.clients || [];
        const t = this.language ? this.language.t.bind(this.language) : (key) => key;

        if (clients.length === 0) {
            const emptyText = t('client.empty');
            clientsContent.innerHTML = `
                <div class="clients-empty-state" style="text-align: center; padding: 60px;">
                    <i class="fas fa-user-plus" style="font-size: 64px; color: var(--text-secondary); opacity: 0.3; margin-bottom: 20px;"></i>
                    <h3 style="color: var(--text-secondary); margin-bottom: 12px;">${emptyText}</h3>
                    <p style="color: var(--text-secondary); margin-bottom: 24px;">Добавьте первого клиента, чтобы начать работу</p>
                    <button class="btn btn-primary" id="addClientFromEmptyState">
                        <i class="fas fa-plus"></i>
                        <span>${t('client.add')}</span>
                    </button>
                </div>
            `;
            return;
        }

        // Создаем таблицу/список клиентов
        clientsContent.innerHTML = `
            <div class="clients-table-container">
                <table class="clients-table">
                    <thead>
                        <tr>
                            <th>${t('client.name')}</th>
                            <th>${t('client.company')}</th>
                            <th>${t('client.email')}</th>
                            <th>${t('client.phone')}</th>
                            <th style="text-align: center; width: 120px;">${t('common.edit')}</th>
                        </tr>
                    </thead>
                    <tbody id="clientsTableBody">
                        ${clients.map(client => this.createClientTableRow(client, t)).join('')}
                    </tbody>
                </table>
            </div>
        `;

        // Добавляем обработчики для кнопок действий
        this.setupClientsViewEventListeners();
        
        // Обработчик для кнопки добавления из пустого состояния
        const addBtnFromEmpty = document.getElementById('addClientFromEmptyState');
        if (addBtnFromEmpty) {
            addBtnFromEmpty.addEventListener('click', () => {
                this.clientsModule.showClientsModal();
            });
        }
    }

    /**
     * Создать строку таблицы для клиента
     */
    createClientTableRow(client, t) {
        const name = escapeHtml(client.name || '');
        const company = escapeHtml(client.company || '');
        const email = escapeHtml(client.email || '-');
        const phone = escapeHtml(client.phone || '-');
        
        return `
            <tr data-client-id="${client.id}">
                <td>
                    <div class="client-name-cell">
                        <div class="client-avatar-small">${(client.name || 'U').charAt(0).toUpperCase()}</div>
                        <span>${name}</span>
                    </div>
                </td>
                <td>${company || '-'}</td>
                <td>${email}</td>
                <td>${phone}</td>
                <td style="text-align: center;">
                    <div class="client-actions-cell">
                        <button class="btn-icon edit-client-btn" data-client-id="${client.id}" title="${t('common.edit')}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete-client-btn" data-client-id="${client.id}" title="${t('common.delete')}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    /**
     * Настройка обработчиков событий для вида клиентов
     */
    setupClientsViewEventListeners() {
        const tableBody = document.getElementById('clientsTableBody');
        if (!tableBody) return;

        // Используем делегирование событий
        tableBody.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-client-btn');
            const deleteBtn = e.target.closest('.delete-client-btn');
            
            if (editBtn) {
                const clientId = parseInt(editBtn.dataset.clientId);
                this.clientsModule.showClientsModal();
                setTimeout(() => {
                    this.clientsModule.showClientForm(clientId);
                }, 100);
            }
            
            if (deleteBtn) {
                const clientId = parseInt(deleteBtn.dataset.clientId);
                this.clientsModule.deleteClientUI(clientId);
            }
        });
    }
    
    /**
     * Загрузка контента календаря
     */
    async loadCalendarContent() {
        const calendarView = getElement('calendarView');
        if (!calendarView) return;

        try {
            // Инициализируем календарь если еще не инициализирован
            if (this.calendarModule && !this.calendarModule.calendar) {
                await this.calendarModule.init();
            } else if (this.calendarModule) {
                // Обновляем события и переустанавливаем обработчики
                await this.calendarModule.refresh();
            }
            
            // Убеждаемся, что обработчики установлены (на случай, если вид был скрыт)
            if (this.calendarModule) {
                // Небольшая задержка для гарантии, что DOM готов
                setTimeout(() => {
                    this.calendarModule.setupEventListeners();
                }, 100);
            }
        } catch (error) {
            console.error('❌ Ошибка загрузки календаря:', error);
        }
    }

    /**
     * Загрузка контента проектов
     */
    async loadProjectsContent() {
        const projectsView = getElement('projectsView');
        if (!projectsView) return;

        try {
            // Загружаем проекты если еще не загружены
            if (!this.projects || this.projects.length === 0) {
                await this.projectsModule.loadProjects();
                this.projects = this.projectsModule.projects || [];
            }
            
            // Отображаем список проектов
            this.renderProjectsView();
        } catch (error) {
            console.error('❌ Ошибка загрузки проектов:', error);
        }
    }

    /**
     * Отображение списка проектов в основном виде
     */
    renderProjectsView() {
        const projectsContent = getElement('projectsContent');
        if (!projectsContent) return;

        const projects = this.projects || [];
        const t = this.language ? this.language.t.bind(this.language) : (key) => key;

        if (projects.length === 0) {
            const emptyText = t('project.empty');
            projectsContent.innerHTML = `
                <div class="projects-empty-state" style="text-align: center; padding: 60px;">
                    <i class="fas fa-project-diagram" style="font-size: 64px; color: var(--text-secondary); opacity: 0.3; margin-bottom: 20px;"></i>
                    <h3 style="color: var(--text-secondary); margin-bottom: 12px;">${emptyText}</h3>
                    <p style="color: var(--text-secondary); margin-bottom: 24px;">Создайте первый проект для организации ваших задач</p>
                    <button class="btn btn-primary" id="addProjectFromEmptyState">
                        <i class="fas fa-plus"></i>
                        <span>${t('project.add')}</span>
                    </button>
                </div>
            `;
            
            // Обработчик для кнопки добавления из пустого состояния
            const addBtnFromEmpty = document.getElementById('addProjectFromEmptyState');
            if (addBtnFromEmpty) {
                addBtnFromEmpty.addEventListener('click', () => {
                    this.projectsModule.showProjectModal();
                });
            }
            return;
        }

        // Создаем список проектов
        projectsContent.innerHTML = `
            <div class="projects-grid">
                ${projects.map(project => this.createProjectCard(project, t)).join('')}
            </div>
        `;

        // Добавляем обработчики
        this.setupProjectsViewEventListeners();
    }

    /**
     * Создать карточку проекта
     */
    createProjectCard(project, t) {
        const client = this.clients.find(c => c.id === project.client_id);
        const tasks = this.tasks.filter(t => t.project_id === project.id);
        const totalAmount = tasks.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
        
        const statusClass = project.status || 'active';
        const statusText = {
            'active': t('project.status.active'),
            'completed': t('project.status.completed'),
            'cancelled': t('project.status.cancelled'),
            'on_hold': t('project.status.onHold')
        }[statusClass] || statusClass;

        const startDate = project.start_date ? new Date(project.start_date).toLocaleDateString('ru-RU') : '-';
        const endDate = project.end_date ? new Date(project.end_date).toLocaleDateString('ru-RU') : '-';
        
        return `
            <div class="project-card" data-project-id="${project.id}">
                <div class="project-card-header">
                    <h3 class="project-card-title">${escapeHtml(project.name)}</h3>
                    <div class="project-card-actions">
                        <button class="btn-icon edit-project-btn" data-project-id="${project.id}" title="${t('common.edit')}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete-project-btn" data-project-id="${project.id}" title="${t('common.delete')}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="project-card-body">
                    ${project.description ? `<p class="project-card-description">${escapeHtml(project.description)}</p>` : ''}
                    
                    <div class="project-card-info">
                        ${client ? `
                            <div class="project-info-item">
                                <i class="fas fa-user"></i>
                                <span>${escapeHtml(client.name)}${client.company ? ` (${escapeHtml(client.company)})` : ''}</span>
                            </div>
                        ` : ''}
                        
                        <div class="project-info-item">
                            <i class="fas fa-tasks"></i>
                            <span>${tasks.length} ${t('project.tasks')}</span>
                        </div>
                        
                        <div class="project-info-item">
                            <i class="fas fa-dollar-sign"></i>
                            <span>$${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </div>
                    </div>
                    
                    <div class="project-card-meta">
                        <div class="project-meta-item">
                            <span class="project-status status-${statusClass}">${statusText}</span>
                        </div>
                        
                        ${project.start_date || project.end_date ? `
                            <div class="project-meta-item">
                                <i class="fas fa-calendar"></i>
                                <span>${startDate} - ${endDate}</span>
                            </div>
                        ` : ''}
                        
                        ${project.budget > 0 ? `
                            <div class="project-meta-item">
                                <i class="fas fa-wallet"></i>
                                <span>${t('project.budget')}: $${project.budget.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Настройка обработчиков событий для вида проектов
     */
    setupProjectsViewEventListeners() {
        const projectsGrid = document.querySelector('.projects-grid');
        if (!projectsGrid) return;

        // Используем делегирование событий
        projectsGrid.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-project-btn');
            const deleteBtn = e.target.closest('.delete-project-btn');
            
            if (editBtn) {
                const projectId = parseInt(editBtn.dataset.projectId);
                this.projectsModule.showProjectModal(projectId);
            }
            
            if (deleteBtn) {
                const projectId = parseInt(deleteBtn.dataset.projectId);
                this.projectsModule.deleteProjectUI(projectId);
            }
        });
    }

    /**
     * Обновить фильтр клиентов
     */
    updateClientFilter() {
        const clientFilter = document.getElementById('clientFilter');
        if (!clientFilter || !this.clients) return;
        
        const allClientsText = this.language ? this.language.t('header.allClients') : 'Все клиенты';
        clientFilter.innerHTML = `<option value="" data-i18n="header.allClients">${allClientsText}</option>`;
        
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
                const confirmMsg = this.language ? this.language.t('task.deleteConfirm') : 'Удалить эту задачу?';
                if (confirm(confirmMsg)) {
                    this.tasksModule.deleteTaskUI(taskId);
                }
            }
        });
        
        // Кнопки управления колонками
        const addColumnBtn = getElement('addColumnBtn');
        if (addColumnBtn) {
            addColumnBtn.addEventListener('click', () => {
                this.showColumnModal();
            });
        }
        
        document.addEventListener('click', (e) => {
            const editColumnBtn = e.target.closest('.edit-column-btn');
            const deleteColumnBtn = e.target.closest('.delete-column-btn');
            
            if (editColumnBtn) {
                const columnId = parseInt(editColumnBtn.dataset.columnId);
                const column = this.columns.find(c => c.id === columnId);
                if (column) {
                    this.showColumnModal(column);
                }
            }
            
            if (deleteColumnBtn) {
                const columnId = parseInt(deleteColumnBtn.dataset.columnId);
                const column = this.columns.find(c => c.id === columnId);
                if (column) {
                    const taskCount = this.tasks.filter(t => t.column_id === columnId).length;
                    const t = this.language ? this.language.t.bind(this.language) : (key, params) => key;
                    if (taskCount > 0) {
                        const message = t('column.deleteConfirmFull', { count: taskCount });
                        alert(message);
                        return;
                    }
                    const confirmMsg = t('column.deleteConfirmQuestion', { name: column.name });
                    if (confirm(confirmMsg)) {
                        this.deleteColumn(columnId);
                    }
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
        
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.dashboardModule.exportData();
            });
        }
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.auth.logout();
            });
        }
        if (addClientBtnHeader) {
            addClientBtnHeader.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('🔘 Клик по кнопке "Добавить клиента" в header');
                if (this.clientsModule && typeof this.clientsModule.showClientsModal === 'function') {
                    this.clientsModule.showClientsModal();
                } else {
                    console.error('❌ Метод showClientsModal не найден в clientsModule');
                }
            });
        }
        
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
            taskForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.tasksModule.handleTaskSubmit(e.target);
            });
        }
        
        // Модальное окно встреч
        const eventForm = getElement('eventForm');
        if (eventForm) {
            eventForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.calendarModule.handleEventSubmit(e.target);
            });
        }
        
        // Обработка дашборда
        const dashboardNavItem = document.querySelector('[data-view="dashboard"]');
        if (dashboardNavItem) {
            dashboardNavItem.addEventListener('click', () => {
                if (this.dashboardModule) {
                    this.dashboardModule.showDashboard();
                }
            });
        }

        // Закрытие модального окна дашборда
        const closeDashboardBtn = getElement('closeDashboardModal');
        if (closeDashboardBtn) {
            closeDashboardBtn.addEventListener('click', () => {
                this.dashboardModule.hideDashboard();
            });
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
    
    renderColumns(retryCount = 0) {
        const maxRetries = 5;
        console.log('🏗️ Рендеринг колонок', { 
            columnsCount: this.columns?.length || 0,
            columnsType: typeof this.columns,
            isArray: Array.isArray(this.columns),
            retryCount
        });
        
        // Проверяем, что колонки загружены
        if (!this.columns || !Array.isArray(this.columns)) {
            console.warn('⚠️ Колонки еще не загружены или имеют неверный формат', {
                columns: this.columns,
                type: typeof this.columns
            });
            this.columns = [];
            return;
        }
        
        if (this.columns.length === 0) {
            console.warn('⚠️ Список колонок пуст');
            // Не возвращаемся, чтобы очистить контейнер
        }
        
        // Проверяем, что kanbanView активен
        const kanbanView = getElement('kanbanView');
        if (!kanbanView || !kanbanView.classList.contains('active')) {
            console.warn('⚠️ Kanban вид не активен', { 
                exists: !!kanbanView,
                isActive: kanbanView?.classList.contains('active'),
                retryCount 
            });
            if (retryCount < maxRetries) {
                setTimeout(() => {
                    console.log(`🔄 Повторная попытка рендеринга колонок (попытка ${retryCount + 1}/${maxRetries})`);
                    this.renderColumns(retryCount + 1);
                }, 200);
                return;
            }
        }
        
        let container = getElement('columnsContainer');
        
        // Если не нашли, пробуем другие способы
        if (!container) {
            container = document.getElementById('columnsContainer');
        }
        
        // Если все еще не нашли, пробуем через querySelector
        if (!container) {
            container = document.querySelector('#columnsContainer');
        }
        
        // Если не нашли и это не последняя попытка, повторяем
        if (!container) {
            console.error('❌ Элемент columnsContainer не найден в DOM', { 
                retryCount,
                kanbanViewExists: !!kanbanView,
                kanbanViewActive: kanbanView?.classList.contains('active')
            });
            
            if (retryCount < maxRetries) {
                setTimeout(() => {
                    console.log(`🔄 Повторная попытка поиска контейнера (попытка ${retryCount + 1}/${maxRetries})`);
                    this.renderColumns(retryCount + 1);
                }, 200);
                return;
            }
            
            console.error('❌ Не удалось найти контейнер после всех попыток');
            return;
        }
        
        // Убеждаемся, что контейнер виден
        if (container.offsetParent === null) {
            console.warn('⚠️ Контейнер скрыт, делаем видимым');
            const kanbanViewContainer = container.closest('#kanbanView');
            if (kanbanViewContainer) {
                kanbanViewContainer.style.display = '';
                kanbanViewContainer.classList.add('active');
            }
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
        
        // Фильтруем задачи для этой колонки, сравнивая как числа
        const columnTasks = this.tasks.filter(task => {
            const taskColumnId = parseInt(task.column_id);
            const columnId = parseInt(column.id);
            const matches = taskColumnId === columnId;
            if (matches) {
                console.log(`✅ Задача ${task.id} "${task.title}" соответствует колонке ${column.id} (${column.name})`);
            }
            return matches;
        });
        
        console.log(`📋 Колонка "${column.name}" (ID: ${column.id}, тип: ${typeof column.id}):`, {
            totalTasks: this.tasks.length,
            columnTasks: columnTasks.length,
            taskIds: columnTasks.map(t => `${t.id} (column_id: ${t.column_id}, тип: ${typeof t.column_id})`),
            allTaskColumns: this.tasks.map(t => `${t.id}:${t.column_id}`)
        });
        
        columnDiv.innerHTML = `
            <div class="column-header">
                <div class="column-title">
                    <span class="column-name-text">${escapeHtml(column.name)}</span>
                    <span class="task-count">${columnTasks.length}</span>
                    <button class="edit-column-btn" data-column-id="${column.id}" title="Редактировать колонку">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-column-btn" data-column-id="${column.id}" title="Удалить колонку">
                        <i class="fas fa-trash"></i>
                    </button>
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
    
    /**
     * Показать модальное окно для создания/редактирования колонки
     */
    showColumnModal(column = null) {
        let modal = getElement('columnModal');
        if (!modal) {
            // Создаем модальное окно, если его нет
            this.createColumnModal();
            modal = getElement('columnModal');
        }
        
        const title = getElement('columnModalTitle');
        const form = getElement('columnForm');
        const nameInput = getElement('columnName');
        
        if (title) {
            const t = this.language ? this.language.t.bind(this.language) : (key) => key;
            title.textContent = column ? t('column.edit') : t('column.create');
        }
        
        if (nameInput) {
            nameInput.value = column ? column.name : '';
        }
        
        if (form) {
            form.dataset.columnId = column ? column.id : '';
        }
        
        if (modal) modal.classList.add('show');
    }
    
    /**
     * Создать модальное окно для колонок
     */
    createColumnModal() {
        const modalHTML = `
            <div id="columnModal" class="modal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="columnModalTitle">Создать колонку</h3>
                        <button class="close-btn" id="columnModalCloseBtn">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <form id="columnForm">
                        <div class="form-group">
                            <label for="columnName">
                                Название колонки <span class="required">*</span>
                            </label>
                            <input type="text" id="columnName" name="name" required maxlength="50" placeholder="Введите название колонки">
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" id="columnModalCancelBtn">Отмена</button>
                            <button type="submit" class="btn btn-primary">Сохранить</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Обработчик формы
        const form = getElement('columnForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleColumnSubmit(e.target);
            });
        }
        
        // Обработчик кнопки закрытия
        const closeBtn = getElement('columnModalCloseBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                const modal = getElement('columnModal');
                if (modal) modal.classList.remove('show');
            });
        }
        
        // Обработчик кнопки отмены
        const cancelBtn = getElement('columnModalCancelBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                const modal = getElement('columnModal');
                if (modal) modal.classList.remove('show');
            });
        }
        
        // Закрытие по клику вне модального окна
        const modal = getElement('columnModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('show');
                }
            });
        }
    }
    
    /**
     * Обработка отправки формы колонки
     */
    async handleColumnSubmit(form) {
        const columnId = form.dataset.columnId;
        const nameInput = form.querySelector('#columnName');
        const name = nameInput ? nameInput.value.trim() : '';
        
        const t = this.language ? this.language.t.bind(this.language) : (key) => key;
        if (!name) {
            alert(t('message.required'));
            return;
        }
        
        try {
            if (columnId) {
                // Обновление
                await this.api.updateColumn(parseInt(columnId), { name });
                const t = this.language ? this.language.t.bind(this.language) : (key) => key;
                this.showNotification(t('column.updated'), 'success');
            } else {
                // Создание
                await this.api.createColumn({ name });
                const t = this.language ? this.language.t.bind(this.language) : (key) => key;
                this.showNotification(t('column.created'), 'success');
            }
            
            // Закрываем модальное окно
            const modal = getElement('columnModal');
            if (modal) modal.classList.remove('show');
            
            // Перезагружаем данные
            await this.loadAppData();
            this.renderColumns();
        } catch (error) {
            console.error('Ошибка сохранения колонки:', error);
            let message = 'Ошибка сохранения колонки';
            
            if (error.message) {
                message = error.message;
            } else if (error.response) {
                try {
                    const errorData = await error.response.json();
                    message = errorData.error || message;
                } catch (e) {
                    message = `Ошибка ${error.response.status}`;
                }
            }
            
            this.showNotification(message, 'error');
            
            // Если ошибка связана с миграцией, показываем инструкцию
            if (message.includes('миграц') || message.includes('migrate')) {
                // Это системное сообщение об ошибке, оставляем на английском или русском
                alert('Необходимо обновить базу данных. Обратитесь к администратору или запустите миграцию на сервере.');
            }
        }
    }
    
    /**
     * Удалить колонку
     */
    async deleteColumn(columnId) {
        try {
            await this.api.deleteColumn(columnId);
            const t = this.language ? this.language.t.bind(this.language) : (key) => key;
            this.showNotification(t('column.deleted'), 'success');
            
            // Перезагружаем данные
            await this.loadAppData();
            this.renderColumns();
        } catch (error) {
            console.error('Ошибка удаления колонки:', error);
            const message = error.message || 'Ошибка удаления колонки';
            if (message.includes('содержащую')) {
                alert(message);
            } else {
                this.showNotification(message, 'error');
            }
        }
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

    /**
     * Настройка переключателя языка
     */
    setupLanguageSwitcher() {
        console.log('🌐 Настройка переключателя языка...');
        const languageBtn = getElement('languageBtn');
        const languageDropdown = getElement('languageDropdown');
        
        if (!languageBtn) {
            console.warn('❌ Кнопка переключения языка не найдена');
            return;
        }
        
        if (!languageDropdown) {
            console.warn('❌ Dropdown переключения языка не найден');
            return;
        }
        
        console.log('✅ Элементы переключателя языка найдены');
        
        // Открытие/закрытие dropdown
        languageBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            console.log('🔘 Клик по кнопке языка');
            const isOpen = languageDropdown.classList.contains('show');
            languageDropdown.classList.toggle('show');
            console.log('📋 Dropdown:', isOpen ? 'закрыт' : 'открыт');
        });
        
        // Закрытие при клике вне dropdown
        document.addEventListener('click', (e) => {
            if (languageBtn && languageDropdown && 
                !languageBtn.contains(e.target) && 
                !languageDropdown.contains(e.target)) {
                languageDropdown.classList.remove('show');
            }
        });
        
        // Выбор языка - используем делегирование событий
        languageDropdown.addEventListener('click', (e) => {
            const option = e.target.closest('.language-option');
            if (!option) return;
            
            e.stopPropagation();
            const lang = option.dataset.lang;
            console.log('🌍 Выбран язык:', lang);
            
            if (this.language && this.language.switchLanguage(lang)) {
                languageDropdown.classList.remove('show');
                console.log('✅ Язык изменен на:', lang);
                this.language.updateLanguageSwitcher();
                // Переводим динамические элементы
                this.translateDynamicContent();
            } else {
                console.error('❌ Ошибка переключения языка');
            }
        });
        
        // Инициализация отображения текущего языка
        if (this.language) {
            this.language.updateLanguageSwitcher();
            console.log('✅ Инициализация переключателя языка завершена');
        }
    }
    
    /**
     * Перевести динамически создаваемый контент
     */
    translateDynamicContent() {
        if (!this.language) return;
        
        // Обновляем placeholder'ы
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            element.placeholder = this.language.t(key);
        });
        
        // Обновляем элементы с data-i18n
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            if (element.tagName === 'INPUT' && (element.type === 'submit' || element.type === 'button')) {
                element.value = this.language.t(key);
            } else if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                // Не трогаем value для обычных input'ов
            } else {
                element.textContent = this.language.t(key);
            }
        });
    }
    
    /**
     * Инициализация системы уведомлений
     */
    initNotifications() {
        const notificationsBtn = getElement('notificationsBtn');
        const closePanelBtn = getElement('closeNotificationsPanel');
        const overlay = getElement('notificationsPanelOverlay');
        const markAllReadBtn = getElement('markAllRead');
        const clearAllBtn = getElement('clearAllNotifications');
        
        // Открытие панели уведомлений
        if (notificationsBtn) {
            notificationsBtn.addEventListener('click', () => {
                this.toggleNotificationsPanel();
            });
        }
        
        // Закрытие панели
        if (closePanelBtn) {
            closePanelBtn.addEventListener('click', () => {
                this.closeNotificationsPanel();
            });
        }
        
        if (overlay) {
            overlay.addEventListener('click', () => {
                this.closeNotificationsPanel();
            });
        }
        
        // Отметить все как прочитанные
        if (markAllReadBtn) {
            markAllReadBtn.addEventListener('click', () => {
                this.markAllNotificationsRead();
            });
        }
        
        // Очистить все уведомления
        if (clearAllBtn) {
            clearAllBtn.addEventListener('click', () => {
                this.clearAllNotifications();
            });
        }
        
        // Обновляем отображение
        this.updateNotificationsDisplay();
        this.updateNotificationBadge();
    }

    /**
     * Загрузить уведомления из localStorage
     */
    loadNotifications() {
        try {
            const stored = localStorage.getItem('appNotifications');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Ошибка загрузки уведомлений:', error);
            return [];
        }
    }

    /**
     * Сохранить уведомления в localStorage
     */
    saveNotifications() {
        try {
            localStorage.setItem('appNotifications', JSON.stringify(this.notifications));
        } catch (error) {
            console.error('Ошибка сохранения уведомлений:', error);
        }
    }

    /**
     * Добавить уведомление в список
     */
    addNotificationToList(message, type = 'info') {
        const notification = {
            id: Date.now(),
            message: message,
            type: type,
            read: false,
            timestamp: new Date().toISOString()
        };
        
        this.notifications.unshift(notification); // Добавляем в начало
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50); // Ограничиваем 50
        }
        
        this.saveNotifications();
        this.updateNotificationsDisplay();
        this.updateNotificationBadge();
    }

    /**
     * Показать всплывающее уведомление и добавить в список
     */
    showNotification(message, type = 'info') {
        console.log(`📢 Уведомление (${type}):`, message);
        
        // Добавляем в список
        this.addNotificationToList(message, type);
        
        // Показываем всплывающее уведомление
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

    /**
     * Обновить отображение списка уведомлений
     */
    updateNotificationsDisplay() {
        const list = getElement('notificationsList');
        if (!list) return;
        
        const emptyText = this.language ? this.language.t('notification.empty') : 'Нет уведомлений';
        
        if (this.notifications.length === 0) {
            list.innerHTML = `
                <div class="empty-notifications">
                    <i class="fas fa-bell-slash"></i>
                    <p data-i18n="notification.empty">${emptyText}</p>
                </div>
            `;
            // Применяем переводы если они есть
            if (this.language) {
                this.language.translatePage();
            }
            return;
        }
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        
        list.innerHTML = this.notifications.map(notif => {
            const date = new Date(notif.timestamp);
            const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
            const dateStr = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
            
            return `
                <div class="notification-item notification-${notif.type} ${notif.read ? 'read' : 'unread'}" data-notification-id="${notif.id}">
                    <div class="notification-item-icon">
                        <i class="${icons[notif.type] || icons.info}"></i>
                    </div>
                    <div class="notification-item-content">
                        <div class="notification-item-message">${escapeHtml(notif.message)}</div>
                        <div class="notification-item-time">${dateStr} в ${timeStr}</div>
                    </div>
                    <button class="notification-item-close" data-notification-id="${notif.id}">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');
        
        // Добавляем обработчики
        list.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.notification-item-close')) {
                    const id = parseInt(item.dataset.notificationId);
                    this.markNotificationRead(id);
                }
            });
        });
        
        list.querySelectorAll('.notification-item-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = parseInt(btn.dataset.notificationId);
                this.removeNotification(id);
            });
        });
    }

    /**
     * Обновить бейдж с количеством непрочитанных
     */
    updateNotificationBadge() {
        const badge = document.querySelector('.notification-badge');
        if (!badge) return;
        
        this.unreadCount = this.notifications.filter(n => !n.read).length;
        
        if (this.unreadCount > 0) {
            badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }

    /**
     * Открыть/закрыть панель уведомлений
     */
    toggleNotificationsPanel() {
        const panel = getElement('notificationsPanel');
        const overlay = getElement('notificationsPanelOverlay');
        
        if (!panel) return;
        
        if (panel.classList.contains('open')) {
            this.closeNotificationsPanel();
        } else {
            panel.classList.add('open');
            if (overlay) overlay.classList.add('active');
            this.updateNotificationsDisplay();
        }
    }

    /**
     * Закрыть панель уведомлений
     */
    closeNotificationsPanel() {
        const panel = getElement('notificationsPanel');
        const overlay = getElement('notificationsPanelOverlay');
        
        if (panel) panel.classList.remove('open');
        if (overlay) overlay.classList.remove('active');
    }

    /**
     * Отметить уведомление как прочитанное
     */
    markNotificationRead(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (notification && !notification.read) {
            notification.read = true;
            this.saveNotifications();
            this.updateNotificationsDisplay();
            this.updateNotificationBadge();
        }
    }

    /**
     * Удалить уведомление
     */
    removeNotification(id) {
        this.notifications = this.notifications.filter(n => n.id !== id);
        this.saveNotifications();
        this.updateNotificationsDisplay();
        this.updateNotificationBadge();
    }

    /**
     * Отметить все как прочитанные
     */
    markAllNotificationsRead() {
        this.notifications.forEach(n => n.read = true);
        this.saveNotifications();
        this.updateNotificationsDisplay();
        this.updateNotificationBadge();
    }

    /**
     * Очистить все уведомления
     */
    clearAllNotifications() {
        const t = this.language ? this.language.t.bind(this.language) : (key) => key;
        const title = t('notification.clearConfirmTitle') || 'Подтверждение';
        const message = t('notification.clearConfirm') || 'Очистить все уведомления?';
        
        this.showConfirmModal({
            title,
            message,
            type: 'warning',
            onConfirm: () => {
                this.notifications = [];
                this.saveNotifications();
                this.updateNotificationsDisplay();
                this.updateNotificationBadge();
                this.showNotification(t('notification.cleared') || 'Все уведомления очищены', 'success');
            }
        });
    }

    /**
     * Показать модальное окно подтверждения
     */
    showConfirmModal({ title, message, type = 'warning', onConfirm, onCancel }) {
        // Удаляем существующее модальное окно если есть
        const existingModal = document.getElementById('confirmModal');
        if (existingModal) {
            existingModal.remove();
        }

        const t = this.language ? this.language.t.bind(this.language) : (key) => key;
        
        // Создаем модальное окно
        const modal = document.createElement('div');
        modal.id = 'confirmModal';
        modal.className = 'confirm-modal';
        
        const iconClass = {
            'warning': 'fas fa-exclamation-triangle',
            'danger': 'fas fa-exclamation-circle',
            'info': 'fas fa-info-circle'
        }[type] || 'fas fa-question-circle';
        
        const iconBgClass = type || 'warning';
        
        modal.innerHTML = `
            <div class="confirm-modal-content">
                <div class="confirm-modal-header">
                    <div class="confirm-modal-icon ${iconBgClass}">
                        <i class="${iconClass}"></i>
                    </div>
                    <h3 class="confirm-modal-title">${title}</h3>
                </div>
                <div class="confirm-modal-message">${message}</div>
                <div class="confirm-modal-actions">
                    <button class="btn btn-secondary" id="confirmModalCancel">
                        ${t('common.cancel') || 'Отмена'}
                    </button>
                    <button class="btn ${type === 'danger' ? 'btn-danger' : 'btn-primary'}" id="confirmModalConfirm">
                        ${t('common.confirm') || 'Подтвердить'}
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Показываем модальное окно
        setTimeout(() => {
            modal.classList.add('show');
        }, 10);
        
        // Обработчики кнопок
        const confirmBtn = modal.querySelector('#confirmModalConfirm');
        const cancelBtn = modal.querySelector('#confirmModalCancel');
        
        const closeModal = () => {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.remove();
            }, 300);
        };
        
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                closeModal();
                if (onConfirm && typeof onConfirm === 'function') {
                    onConfirm();
                }
            });
        }
        
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                closeModal();
                if (onCancel && typeof onCancel === 'function') {
                    onCancel();
                }
            });
        }
        
        // Закрытие при клике на overlay
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
                if (onCancel && typeof onCancel === 'function') {
                    onCancel();
                }
            }
        });
        
        // Закрытие по Escape
        const escapeHandler = (e) => {
            if (e.key === 'Escape' && modal.classList.contains('show')) {
                closeModal();
                if (onCancel && typeof onCancel === 'function') {
                    onCancel();
                }
                document.removeEventListener('keydown', escapeHandler);
            }
        };
        document.addEventListener('keydown', escapeHandler);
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
                            <button class="btn btn-primary" id="reloadPageBtn">
                                <i class="fas fa-redo"></i> Попробовать снова
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // Обработчик кнопки перезагрузки
            const reloadBtn = document.getElementById('reloadPageBtn');
            if (reloadBtn) {
                reloadBtn.addEventListener('click', () => {
                    location.reload();
                });
            }
        });
});

// Обработка ошибок JavaScript
window.addEventListener('error', (event) => {
    console.error('❌ Глобальная ошибка JavaScript:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('❌ Необработанное отклонение Promise:', event.reason);
});


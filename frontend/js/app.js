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
import { unescapeHtml } from './utils/html-unescape.js';

class ClientFlowApp {
    constructor() {
        this.auth = new AuthModule(this);
        this.api = new ApiModule(this.auth);
        this.language = new LanguageModule(this);
        this.tasksModule = new TasksModule(this, this.api);
        this.clientsModule = new ClientsModule(this, this.api);
        this.projectsModule = new ProjectsModule(this, this.api);
        this.dashboardModule = new DashboardModule(this, this.tasksModule, this.clientsModule);
        this.calendarModule = new CalendarModule(this, this.api);
        this.dragDrop = new DragDropModule(this);
        
        this.tasks = [];
        this.columns = [];
        this.allTasks = [];
        this.projects = [];
        this.isLoading = false;
        this.notifications = this.loadNotifications();
        this.unreadCount = 0;
        this.currentTheme = 'light';
        
        this.init();
    }

    // Инициализация
    
    async init() {
        try {
            const token = this.auth.getToken();
            if (!token) {
                this.auth.showAuthForms();
                return;
            }

            const isValid = await this.auth.verifyToken(token);
            if (!isValid) {
                localStorage.removeItem('token');
                this.auth.showAuthForms();
                return;
            }
            await this.loadAppData();
            this.showApp();
            
        } catch (error) {
            this.showError('Ошибка загрузки приложения');
            this.auth.showAuthForms();
        }
    }

    // Загрузка данных
    
    async loadAppData() {
        if (this.isLoading) {
            return;
        }
        
        try {
            this.isLoading = true;
            this.showLoading('Загрузка данных...');

            this.columns = await this.api.loadColumns();
            this.tasks = await this.api.loadTasks();
            this.clients = await this.api.loadClients();
            this.projects = await this.api.loadProjects();
            
            this.allTasks = this.tasks;
            this.hideLoading();
            this.isLoading = false;
            
        } catch (error) {
            this.isLoading = false;
            this.hideLoading();
            throw error;
        }
    }

    // Отображение интерфейса
    
    showApp() {
        console.log('🎨 Отображение главного интерфейса');
        
        const appElement = getElement('app');
        const authElement = getElement('authContainer');
        
        if (appElement) showElement(appElement);
        if (authElement) hideElement(authElement);
        
        const currentUser = this.auth.getCurrentUser();
        if (currentUser) {
            const userSpan = getElement('currentUser');
            if (userSpan) {
                userSpan.textContent = currentUser.username;
            }
            const userAvatar = getElement('userAvatar');
            if (userAvatar) {
                userAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.username)}&background=3b82f6&color=fff`;
            }
        }
        
        this.switchView('kanban');
        
        requestAnimationFrame(() => {
            setTimeout(() => {
                const kanbanView = getElement('kanbanView');
                if (!kanbanView || !kanbanView.classList.contains('active')) {
                    console.warn('Kanban вид не активен, переключаем');
                    this.switchView('kanban');
                }
                
                this.renderColumns();
                this.updateClientFilter();
                this.setupEventListeners();
                this.dragDrop.init();
                this.initNotifications();
                this.setupLanguageSwitcher();
                this.initTheme();
                this.translateDynamicContent();
            }, 100);
        });
    }

    // Управление видами
    
    switchView(viewName) {
        console.log('🔄 Переключение на вид:', viewName);
        
        document.querySelectorAll('.view-content').forEach(view => {
            view.classList.remove('active');
        });
        
        const viewId = `${viewName}View`;
        const targetView = getElement(viewId);
        
        if (targetView) {
            targetView.classList.add('active');
            
            if (viewName === 'dashboard') {
                this.loadDashboardContent().then(() => {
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
            } else if (viewName === 'profile') {
                this.loadProfileContent();
            } else if (viewName === 'settings') {
                this.loadSettingsContent();
            }
        } else {
            console.warn('⚠️ Вид не найден:', viewId);
            const kanbanView = getElement('kanbanView');
            if (kanbanView) {
                kanbanView.classList.add('active');
            }
        }
    }

    // Загрузка контента видов
    
    loadProfileContent() {
        const username = this.auth.getUsername() || 'User';
        const usernameInput = getElement('profileUsernameInput');
        const profileUsername = getElement('profileUsername');
        const profileEmail = getElement('profileEmail');
        const profileEmailInput = getElement('profileEmailInput');
        
        if (usernameInput) {
            usernameInput.value = username;
        }
        if (profileUsername) {
            profileUsername.textContent = username;
        }
        if (profileEmail) {
            profileEmail.textContent = `${username}@example.com`;
        }
        if (profileEmailInput) {
            profileEmailInput.value = `${username}@example.com`;
        }
        
        const tasksCount = getElement('profileTasksCount');
        const clientsCount = getElement('profileClientsCount');
        const projectsCount = getElement('profileProjectsCount');
        
        if (tasksCount) {
            tasksCount.textContent = this.tasks?.length || 0;
        }
        if (clientsCount) {
            clientsCount.textContent = this.clients?.length || 0;
        }
        if (projectsCount) {
            projectsCount.textContent = this.projects?.length || 0;
        }
        
        const profileAvatar = getElement('profileAvatar');
        if (profileAvatar) {
            profileAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=4f46e5&color=fff&size=128`;
        }
    }
    
    loadSettingsContent() {
        const lightBtn = getElement('appThemeLightBtn');
        const darkBtn = getElement('appThemeDarkBtn');
        
        if (lightBtn && darkBtn) {
            if (this.currentTheme === 'light') {
                lightBtn.classList.add('active');
                darkBtn.classList.remove('active');
            } else {
                lightBtn.classList.remove('active');
                darkBtn.classList.add('active');
            }
        }
    }
    
    async loadDashboardContent() {
        if (this.dashboardModule) {
            this.dashboardModule.showDashboard();
        }
        return Promise.resolve();
    }

    async loadClientsContent() {
        const clientsContent = getElement('clientsContent');
        if (!clientsContent) return;
        
        try {
            const loadingText = this.language ? this.language.t('message.loadingClients') : 'Список клиентов загружается...';
            clientsContent.innerHTML = `<div style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin"></i> <p>${loadingText}</p></div>`;
            
            if (!this.clients || this.clients.length === 0) {
                await this.clientsModule.loadClients();
                this.clients = this.clientsModule.clients || [];
            }
            
            this.renderClientsInView();
        } catch (error) {
            console.error('❌ Ошибка загрузки клиентов:', error);
            const errorText = this.language ? this.language.t('message.loadError') : 'Ошибка загрузки данных';
            clientsContent.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--error-color);"><i class="fas fa-exclamation-circle"></i> <p>${errorText}</p></div>`;
        }
    }

    // Рендеринг видов
    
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

        this.setupClientsViewEventListeners();
        
        const addBtnFromEmpty = document.getElementById('addClientFromEmptyState');
        if (addBtnFromEmpty) {
            addBtnFromEmpty.addEventListener('click', () => {
                this.clientsModule.showClientsModal();
            });
        }
    }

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

    // Обработчики событий
    
    setupClientsViewEventListeners() {
        const tableBody = document.getElementById('clientsTableBody');
        if (!tableBody) return;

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
    
    async loadCalendarContent() {
        const calendarView = getElement('calendarView');
        if (!calendarView) return;

        try {
            if (this.calendarModule && !this.calendarModule.calendar) {
                await this.calendarModule.init();
            } else if (this.calendarModule) {
                await this.calendarModule.refresh();
            }
            
            if (this.calendarModule) {
                setTimeout(() => {
                    this.calendarModule.setupEventListeners();
                }, 100);
            }
        } catch (error) {
            console.error('❌ Ошибка загрузки календаря:', error);
        }
    }

    async loadProjectsContent() {
        const projectsView = getElement('projectsView');
        if (!projectsView) return;

        try {
            if (!this.projects || this.projects.length === 0) {
                await this.projectsModule.loadProjects();
                this.projects = this.projectsModule.projects || [];
            }
            
            this.renderProjectsView();
        } catch (error) {
            console.error('❌ Ошибка загрузки проектов:', error);
        }
    }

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
                </div>
            `;
            return;
        }

        projectsContent.innerHTML = `
            <div class="projects-grid">
                ${projects.map(project => this.createProjectCard(project, t)).join('')}
            </div>
        `;

        this.setupProjectsViewEventListeners();
    }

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
                                <span>${escapeHtml(unescapeHtml(client.name || ''))}${client.company ? ` (${escapeHtml(unescapeHtml(client.company || ''))})` : ''}</span>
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

    setupProjectsViewEventListeners() {
        const projectsGrid = document.querySelector('.projects-grid');
        if (!projectsGrid) return;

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

    // Фильтрация
    
    updateClientFilter() {
        const clientFilter = document.getElementById('clientFilter');
        if (!clientFilter || !this.clients) return;
        
        const allClientsText = this.language ? this.language.t('header.allClients') : 'Все клиенты';
        clientFilter.innerHTML = `<option value="" data-i18n="header.allClients">${allClientsText}</option>`;
        
        this.clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = `${unescapeHtml(client.name || '')}${client.company ? ` (${unescapeHtml(client.company || '')})` : ''}`;
            clientFilter.appendChild(option);
        });
        
        // Инициализируем Select2 если доступен
        if (typeof $ !== 'undefined' && $.fn.select2) {
            const placeholderText = this.language ? this.language.t('header.allClients') : 'Все клиенты';
            $(clientFilter).select2({
                theme: 'bootstrap-5',
                width: '100%',
                placeholder: placeholderText,
                allowClear: true
            });
        }
        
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
    
    // Основные обработчики событий
    
    setupEventListeners() {
        console.log('🎯 Установка event listeners');
        
        document.addEventListener('click', (e) => {
            const addBtn = e.target.closest('.add-task-btn');
            if (addBtn) {
                const columnId = parseInt(addBtn.dataset.columnId);
                console.log('➕ Добавить задачу в колонку:', columnId);
                this.tasksModule.showTaskModal(null, columnId);
            }
        });
        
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
                
                document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
            });
        });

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
        
        const profileDropdown = getElement('profileDropdown');
        if (profileDropdown) {
            profileDropdown.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        }
        
        const profileMenuItem = getElement('profileMenuItem');
        if (profileMenuItem) {
            profileMenuItem.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const dropdown = profileDropdown?.querySelector('.profile-dropdown-menu');
                if (dropdown) {
                    dropdown.classList.remove('show');
                }
                this.switchView('profile');
            });
        }
        
        const settingsMenuItem = getElement('settingsMenuItem');
        if (settingsMenuItem) {
            settingsMenuItem.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const dropdown = profileDropdown?.querySelector('.profile-dropdown-menu');
                if (dropdown) {
                    dropdown.classList.remove('show');
                }
                this.switchView('settings');
            });
        }
        
        const taskForm = getElement('taskForm');
        if (taskForm) {
            taskForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.tasksModule.handleTaskSubmit(e.target);
            });
        }
        
        const eventForm = getElement('eventForm');
        if (eventForm) {
            eventForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.calendarModule.handleEventSubmit(e.target);
            });
        }
        
        const projectForm = getElement('projectForm');
        if (projectForm) {
            projectForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.projectsModule.handleProjectSubmit(e.target);
            });
        }
        
        const addProjectBtn = getElement('addProjectBtn');
        if (addProjectBtn) {
            addProjectBtn.addEventListener('click', () => {
                this.projectsModule.showProjectModal();
            });
        }
        
        const closeProjectModal = getElement('closeProjectModal');
        const cancelProjectBtn = getElement('cancelProjectBtn');
        if (closeProjectModal) {
            closeProjectModal.addEventListener('click', () => {
                const modal = document.getElementById('projectModal');
                if (modal) {
                    modal.classList.remove('show');
                }
            });
        }
        if (cancelProjectBtn) {
            cancelProjectBtn.addEventListener('click', () => {
                const modal = document.getElementById('projectModal');
                if (modal) {
                    modal.classList.remove('show');
                }
            });
        }

        const dashboardNavItem = document.querySelector('[data-view="dashboard"]');
        if (dashboardNavItem) {
            dashboardNavItem.addEventListener('click', () => {
                if (this.dashboardModule) {
                    this.dashboardModule.showDashboard();
                }
            });
        }

        const closeDashboardBtn = getElement('closeDashboardModal');
        if (closeDashboardBtn) {
            closeDashboardBtn.addEventListener('click', () => {
                this.dashboardModule.hideDashboard();
            });
        }

        document.addEventListener('click', (e) => {
            if (e.target.closest('.close-btn') || e.target.classList.contains('close-btn')) {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.classList.remove('show');
                }
            }
            
            if (e.target.classList.contains('modal')) {
                e.target.classList.remove('show');
            }
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.modal.show');
                if (openModal) {
                    openModal.classList.remove('show');
                }
            }
        });
    }
    
    // Рендеринг колонок
    
    renderColumns(retryCount = 0) {
        const maxRetries = 5;
        console.log('🏗️ Рендеринг колонок', { 
            columnsCount: this.columns?.length || 0,
            columnsType: typeof this.columns,
            isArray: Array.isArray(this.columns),
            retryCount
        });
        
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
        }
        
        const kanbanView = getElement('kanbanView');
        if (!kanbanView) {
            console.error('❌ Элемент kanbanView не найден в DOM');
            if (retryCount < maxRetries) {
                setTimeout(() => {
                    console.log(`🔄 Повторная попытка рендеринга колонок (попытка ${retryCount + 1}/${maxRetries})`);
                    this.renderColumns(retryCount + 1);
                }, 200);
                return;
            }
            return;
        }
        
        if (!kanbanView.classList.contains('active')) {
            console.warn('⚠️ Kanban вид не активен, переключаемся на него', { 
                exists: !!kanbanView,
                isActive: kanbanView.classList.contains('active'),
                retryCount 
            });
            this.switchView('kanban');
            if (retryCount < maxRetries) {
                setTimeout(() => {
                    console.log(`🔄 Повторная попытка рендеринга колонок после переключения вида (попытка ${retryCount + 1}/${maxRetries})`);
                    this.renderColumns(retryCount + 1);
                }, 200);
                return;
            }
        }
        
        let container = getElement('columnsContainer');
        
        if (!container) {
            container = document.getElementById('columnsContainer');
        }
        
        if (!container) {
            container = document.querySelector('#columnsContainer');
        }
        
        if (!container && kanbanView) {
            container = kanbanView.querySelector('#columnsContainer');
        }
        
        if (!container) {
            console.error('❌ Элемент columnsContainer не найден в DOM', { 
                retryCount,
                kanbanViewExists: !!kanbanView,
                kanbanViewActive: kanbanView?.classList.contains('active'),
                kanbanViewHTML: kanbanView ? kanbanView.innerHTML.substring(0, 200) : 'N/A'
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
        
        if (container.offsetParent === null) {
            console.warn('⚠️ Контейнер скрыт, делаем видимым');
            const kanbanViewContainer = container.closest('#kanbanView');
            if (kanbanViewContainer) {
                kanbanViewContainer.style.display = '';
                kanbanViewContainer.classList.add('active');
            }
        }
        
        container.innerHTML = '';
        
        this.columns.forEach(column => {
            const columnElement = this.createColumnElement(column);
            container.appendChild(columnElement);
        });
        
        console.log('✅ Колонки отрендерены:', this.columns.length);
    }
    
    createColumnElement(column) {
        const columnDiv = document.createElement('div');
        columnDiv.className = 'column';
        columnDiv.dataset.columnId = column.id;
        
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
    
    // Управление колонками
    
    showColumnModal(column = null) {
        let modal = getElement('columnModal');
        if (!modal) {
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
        
        const form = getElement('columnForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleColumnSubmit(e.target);
            });
        }
        
        const closeBtn = getElement('columnModalCloseBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                const modal = getElement('columnModal');
                if (modal) modal.classList.remove('show');
            });
        }
        
        const cancelBtn = getElement('columnModalCancelBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                const modal = getElement('columnModal');
                if (modal) modal.classList.remove('show');
            });
        }
        
        const modal = getElement('columnModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('show');
                }
            });
        }
    }
    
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
                await this.api.updateColumn(parseInt(columnId), { name });
                const t = this.language ? this.language.t.bind(this.language) : (key) => key;
                this.showNotification(t('column.updated'), 'success');
            } else {
                await this.api.createColumn({ name });
                const t = this.language ? this.language.t.bind(this.language) : (key) => key;
                this.showNotification(t('column.created'), 'success');
            }
            
            const modal = getElement('columnModal');
            if (modal) modal.classList.remove('show');
            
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
            
            if (message.includes('миграц') || message.includes('migrate')) {
                alert('Необходимо обновить базу данных. Обратитесь к администратору или запустите миграцию на сервере.');
            }
        }
    }
    
    async deleteColumn(columnId) {
        try {
            await this.api.deleteColumn(columnId);
            const t = this.language ? this.language.t.bind(this.language) : (key) => key;
            this.showNotification(t('column.deleted'), 'success');
            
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
    
    // Создание элементов
    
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
                        ${escapeHtml(unescapeHtml(task.client_name || ''))}
                        ${task.client_company ? `<span class="task-company"> (${escapeHtml(unescapeHtml(task.client_company || ''))})</span>` : ''}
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
    
    // Утилиты
    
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

    // Язык и тема
    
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
        
        languageBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            console.log('🔘 Клик по кнопке языка');
            const isOpen = languageDropdown.classList.contains('show');
            languageDropdown.classList.toggle('show');
            console.log('📋 Dropdown:', isOpen ? 'закрыт' : 'открыт');
        });
        
        document.addEventListener('click', (e) => {
            if (languageBtn && languageDropdown && 
                !languageBtn.contains(e.target) && 
                !languageDropdown.contains(e.target)) {
                languageDropdown.classList.remove('show');
            }
        });
        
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
                this.translateDynamicContent();
            } else {
                console.error('❌ Ошибка переключения языка');
            }
        });
        
        if (this.language) {
            this.language.updateLanguageSwitcher();
            console.log('✅ Инициализация переключателя языка завершена');
        }
    }
    
    translateDynamicContent() {
        if (!this.language) return;
        
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            element.placeholder = this.language.t(key);
        });
        
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            element.title = this.language.t(key);
        });
        
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            if (element.tagName === 'INPUT' && (element.type === 'submit' || element.type === 'button')) {
                element.value = this.language.t(key);
            } else if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
            } else if (element.tagName === 'OPTION') {
                element.textContent = this.language.t(key);
            } else {
                element.textContent = this.language.t(key);
            }
        });
        
        // Обновляем placeholder Select2 для фильтра клиентов
        const clientFilter = document.getElementById('clientFilter');
        if (clientFilter && typeof $ !== 'undefined' && $.fn.select2) {
            const placeholderText = this.language.t('header.allClients');
            if ($(clientFilter).hasClass('select2-hidden-accessible')) {
                $(clientFilter).select2('destroy');
                $(clientFilter).select2({
                    theme: 'bootstrap-5',
                    width: '100%',
                    placeholder: placeholderText,
                    allowClear: true
                });
            }
        }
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
        
        if (notificationsBtn) {
            notificationsBtn.addEventListener('click', () => {
                this.toggleNotificationsPanel();
            });
        }
        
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
        
        if (markAllReadBtn) {
            markAllReadBtn.addEventListener('click', () => {
                this.markAllNotificationsRead();
            });
        }
        
        if (clearAllBtn) {
            clearAllBtn.addEventListener('click', () => {
                this.clearAllNotifications();
            });
        }
        
        this.updateNotificationsDisplay();
        this.updateNotificationBadge();
    }
    
    /**
     * Инициализация темы приложения
     */
    initTheme() {
        // Загружаем сохраненную тему
        const savedTheme = localStorage.getItem('appTheme') || 'light';
        this.setTheme(savedTheme);
        
        this.setupThemeToggle();
    }
    
    setupThemeToggle() {
        const lightBtn = getElement('appThemeLightBtn');
        const darkBtn = getElement('appThemeDarkBtn');
        
        if (!lightBtn || !darkBtn) return;
        
        this.updateThemeButtons();
        
        lightBtn.addEventListener('click', () => {
            this.setTheme('light');
        });
        
        darkBtn.addEventListener('click', () => {
            this.setTheme('dark');
        });
    }
    
    setTheme(theme) {
        this.currentTheme = theme;
        
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('appTheme', theme);
        this.updateThemeButtons();
        
        if (this.dashboardModule) {
            this.dashboardModule.setTheme(theme);
        }
        
        console.log('✅ Тема приложения установлена:', theme);
    }
    
    updateThemeButtons() {
        const lightBtn = getElement('appThemeLightBtn');
        const darkBtn = getElement('appThemeDarkBtn');
        
        if (!lightBtn || !darkBtn) return;
        
        if (this.currentTheme === 'light') {
            lightBtn.classList.add('active');
            darkBtn.classList.remove('active');
        } else {
            darkBtn.classList.add('active');
            lightBtn.classList.remove('active');
        }
    }
    
    getTheme() {
        return this.currentTheme;
    }

    loadNotifications() {
        try {
            const stored = localStorage.getItem('appNotifications');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Ошибка загрузки уведомлений:', error);
            return [];
        }
    }

    saveNotifications() {
        try {
            localStorage.setItem('appNotifications', JSON.stringify(this.notifications));
        } catch (error) {
            console.error('Ошибка сохранения уведомлений:', error);
        }
    }

    addNotificationToList(message, type = 'info') {
        const notification = {
            id: Date.now(),
            message: message,
            type: type,
            read: false,
            timestamp: new Date().toISOString()
        };
        
        this.notifications.unshift(notification);
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }
        
        this.saveNotifications();
        this.updateNotificationsDisplay();
        this.updateNotificationBadge();
    }

    showNotification(message, type = 'info') {
        console.log(`📢 Уведомление (${type}):`, message);
        
        this.addNotificationToList(message, type);
        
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

    closeNotificationsPanel() {
        const panel = getElement('notificationsPanel');
        const overlay = getElement('notificationsPanelOverlay');
        
        if (panel) panel.classList.remove('open');
        if (overlay) overlay.classList.remove('active');
    }
    
    markNotificationRead(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (notification && !notification.read) {
            notification.read = true;
            this.saveNotifications();
            this.updateNotificationsDisplay();
            this.updateNotificationBadge();
        }
    }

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
            confirmButtonText: t('notification.clearAll') || 'Очистить',
            onConfirm: () => {
                this.notifications = [];
                this.saveNotifications();
                this.updateNotificationsDisplay();
                this.updateNotificationBadge();
                this.showNotification(t('notification.cleared') || 'Все уведомления очищены', 'success');
            }
        });
    }

    showConfirmModal({ title, message, type = 'warning', onConfirm, onCancel, confirmButtonText }) {
        const existingModal = document.getElementById('confirmModal');
        if (existingModal) {
            existingModal.remove();
        }

        const t = this.language ? this.language.t.bind(this.language) : (key) => key;
        
        const modal = document.createElement('div');
        modal.id = 'confirmModal';
        modal.className = 'confirm-modal';
        
        const iconClass = {
            'warning': 'fas fa-exclamation-triangle',
            'danger': 'fas fa-exclamation-circle',
            'info': 'fas fa-info-circle'
        }[type] || 'fas fa-question-circle';
        
        const iconBgClass = type || 'warning';
        
        const confirmText = confirmButtonText || t('common.confirm') || 'Подтвердить';
        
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
                        ${confirmText}
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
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
    // Очищаем URL от чувствительных параметров
    if (window.location.search.includes('username') || window.location.search.includes('password')) {
        const url = new URL(window.location);
        url.searchParams.delete('username');
        url.searchParams.delete('password');
        window.history.replaceState({}, '', url);
    }
    
    fetch('/api/test')
        .then(response => {
            if (response.ok) {
                new ClientFlowApp();
            } else {
                throw new Error(`API недоступен: ${response.status}`);
            }
        })
        .catch(error => {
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


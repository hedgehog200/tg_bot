/**
 * Система интернационализации (i18n)
 * Поддержка русского и английского языков
 */

const translations = {
    ru: {
        // Общие
        'common.save': 'Сохранить',
        'common.cancel': 'Отмена',
        'common.delete': 'Удалить',
        'common.edit': 'Редактировать',
        'common.close': 'Закрыть',
        'common.search': 'Поиск',
        'common.loading': 'Загрузка...',
        'common.error': 'Ошибка',
        'common.success': 'Успешно',
        
        // Навигация
        'nav.kanban': 'Kanban',
        'nav.dashboard': 'Dashboard',
        'nav.clients': 'Клиенты',
        'nav.calendar': 'Календарь',
        'nav.projects': 'Проекты',
        'nav.profile': 'Профиль',
        'nav.settings': 'Настройки',
        
        // Аутентификация
        'auth.login': 'Войти',
        'auth.register': 'Зарегистрироваться',
        'auth.logout': 'Выйти',
        'auth.username': 'Логин',
        'auth.password': 'Пароль',
        'auth.loginTitle': 'Вход в систему',
        'auth.registerTitle': 'Регистрация',
        'auth.noAccount': 'Нет аккаунта?',
        'auth.hasAccount': 'Уже есть аккаунт?',
        'auth.welcome': 'Добро пожаловать!',
        'auth.loginSuccess': 'Добро пожаловать!',
        'auth.registerSuccess': 'Регистрация успешна!',
        'auth.tagline': 'Управляйте своими клиентами эффективно',
        'auth.minUsernameChars': 'Минимум {count} символа',
        'auth.minPasswordChars': 'Минимум {count} символов',
        'auth.loginError': 'Ошибка входа',
        'auth.registerError': 'Ошибка регистрации',
        'auth.usernameMinError': 'Логин должен содержать минимум {count} символа',
        'auth.passwordMinError': 'Пароль должен содержать минимум {count} символов',
        
        // Задачи (Tasks)
        'task.add': 'Добавить задачу',
        'task.create': 'Создать задачу',
        'task.edit': 'Редактировать задачу',
        'task.delete': 'Удалить задачу',
        'task.title': 'Название задачи',
        'task.description': 'Описание',
        'task.column': 'Колонка',
        'task.client': 'Клиент',
        'task.amount': 'Сумма сделки',
        'task.eventDate': 'Дата и время встречи',
        'task.project': 'Проект',
        'task.noProject': 'Без проекта',
        'client.select': '-- Выберите клиента --',
        'task.deleteConfirm': 'Удалить эту задачу?',
        'task.created': 'Задача создана',
        'task.updated': 'Задача обновлена',
        'task.deleted': 'Задача удалена',
        'task.moved': 'Задача успешно перемещена',
        'task.error': 'Ошибка при работе с задачей',
        
        // Колонки
        'column.add': 'Добавить колонку',
        'column.create': 'Создать колонку',
        'column.edit': 'Редактировать колонку',
        'column.delete': 'Удалить колонку',
        'column.name': 'Название колонки',
        'column.deleteConfirm': 'Нельзя удалить колонку, содержащую задачи',
        'column.created': 'Колонка создана',
        'column.updated': 'Колонка обновлена',
        'column.deleted': 'Колонка удалена',
        'column.select': 'Выберите колонку',
        
        // Клиенты
        'client.add': 'Добавить клиента',
        'client.create': 'Создать клиента',
        'client.edit': 'Редактировать клиента',
        'client.delete': 'Удалить клиента',
        'client.name': 'Имя',
        'client.email': 'Email',
        'client.phone': 'Телефон',
        'client.company': 'Компания',
        'client.empty': 'Нет клиентов',
        'client.created': 'Клиент успешно сохранен',
        'client.updated': 'Клиент обновлен',
        'client.deleted': 'Клиент успешно удален',
        'client.error': 'Ошибка при работе с клиентом',
        
        // Уведомления
        'notification.title': 'Уведомления',
        'notification.empty': 'Нет уведомлений',
        'notification.markAllRead': 'Отметить все как прочитанные',
        'notification.clearAll': 'Очистить все',
        'notification.clearConfirmTitle': 'Очистить все уведомления?',
        'notification.clearConfirm': 'Вы уверены, что хотите очистить все уведомления? Это действие нельзя отменить.',
        'notification.cleared': 'Все уведомления очищены',
        
        // Дашборд
        'dashboard.title': 'Dashboard',
        'dashboard.export': 'Export Data',
        'dashboard.exported': 'Данные экспортированы',
        'dashboard.noData': 'Нет данных для экспорта',
        
        // Заголовки
        'header.search': 'Поиск...',
        'header.allClients': 'Все клиенты',
        
        // Сообщения
        'message.required': 'Обязательное поле',
        'message.invalid': 'Неверное значение',
        'message.loadError': 'Ошибка загрузки данных',
        'message.saveError': 'Ошибка сохранения',
        'message.deleteError': 'Ошибка удаления',
        'message.loading': 'Загрузка данных...',
        'message.loadingClients': 'Список клиентов загружается...',
        
        // Клиенты - формы
        'client.form.new': 'Новый клиент',
        'client.form.edit': 'Редактировать клиента',
        'client.form.selectClient': 'Выберите клиента или добавьте нового',
        'client.form.selectClientPlaceholder': '-- Выберите клиента --',
        'client.deleteConfirm': 'Удалить этого клиента?',
        'client.manage': 'Управление клиентами',
        
        // Колонки
        'column.deleteConfirmFull': 'Нельзя удалить колонку, содержащую {count} задач(и). Сначала переместите или удалите задачи.',
        'column.deleteConfirmQuestion': 'Удалить колонку "{name}"?',
        
        // Задачи
        'task.selectClient': '-- Выберите клиента --',
        
        // Общие фразы
        'common.select': 'Выберите',
        'common.or': 'или',
        'common.add': 'добавьте',
        'common.new': 'новый',
        'common.create': 'создать',
        'common.edit': 'редактировать',
        'common.manage': 'Управление',
        
        // Пустые состояния
        'empty.noClients': 'Нет клиентов',
        'empty.selectOrAdd': 'Выберите клиента или добавьте нового',
        
        // Аутентификация
        'auth.loggedOut': 'Вы вышли из системы',
        
        // Дашборд
        'dashboard.loadError': 'Ошибка загрузки данных',
        'dashboard.modalNotFound': 'Модальное окно дашборда не найдено',
        'dashboard.metrics.orders': 'Заказы',
        'dashboard.metrics.approved': 'Одобрено',
        'dashboard.metrics.users': 'Пользователи',
        'dashboard.metrics.subscriptions': 'Подписки',
        'dashboard.metrics.sinceLastMonth': 'с прошлого месяца',
        'dashboard.charts.salesDynamics': 'Динамика продаж',
        'dashboard.charts.userActivity': 'Общая активность пользователей',
        'dashboard.financial.paidInvoices': 'Оплаченные счета',
        'dashboard.financial.fundsReceived': 'Полученные средства',
        'dashboard.financial.currentYear': 'Текущий финансовый год',
        'dashboard.table.customerOrders': 'Заказы клиентов',
        'dashboard.table.profile': 'Профиль',
        'dashboard.table.address': 'Адрес',
        'dashboard.table.date': 'Дата',
        'dashboard.table.status': 'Статус',
        'dashboard.table.price': 'Цена',
        'dashboard.clickToOpen': 'Нажмите на Dashboard в меню, чтобы открыть аналитику',
        
        // Календарь
        'calendar.addEvent': 'Добавить встречу',
        'calendar.today': 'Сегодня',
        'calendar.eventUpdated': 'Встреча обновлена',
        'calendar.updateError': 'Ошибка обновления встречи',
        'calendar.eventCreated': 'Встреча создана',
        'calendar.eventDeleted': 'Встреча удалена',
        
        // Встречи/События
        'event.create': 'Создать встречу',
        'event.edit': 'Редактировать встречу',
        'event.title': 'Название встречи',
        'event.startDate': 'Дата и время начала',
        'event.endDate': 'Дата и время окончания',
        'event.client': 'Клиент',
        'event.project': 'Проект',
        'event.description': 'Описание',
        'event.status': 'Статус',
        'event.amount': 'Сумма',
        'event.noClient': 'Без клиента',
        'event.noProject': 'Без проекта',
        'event.selectStatus': '-- Выберите статус --',
        'event.created': 'Встреча создана',
        'event.updated': 'Встреча обновлена',
        
        // Проекты
        'project.add': 'Добавить проект',
        'project.create': 'Создать проект',
        'project.edit': 'Редактировать проект',
        'project.name': 'Название проекта',
        'project.description': 'Описание',
        'project.client': 'Клиент',
        'project.noClient': 'Без клиента',
        'project.status': 'Статус',
        'project.status.active': 'Активный',
        'project.status.completed': 'Завершен',
        'project.status.cancelled': 'Отменен',
        'project.status.onHold': 'На паузе',
        'project.budget': 'Бюджет',
        'project.startDate': 'Дата начала',
        'project.endDate': 'Дата окончания',
        'project.tasks': 'задач',
        'project.created': 'Проект создан',
        'project.updated': 'Проект обновлен',
        'project.deleted': 'Проект удален',
        'project.error': 'Ошибка при работе с проектом',
        'project.deleteConfirm': 'Удалить проект? Все связанные задачи останутся без проекта.',
        'project.empty': 'Нет проектов',
        'dashboard.csv.id': 'ID',
        'dashboard.csv.name': 'Имя',
        'dashboard.csv.email': 'Email',
        'dashboard.csv.phone': 'Телефон',
        'dashboard.csv.company': 'Компания',
        'dashboard.csv.createdAt': 'Дата создания',
        'dashboard.csv.title': 'Название',
        'dashboard.csv.client': 'Клиент',
        'dashboard.csv.column': 'Колонка',
        'dashboard.csv.amount': 'Сумма',
        'dashboard.csv.date': 'Дата',
        'dashboard.csv.noClient': 'Без клиента'
    },
    
    en: {
        // Common
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.confirm': 'Confirm',
        'common.delete': 'Delete',
        'common.edit': 'Edit',
        'common.close': 'Close',
        'common.search': 'Search',
        'common.loading': 'Loading...',
        'common.error': 'Error',
        'common.success': 'Success',
        
        // Navigation
        'nav.kanban': 'Kanban',
        'nav.dashboard': 'Dashboard',
        'nav.clients': 'Clients',
        'nav.calendar': 'Calendar',
        'nav.projects': 'Projects',
        'nav.profile': 'Profile',
        'nav.settings': 'Settings',
        
        // Authentication
        'auth.login': 'Login',
        'auth.register': 'Register',
        'auth.logout': 'Logout',
        'auth.username': 'Username',
        'auth.password': 'Password',
        'auth.loginTitle': 'Login',
        'auth.registerTitle': 'Registration',
        'auth.noAccount': "Don't have an account?",
        'auth.hasAccount': 'Already have an account?',
        'auth.welcome': 'Welcome!',
        'auth.loginSuccess': 'Welcome!',
        'auth.registerSuccess': 'Registration successful!',
        'auth.tagline': 'Manage your clients efficiently',
        'auth.minUsernameChars': 'Minimum {count} characters',
        'auth.minPasswordChars': 'Minimum {count} characters',
        'auth.loginError': 'Login error',
        'auth.registerError': 'Registration error',
        'auth.usernameMinError': 'Username must be at least {count} characters',
        'auth.passwordMinError': 'Password must be at least {count} characters',
        
        // Tasks
        'task.add': 'Add Task',
        'task.create': 'Create Task',
        'task.edit': 'Edit Task',
        'task.delete': 'Delete Task',
        'task.title': 'Task Title',
        'task.description': 'Description',
        'task.column': 'Column',
        'task.client': 'Client',
        'task.amount': 'Deal Amount',
        'task.eventDate': 'Event Date and Time',
        'task.project': 'Project',
        'task.noProject': 'No Project',
        'client.select': '-- Select Client --',
        'task.deleteConfirm': 'Delete this task?',
        'task.created': 'Task created',
        'task.updated': 'Task updated',
        'task.deleted': 'Task deleted',
        'task.moved': 'Task moved successfully',
        'task.error': 'Error working with task',
        
        // Columns
        'column.add': 'Add Column',
        'column.create': 'Create Column',
        'column.edit': 'Edit Column',
        'column.delete': 'Delete Column',
        'column.name': 'Column Name',
        'column.deleteConfirm': 'Cannot delete column containing tasks',
        'column.created': 'Column created',
        'column.updated': 'Column updated',
        'column.deleted': 'Column deleted',
        'column.select': 'Select Column',
        'column.nameRequired': 'Column name is required',
        
        // Clients
        'client.add': 'Add Client',
        'client.create': 'Create Client',
        'client.edit': 'Edit Client',
        'client.delete': 'Delete Client',
        'client.name': 'Name',
        'client.email': 'Email',
        'client.phone': 'Phone',
        'client.company': 'Company',
        'client.companyPlaceholder': 'Company Name',
        'client.namePlaceholder': 'Enter client name',
        'client.empty': 'No clients',
        'client.created': 'Client saved successfully',
        'client.updated': 'Client updated',
        'client.deleted': 'Client deleted successfully',
        'client.error': 'Error working with client',
        
        // Notifications
        'notification.title': 'Notifications',
        'notification.empty': 'No notifications',
        'notification.markAllRead': 'Mark all as read',
        'notification.clearAll': 'Clear all',
        'notification.clearConfirmTitle': 'Clear all notifications?',
        'notification.clearConfirm': 'Are you sure you want to clear all notifications? This action cannot be undone.',
        'notification.cleared': 'All notifications cleared',
        
        // Dashboard
        'dashboard.title': 'Dashboard',
        'dashboard.export': 'Export Data',
        'dashboard.exported': 'Data exported',
        'dashboard.noData': 'No data to export',
        
        // Headers
        'header.search': 'Search...',
        'header.allClients': 'All Clients',
        
        // Messages
        'message.required': 'Required field',
        'message.invalid': 'Invalid value',
        'message.loadError': 'Error loading data',
        'message.saveError': 'Error saving',
        'message.deleteError': 'Error deleting',
        'message.loading': 'Loading data...',
        'message.loadingClients': 'Loading clients list...',
        
        // Clients - forms
        'client.form.new': 'New Client',
        'client.form.edit': 'Edit Client',
        'client.form.selectClient': 'Select a client or add a new one',
        'client.form.selectClientPlaceholder': '-- Select Client --',
        'client.deleteConfirm': 'Delete this client?',
        'client.manage': 'Manage Clients',
        
        // Columns
        'column.deleteConfirmFull': 'Cannot delete column containing {count} task(s). First move or delete tasks.',
        'column.deleteConfirmQuestion': 'Delete column "{name}"?',
        
        // Tasks
        'task.selectClient': '-- Select Client --',
        
        // Common phrases
        'common.select': 'Select',
        'common.or': 'or',
        'common.add': 'add',
        'common.new': 'new',
        'common.create': 'create',
        'common.edit': 'edit',
        'common.manage': 'Manage',
        
        // Empty states
        'empty.noClients': 'No clients',
        'empty.selectOrAdd': 'Select a client or add a new one',
        
        // Authentication
        'auth.loggedOut': 'You have logged out',
        
        // Dashboard
        'dashboard.loadError': 'Error loading data',
        'dashboard.modalNotFound': 'Dashboard modal not found',
        'dashboard.metrics.orders': 'Orders',
        'dashboard.metrics.approved': 'Approved',
        'dashboard.metrics.users': 'Users',
        'dashboard.metrics.subscriptions': 'Subscriptions',
        'dashboard.metrics.sinceLastMonth': 'since last month',
        'dashboard.charts.salesDynamics': 'Sales dynamics',
        'dashboard.charts.userActivity': 'Overall User Activity',
        'dashboard.financial.paidInvoices': 'Paid Invoices',
        'dashboard.financial.fundsReceived': 'Funds received',
        'dashboard.financial.currentYear': 'Current Financial Year',
        'dashboard.table.customerOrders': 'Customer order',
        'dashboard.table.profile': 'Profile',
        'dashboard.table.address': 'Address',
        'dashboard.table.date': 'Date',
        'dashboard.table.status': 'Status',
        'dashboard.table.price': 'Price',
        'dashboard.clickToOpen': 'Click Dashboard in menu to open analytics',
        
        // Calendar
        'calendar.addEvent': 'Add Event',
        'calendar.today': 'Today',
        'calendar.eventUpdated': 'Event updated',
        'calendar.updateError': 'Error updating event',
        'calendar.eventCreated': 'Event created',
        'calendar.eventDeleted': 'Event deleted',
        
        // Events
        'event.create': 'Create Event',
        'event.edit': 'Edit Event',
        'event.title': 'Event Title',
        'event.startDate': 'Start Date and Time',
        'event.endDate': 'End Date and Time',
        'event.client': 'Client',
        'event.project': 'Project',
        'event.description': 'Description',
        'event.status': 'Status',
        'event.amount': 'Amount',
        'event.noClient': 'No Client',
        'event.noProject': 'No Project',
        'event.selectStatus': '-- Select Status --',
        'event.created': 'Event created',
        'event.updated': 'Event updated',
        
        // Projects
        'project.add': 'Add Project',
        'project.create': 'Create Project',
        'project.edit': 'Edit Project',
        'project.name': 'Project Name',
        'project.description': 'Description',
        'project.client': 'Client',
        'project.noClient': 'No Client',
        'project.status': 'Status',
        'project.status.active': 'Active',
        'project.status.completed': 'Completed',
        'project.status.cancelled': 'Cancelled',
        'project.status.onHold': 'On Hold',
        'project.budget': 'Budget',
        'project.startDate': 'Start Date',
        'project.endDate': 'End Date',
        'project.tasks': 'tasks',
        'project.created': 'Project created',
        'project.updated': 'Project updated',
        'project.deleted': 'Project deleted',
        'project.error': 'Error working with project',
        'project.deleteConfirm': 'Delete project? All related tasks will remain without project.',
        'project.empty': 'No projects',
        'dashboard.csv.id': 'ID',
        'dashboard.csv.name': 'Name',
        'dashboard.csv.email': 'Email',
        'dashboard.csv.phone': 'Phone',
        'dashboard.csv.company': 'Company',
        'dashboard.csv.createdAt': 'Created At',
        'dashboard.csv.title': 'Title',
        'dashboard.csv.client': 'Client',
        'dashboard.csv.column': 'Column',
        'dashboard.csv.amount': 'Amount',
        'dashboard.csv.date': 'Date',
        'dashboard.csv.noClient': 'No Client'
    }
};

/**
 * Класс для управления переводами
 */
export class I18n {
    constructor() {
        this.currentLang = this.loadLanguage() || 'ru';
        this.t = this.translate.bind(this);
    }
    
    /**
     * Загрузить сохраненный язык из localStorage
     */
    loadLanguage() {
        try {
            return localStorage.getItem('appLanguage') || 'ru';
        } catch (error) {
            console.error('Ошибка загрузки языка:', error);
            return 'ru';
        }
    }
    
    /**
     * Сохранить выбранный язык
     */
    saveLanguage(lang) {
        try {
            localStorage.setItem('appLanguage', lang);
            this.currentLang = lang;
        } catch (error) {
            console.error('Ошибка сохранения языка:', error);
        }
    }
    
    /**
     * Получить перевод по ключу
     */
    translate(key, params = {}) {
        const translation = translations[this.currentLang]?.[key] || key;
        
        // Замена параметров в строке
        if (Object.keys(params).length > 0) {
            return translation.replace(/\{(\w+)\}/g, (match, paramKey) => {
                return params[paramKey] || match;
            });
        }
        
        return translation;
    }
    
    /**
     * Установить язык
     */
    setLanguage(lang) {
        if (translations[lang]) {
            this.saveLanguage(lang);
            this.updatePageLanguage();
            return true;
        }
        return false;
    }
    
    /**
     * Получить текущий язык
     */
    getLanguage() {
        return this.currentLang;
    }
    
    /**
     * Получить доступные языки
     */
    getAvailableLanguages() {
        return [
            { code: 'ru', name: 'Русский', flag: '🇷🇺' },
            { code: 'en', name: 'English', flag: '🇬🇧' }
        ];
    }
    
    /**
     * Обновить язык HTML документа
     */
    updatePageLanguage() {
        document.documentElement.lang = this.currentLang;
        if (this.currentLang === 'ar' || this.currentLang === 'he') {
            document.documentElement.dir = 'rtl';
        } else {
            document.documentElement.dir = 'ltr';
        }
    }
}

// Создаем глобальный экземпляр
export const i18n = new I18n();

// Функция для удобного использования
export function t(key, params) {
    return i18n.translate(key, params);
}


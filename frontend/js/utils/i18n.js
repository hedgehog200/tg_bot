// Система интернационализации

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
        
        // Профиль
        'profile.personalInfo': 'Личная информация',
        'profile.username': 'Имя пользователя',
        'profile.email': 'Email',
        'profile.statistics': 'Статистика',
        'profile.tasks': 'Задач',
        'profile.clients': 'Клиентов',
        'profile.projects': 'Проектов',
        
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
        'dashboard.csv.noClient': 'Без клиента',
        
        // Настройки
        'settings.title': 'Настройки',
        'settings.theme.title': 'Тема оформления',
        'settings.theme.light': 'Светлая',
        'settings.theme.dark': 'Темная'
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
        
        // Profile
        'profile.personalInfo': 'Personal Information',
        'profile.username': 'Username',
        'profile.email': 'Email',
        'profile.statistics': 'Statistics',
        'profile.tasks': 'Tasks',
        'profile.clients': 'Clients',
        'profile.projects': 'Projects',
        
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
        'dashboard.csv.noClient': 'No Client',
        
        // Settings
        'settings.title': 'Settings',
        'settings.theme.title': 'Theme',
        'settings.theme.light': 'Light',
        'settings.theme.dark': 'Dark'
    },
    
    zh: {
        // 通用
        'common.save': '保存',
        'common.cancel': '取消',
        'common.confirm': '确认',
        'common.delete': '删除',
        'common.edit': '编辑',
        'common.close': '关闭',
        'common.search': '搜索',
        'common.loading': '加载中...',
        'common.error': '错误',
        'common.success': '成功',
        
        // 导航
        'nav.kanban': '看板',
        'nav.dashboard': '仪表板',
        'nav.clients': '客户',
        'nav.calendar': '日历',
        'nav.projects': '项目',
        'nav.profile': '个人资料',
        'nav.settings': '设置',
        
        // 个人资料
        'profile.personalInfo': '个人信息',
        'profile.username': '用户名',
        'profile.email': '电子邮件',
        'profile.statistics': '统计',
        'profile.tasks': '任务',
        'profile.clients': '客户',
        'profile.projects': '项目',
        
        // 认证
        'auth.login': '登录',
        'auth.register': '注册',
        'auth.logout': '退出',
        'auth.username': '用户名',
        'auth.password': '密码',
        'auth.loginTitle': '登录',
        'auth.registerTitle': '注册',
        'auth.noAccount': '没有账户？',
        'auth.hasAccount': '已有账户？',
        'auth.welcome': '欢迎！',
        'auth.loginSuccess': '欢迎！',
        'auth.registerSuccess': '注册成功！',
        'auth.tagline': '高效管理您的客户',
        'auth.minUsernameChars': '至少 {count} 个字符',
        'auth.minPasswordChars': '至少 {count} 个字符',
        'auth.loginError': '登录错误',
        'auth.registerError': '注册错误',
        'auth.usernameMinError': '用户名必须至少 {count} 个字符',
        'auth.passwordMinError': '密码必须至少 {count} 个字符',
        
        // 任务
        'task.add': '添加任务',
        'task.create': '创建任务',
        'task.edit': '编辑任务',
        'task.delete': '删除任务',
        'task.title': '任务标题',
        'task.description': '描述',
        'task.column': '列',
        'task.client': '客户',
        'task.amount': '交易金额',
        'task.eventDate': '活动日期和时间',
        'task.project': '项目',
        'task.noProject': '无项目',
        'client.select': '-- 选择客户 --',
        'task.deleteConfirm': '删除此任务？',
        'task.created': '任务已创建',
        'task.updated': '任务已更新',
        'task.deleted': '任务已删除',
        'task.moved': '任务已成功移动',
        'task.error': '处理任务时出错',
        
        // 列
        'column.add': '添加列',
        'column.create': '创建列',
        'column.edit': '编辑列',
        'column.delete': '删除列',
        'column.name': '列名',
        'column.deleteConfirm': '无法删除包含任务的列',
        'column.created': '列已创建',
        'column.updated': '列已更新',
        'column.deleted': '列已删除',
        'column.select': '选择列',
        
        // 客户
        'client.add': '添加客户',
        'client.create': '创建客户',
        'client.edit': '编辑客户',
        'client.delete': '删除客户',
        'client.name': '姓名',
        'client.email': '电子邮件',
        'client.phone': '电话',
        'client.company': '公司',
        'client.empty': '无客户',
        'client.created': '客户已成功保存',
        'client.updated': '客户已更新',
        'client.deleted': '客户已成功删除',
        'client.error': '处理客户时出错',
        
        // 通知
        'notification.title': '通知',
        'notification.empty': '无通知',
        'notification.markAllRead': '全部标记为已读',
        'notification.clearAll': '清除全部',
        'notification.clearConfirmTitle': '清除所有通知？',
        'notification.clearConfirm': '您确定要清除所有通知吗？此操作无法撤销。',
        'notification.cleared': '所有通知已清除',
        
        // 仪表板
        'dashboard.title': '仪表板',
        'dashboard.export': '导出数据',
        'dashboard.exported': '数据已导出',
        'dashboard.noData': '没有可导出的数据',
        
        // 标题
        'header.search': '搜索...',
        'header.allClients': '所有客户',
        
        // 消息
        'message.required': '必填字段',
        'message.invalid': '无效值',
        'message.loadError': '加载数据错误',
        'message.saveError': '保存错误',
        'message.deleteError': '删除错误',
        'message.loading': '加载数据...',
        'message.loadingClients': '正在加载客户列表...',
        
        // 客户 - 表单
        'client.form.new': '新客户',
        'client.form.edit': '编辑客户',
        'client.form.selectClient': '选择客户或添加新客户',
        'client.form.selectClientPlaceholder': '-- 选择客户 --',
        'client.deleteConfirm': '删除此客户？',
        'client.manage': '客户管理',
        
        // 列
        'column.deleteConfirmFull': '无法删除包含 {count} 个任务的列。请先移动或删除任务。',
        'column.deleteConfirmQuestion': '删除列 "{name}"？',
        
        // 任务
        'task.selectClient': '-- 选择客户 --',
        
        // 通用短语
        'common.select': '选择',
        'common.or': '或',
        'common.add': '添加',
        'common.new': '新',
        'common.create': '创建',
        'common.edit': '编辑',
        'common.manage': '管理',
        
        // 空状态
        'empty.noClients': '无客户',
        'empty.selectOrAdd': '选择客户或添加新客户',
        
        // 认证
        'auth.loggedOut': '您已退出系统',
        
        // 仪表板
        'dashboard.loadError': '加载数据错误',
        'dashboard.modalNotFound': '未找到仪表板模态窗口',
        'dashboard.metrics.orders': '订单',
        'dashboard.metrics.approved': '已批准',
        'dashboard.metrics.users': '用户',
        'dashboard.metrics.subscriptions': '订阅',
        'dashboard.metrics.sinceLastMonth': '自上月',
        'dashboard.charts.salesDynamics': '销售动态',
        'dashboard.charts.userActivity': '整体用户活动',
        'dashboard.financial.paidInvoices': '已付发票',
        'dashboard.financial.fundsReceived': '收到的资金',
        'dashboard.financial.currentYear': '当前财政年度',
        'dashboard.table.customerOrders': '客户订单',
        'dashboard.table.profile': '个人资料',
        'dashboard.table.address': '地址',
        'dashboard.table.date': '日期',
        'dashboard.table.status': '状态',
        'dashboard.table.price': '价格',
        'dashboard.clickToOpen': '点击菜单中的仪表板以打开分析',
        
        // 日历
        'calendar.addEvent': '添加活动',
        'calendar.today': '今天',
        'calendar.eventUpdated': '活动已更新',
        'calendar.updateError': '更新活动错误',
        'calendar.eventCreated': '活动已创建',
        'calendar.eventDeleted': '活动已删除',
        
        // 活动/事件
        'event.create': '创建活动',
        'event.edit': '编辑活动',
        'event.title': '活动标题',
        'event.startDate': '开始日期和时间',
        'event.endDate': '结束日期和时间',
        'event.client': '客户',
        'event.project': '项目',
        'event.description': '描述',
        'event.status': '状态',
        'event.amount': '金额',
        'event.noClient': '无客户',
        'event.noProject': '无项目',
        'event.selectStatus': '-- 选择状态 --',
        'event.created': '活动已创建',
        'event.updated': '活动已更新',
        
        // 项目
        'project.add': '添加项目',
        'project.create': '创建项目',
        'project.edit': '编辑项目',
        'project.name': '项目名称',
        'project.description': '描述',
        'project.client': '客户',
        'project.noClient': '无客户',
        'project.status': '状态',
        'project.status.active': '活跃',
        'project.status.completed': '已完成',
        'project.status.cancelled': '已取消',
        'project.status.onHold': '暂停',
        'project.budget': '预算',
        'project.startDate': '开始日期',
        'project.endDate': '结束日期',
        'project.tasks': '任务',
        'project.created': '项目已创建',
        'project.updated': '项目已更新',
        'project.deleted': '项目已删除',
        'project.error': '处理项目时出错',
        'project.deleteConfirm': '删除项目？所有相关任务将保留但无项目。',
        'project.empty': '无项目',
        'dashboard.csv.id': 'ID',
        'dashboard.csv.name': '姓名',
        'dashboard.csv.email': '电子邮件',
        'dashboard.csv.phone': '电话',
        'dashboard.csv.company': '公司',
        'dashboard.csv.createdAt': '创建日期',
        'dashboard.csv.title': '标题',
        'dashboard.csv.client': '客户',
        'dashboard.csv.column': '列',
        'dashboard.csv.amount': '金额',
        'dashboard.csv.date': '日期',
        'dashboard.csv.noClient': '无客户',
        
        // 设置
        'settings.title': '设置',
        'settings.theme.title': '主题',
        'settings.theme.light': '浅色',
        'settings.theme.dark': '深色'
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
            { code: 'en', name: 'English', flag: '🇬🇧' },
            { code: 'zh', name: '中文', flag: '🇨🇳' }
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


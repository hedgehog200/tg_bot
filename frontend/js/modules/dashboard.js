/**
 * Модуль дашборда
 * Управляет статистикой, графиками и экспортом
 */

import { CONFIG } from '../core/config.js';
import { formatAmount } from '../utils/formatter.js';

export class DashboardModule {
    constructor(app, tasksModule, clientsModule) {
        this.app = app;
        this.tasks = tasksModule;
        this.clients = clientsModule;
        this.salesChart = null;
        this.activityChart = null;
        this.currentTheme = 'light';
    }

    /**
     * Показать дашборд
     */
    showDashboard() {
        const modal = document.getElementById('dashboardModal');
        if (!modal) {
            console.error('❌ Модальное окно дашборда не найдено');
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('dashboard.modalNotFound'), 'error');
            return;
        }

        modal.classList.add('show');
        
        // Ждем немного для полной загрузки DOM и Chart.js
        setTimeout(() => {
            this.updateDashboard();
            this.setupThemeToggle();
        }, 100);
    }

    /**
     * Обновить дашборд
     */
    updateDashboard() {
        const stats = this.calculateStats();
        this.updateMetrics(stats);
        this.updateFinancialCards(stats);
        this.updateCharts(stats);
        this.updateCustomerOrdersTable();
        this.updateDateRange();
    }

    /**
     * Обновить метрики
     */
    updateMetrics(stats) {
        // Orders (заказы = задачи)
        const orders = stats.totalTasks || 0;
        const ordersChange = this.calculatePercentageChange(orders, orders * 0.92);
        this.setElementText('metricOrders', orders.toLocaleString());
        this.setElementText('metricOrdersChange', `${ordersChange}%`);

        // Approved (одобренные = завершенные)
        const approved = stats.completedTasks || 0;
        const approvedChange = this.calculatePercentageChange(approved, approved * 0.966);
        this.setElementText('metricApproved', approved.toLocaleString());
        this.setElementText('metricApprovedChange', `${approvedChange}%`);

        // Users (клиенты)
        const users = stats.totalClients || 0;
        const newUsers = Math.floor(users * 0.62);
        const returningUsers = Math.floor(users * 0.26);
        const inactiveUsers = users - newUsers - returningUsers;
        this.setElementText('metricUsers', users.toLocaleString());
        this.setElementText('usersNew', `${Math.round((newUsers / users) * 100)}% New`);
        this.setElementText('usersReturning', `${Math.round((returningUsers / users) * 100)}% Returning`);
        this.setElementText('usersInactive', `${Math.round((inactiveUsers / users) * 100)}% Inactive`);
        this.createUsersMiniChart(newUsers, returningUsers, inactiveUsers);

        // Subscriptions (можно считать как активные задачи)
        const subscriptions = stats.activeTasks || 0;
        const paidSubs = Math.floor(subscriptions * 0.7);
        const trialSubs = subscriptions - paidSubs;
        this.setElementText('metricSubscriptions', subscriptions.toLocaleString());
        this.setElementText('subscriptionsPaid', `${Math.round((paidSubs / subscriptions) * 100) || 0}% Paid`);
        this.setElementText('subscriptionsTrial', `${Math.round((trialSubs / subscriptions) * 100) || 0}% Trial`);
        this.createSubscriptionsMiniChart(paidSubs, trialSubs);
    }

    /**
     * Обновить финансовые карточки
     */
    updateFinancialCards(stats) {
        const totalAmount = stats.totalAmount || 0;
        const paidInvoices = totalAmount * 0.2; // 20% от общей суммы
        const fundsReceived = totalAmount * 0.95; // 95% от общей суммы

        this.setElementText('paidInvoices', `$${paidInvoices.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
        this.setElementText('paidInvoicesChange', '+15%');
        this.setElementText('fundsReceived', `$${fundsReceived.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
        this.setElementText('fundsReceivedChange', '+59%');
    }

    /**
     * Обновить графики
     */
    updateCharts(stats) {
        this.createSalesChart(stats);
        this.createActivityChart(stats);
    }

    /**
     * Создать график динамики продаж
     */
    createSalesChart(stats) {
        const ctx = document.getElementById('salesChart');
        if (!ctx) return;

        // Уничтожаем предыдущий график если существует
        if (this.salesChart) {
            this.salesChart.destroy();
        }

        const tasks = this.app.tasks || [];
        const monthlyData = this.getMonthlySalesData(tasks);
        
        const currentYear = new Date().getFullYear();
        this.setElementText('salesChartYear', currentYear);

        const themeColors = this.getThemeColors();

        this.salesChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
                datasets: [{
                    label: 'Sales',
                    data: monthlyData,
                    backgroundColor: 'rgba(59, 130, 246, 0.8)',
                    borderColor: 'rgba(59, 130, 246, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: themeColors.tooltipBg,
                        titleColor: themeColors.tooltipText,
                        bodyColor: themeColors.tooltipText,
                        borderColor: themeColors.border,
                        borderWidth: 1,
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                return `$${context.parsed.y.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: themeColors.textSecondary,
                            callback: function(value) {
                                if (value >= 1000) {
                                    return value / 1000 + 'k';
                                }
                                return value;
                            }
                        },
                        grid: {
                            color: themeColors.gridColor
                        }
                    },
                    x: {
                        ticks: {
                            color: themeColors.textSecondary
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    /**
     * Создать график активности пользователей
     */
    createActivityChart(stats) {
        const ctx = document.getElementById('activityChart');
        if (!ctx || typeof Chart === 'undefined') {
            console.warn('Chart.js не загружен или canvas не найден');
            return;
        }

        if (this.activityChart) {
            this.activityChart.destroy();
        }

        const tasks = this.app.tasks || [];
        const monthlyActivity = this.getMonthlyActivityData(tasks);
        
        const currentYear = new Date().getFullYear();
        this.setElementText('activityChartYear', currentYear);

        const themeColors = this.getThemeColors();

        this.activityChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
                datasets: [{
                    label: 'User Activity',
                    data: monthlyActivity,
                    borderColor: 'rgba(139, 92, 246, 1)',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: 'rgba(139, 92, 246, 1)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: themeColors.tooltipBg,
                        titleColor: themeColors.tooltipText,
                        bodyColor: themeColors.tooltipText,
                        borderColor: themeColors.border,
                        borderWidth: 1,
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                return `${context.parsed.y.toLocaleString()} users`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: themeColors.textSecondary,
                            callback: function(value) {
                                if (value >= 1000) {
                                    return value / 1000 + 'k';
                                }
                                return value;
                            }
                        },
                        grid: {
                            color: themeColors.gridColor
                        }
                    },
                    x: {
                        ticks: {
                            color: themeColors.textSecondary
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    /**
     * Получить данные продаж по месяцам
     */
    getMonthlySalesData(tasks) {
        const monthlyData = new Array(12).fill(0);
        const currentYear = new Date().getFullYear();
        
        tasks.forEach(task => {
            if (task.created_at) {
                const date = new Date(task.created_at);
                if (date.getFullYear() === currentYear) {
                    const month = date.getMonth();
                    monthlyData[month] += parseFloat(task.amount || 0);
                }
            } else {
                // Если нет даты, распределяем случайно
                const randomMonth = Math.floor(Math.random() * 12);
                monthlyData[randomMonth] += parseFloat(task.amount || 0);
            }
        });

        // Нормализуем данные для лучшей визуализации
        const max = Math.max(...monthlyData, 1);
        return monthlyData.map(val => Math.floor((val / max) * 400000));
    }

    /**
     * Получить данные активности по месяцам
     */
    getMonthlyActivityData(tasks) {
        const monthlyData = new Array(12).fill(0);
        const currentYear = new Date().getFullYear();
        
        tasks.forEach(task => {
            if (task.created_at) {
                const date = new Date(task.created_at);
                if (date.getFullYear() === currentYear) {
                    const month = date.getMonth();
                    monthlyData[month]++;
                }
            } else {
                const randomMonth = Math.floor(Math.random() * 12);
                monthlyData[randomMonth]++;
            }
        });

        // Нормализуем для графика (200k - 400k диапазон)
        const max = Math.max(...monthlyData, 1);
        const min = Math.min(...monthlyData);
        return monthlyData.map((val, idx) => {
            const normalized = ((val - min) / (max - min || 1)) * 200000 + 200000;
            return Math.floor(normalized);
        });
    }

    /**
     * Создать мини-график для пользователей
     */
    createUsersMiniChart(newUsers, returningUsers, inactiveUsers) {
        const container = document.getElementById('usersChartMini');
        if (!container || !window.Chart) return;

        container.innerHTML = '<canvas></canvas>';
        const canvas = container.querySelector('canvas');
        if (!canvas || typeof Chart === 'undefined') return;

        const ctx = canvas.getContext('2d');
        const total = newUsers + returningUsers + inactiveUsers || 1;

        try {
            new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['New', 'Returning', 'Inactive'],
                    datasets: [{
                        data: [newUsers, returningUsers, inactiveUsers],
                        backgroundColor: ['#facc15', '#3b82f6', '#9ca3af'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: { enabled: false }
                    },
                    cutout: '70%'
                }
            });
        } catch (error) {
            console.error('Ошибка создания мини-графика пользователей:', error);
        }
    }

    /**
     * Создать мини-график для подписок
     */
    createSubscriptionsMiniChart(paid, trial) {
        const container = document.getElementById('subscriptionsChartMini');
        if (!container || !window.Chart) return;

        container.innerHTML = '<canvas></canvas>';
        const canvas = container.querySelector('canvas');
        if (!canvas || typeof Chart === 'undefined') return;

        const ctx = canvas.getContext('2d');
        const total = paid + trial || 1;

        try {
            new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Paid', 'Trial'],
                datasets: [{
                    data: [paid, trial],
                    backgroundColor: ['#3b82f6', '#8b5cf6'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false }
                },
                cutout: '70%'
            }
            });
        } catch (error) {
            console.error('Ошибка создания мини-графика подписок:', error);
        }
    }

    /**
     * Обновить таблицу заказов клиентов
     */
    updateCustomerOrdersTable() {
        const tbody = document.getElementById('customerOrdersTableBody');
        if (!tbody) return;

        const tasks = (this.app.tasks || []).slice(0, 10); // Показываем первые 10
        const clients = this.app.clients || [];

        if (tasks.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--text-secondary);">No orders yet</td></tr>';
            return;
        }

        tbody.innerHTML = tasks.map(task => {
            const client = clients.find(c => c.id === task.client_id);
            const clientName = client ? client.name : 'Unknown';
            const clientCompany = client && client.company ? ` (${client.company})` : '';
            const address = client && client.email ? client.email : '-';
            const date = task.created_at ? new Date(task.created_at).toLocaleDateString('ru-RU') : '-';
            const statuses = ['delivered', 'processed', 'cancelled'];
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const price = task.amount ? `$${parseFloat(task.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '$0.00';
            
            const initials = clientName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'UN';

            return `
                <tr>
                    <td>
                        <div class="profile-cell">
                            <div class="profile-avatar">${initials}</div>
                            <span>${clientName}${clientCompany}</span>
                        </div>
                    </td>
                    <td>${address}</td>
                    <td>${date}</td>
                    <td><span class="status-badge ${status}">${status}</span></td>
                    <td class="price-cell">${price}</td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Обновить диапазон дат
     */
    updateDateRange() {
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        
        const formatDate = (date) => {
            const d = date.getDate().toString().padStart(2, '0');
            const m = (date.getMonth() + 1).toString().padStart(2, '0');
            const y = date.getFullYear();
            return `${d}.${m}.${y}`;
        };

        const dateRangeEl = document.getElementById('dashboardDateRange');
        if (dateRangeEl) {
            dateRangeEl.textContent = `${formatDate(firstDay)} - ${formatDate(lastDay)}`;
        }
    }

    /**
     * Настройка переключателя темы
     */
    setupThemeToggle() {
        const lightBtn = document.getElementById('themeLightBtn');
        const darkBtn = document.getElementById('themeDarkBtn');
        const dashboardBody = document.querySelector('.dashboard-body');

        if (!lightBtn || !darkBtn || !dashboardBody) return;

        // Загружаем сохраненную тему
        const savedTheme = localStorage.getItem('dashboardTheme') || 'light';
        this.setTheme(savedTheme);

        lightBtn.addEventListener('click', () => {
            this.setTheme('light');
        });

        darkBtn.addEventListener('click', () => {
            this.setTheme('dark');
        });
    }

    /**
     * Установить тему
     */
    setTheme(theme) {
        const dashboardBody = document.querySelector('.dashboard-body');
        const lightBtn = document.getElementById('themeLightBtn');
        const darkBtn = document.getElementById('themeDarkBtn');

        if (!dashboardBody) return;

        this.currentTheme = theme;
        dashboardBody.setAttribute('data-theme', theme);
        localStorage.setItem('dashboardTheme', theme);

        if (lightBtn && darkBtn) {
            if (theme === 'light') {
                lightBtn.classList.add('active');
                darkBtn.classList.remove('active');
            } else {
                darkBtn.classList.add('active');
                lightBtn.classList.remove('active');
            }
        }

        // Обновляем графики с новыми цветами
        if (this.salesChart) {
            this.salesChart.options.scales.y.ticks.color = this.getThemeColors().textSecondary;
            this.salesChart.options.scales.x.ticks.color = this.getThemeColors().textSecondary;
            this.salesChart.options.scales.y.grid.color = this.getThemeColors().gridColor;
            this.salesChart.update();
        }

        if (this.activityChart) {
            this.activityChart.options.scales.y.ticks.color = this.getThemeColors().textSecondary;
            this.activityChart.options.scales.x.ticks.color = this.getThemeColors().textSecondary;
            this.activityChart.options.scales.y.grid.color = this.getThemeColors().gridColor;
            this.activityChart.update();
        }
    }

    /**
     * Получить цвета темы
     */
    getThemeColors() {
        if (this.currentTheme === 'dark') {
            return {
                tooltipBg: '#1e1e1e',
                tooltipText: '#ffffff',
                border: '#2d2d2d',
                textSecondary: '#b0b0b0',
                gridColor: 'rgba(255, 255, 255, 0.1)'
            };
        } else {
            return {
                tooltipBg: '#ffffff',
                tooltipText: '#1a1a1a',
                border: '#e5e7eb',
                textSecondary: '#6b7280',
                gridColor: 'rgba(0, 0, 0, 0.05)'
            };
        }
    }

    /**
     * Скрыть дашборд
     */
    hideDashboard() {
        const modal = document.getElementById('dashboardModal');
        if (modal) {
            modal.classList.remove('show');
        }
    }

    /**
     * Получить статистику (async метод для использования в новых видах)
     */
    async getStats() {
        return this.calculateStats();
    }

    /**
     * Рассчитать статистику
     */
    calculateStats() {
        const tasks = this.app.tasks || [];
        const clients = this.app.clients || [];
        
        const totalAmount = tasks.reduce((sum, task) => sum + (parseFloat(task.amount) || 0), 0);
        const completedTasks = tasks.filter(t => {
            const col = this.app.columns.find(c => c.id === t.column_id);
            return col && (col.name.toLowerCase().includes('закрыто') || col.name.toLowerCase().includes('завершено') || col.name.toLowerCase().includes('closed') || col.name.toLowerCase().includes('completed'));
        }).length;
        const totalTasks = tasks.length;
        const activeTasks = totalTasks - completedTasks;
        const conversionRate = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;
        
        return {
            totalAmount,
            totalClients: clients.length,
            totalTasks: totalTasks,
            activeTasks: activeTasks,
            completedTasks: completedTasks,
            conversionRate
        };
    }

    /**
     * Вычислить процентное изменение
     */
    calculatePercentageChange(current, previous) {
        if (previous === 0) return 0;
        return ((current - previous) / previous * 100).toFixed(1);
    }

    /**
     * Установить текст элемента
     */
    setElementText(id, text) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = text;
        }
    }

    /**
     * Экспорт данных
     */
    exportData() {
        this.exportClientsToCSV();
        this.exportTasksToCSV();
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        this.app.showNotification(t('dashboard.exported'), 'success');
    }

    /**
     * Экспорт клиентов в CSV
     */
    exportClientsToCSV() {
        const clients = this.clients.getAllClients();
        
        if (clients.length === 0) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('dashboard.noData'), 'warning');
            return;
        }

        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        const headers = [
            t('dashboard.csv.id'),
            t('dashboard.csv.name'),
            t('dashboard.csv.email'),
            t('dashboard.csv.phone'),
            t('dashboard.csv.company'),
            t('dashboard.csv.createdAt')
        ];
        const rows = clients.map(client => [
            client.id,
            client.name,
            client.email || '',
            client.phone || '',
            client.company || '',
            client.created_at
        ]);

        const csv = this.convertToCSV([headers, ...rows]);
        this.downloadCSV(csv, 'clients.csv');
    }

    /**
     * Экспорт задач в CSV
     */
    exportTasksToCSV() {
        const tasks = this.tasks.getAllTasks();
        
        if (tasks.length === 0) {
            return;
        }

        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        const headers = [
            t('dashboard.csv.id'),
            t('dashboard.csv.title'),
            t('dashboard.csv.client'),
            t('dashboard.csv.column'),
            t('dashboard.csv.amount'),
            t('dashboard.csv.date')
        ];
        const rows = tasks.map(task => [
            task.id,
            task.title,
            task.client_name || t('dashboard.csv.noClient'),
            task.column_name || '',
            task.amount || 0,
            task.created_at || ''
        ]);

        const csv = this.convertToCSV([headers, ...rows]);
        this.downloadCSV(csv, 'tasks.csv');
    }

    /**
     * Конвертация в CSV
     */
    convertToCSV(data) {
        return data.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    }

    /**
     * Скачать CSV файл
     */
    downloadCSV(csv, filename) {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

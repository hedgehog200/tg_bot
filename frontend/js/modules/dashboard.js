import { CONFIG } from '../core/config.js';
import { formatAmount } from '../utils/formatter.js';
import { unescapeHtml } from '../utils/html-unescape.js';

export class DashboardModule {
    constructor(app, tasksModule, clientsModule) {
        this.app = app;
        this.tasks = tasksModule;
        this.clients = clientsModule;
        this.api = app.api;
        this.salesChart = null;
        this.activityChart = null;
        this.currentTheme = 'light';
    }

    //  Основные методы 

    showDashboard() {
        const modal = document.getElementById('dashboardModal');
        if (!modal) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('dashboard.modalNotFound'), 'error');
            return;
        }

        modal.classList.add('show');
        
        setTimeout(async () => {
            await this.updateDashboard();
            if (this.app && this.app.getTheme) {
                this.setTheme(this.app.getTheme());
            }
        }, 100);
    }

    async updateDashboard() {
        try {
            if (this.salesChart) {
                try {
                    this.salesChart.destroy();
                } catch (e) {
                }
                this.salesChart = null;
            }
            
            if (this.activityChart) {
                try {
                    this.activityChart.destroy();
                } catch (e) {
                }
                this.activityChart = null;
            }
            
            const metrics = await this.api.getDashboardMetrics();
            this.updateMetrics(metrics);
            this.updateFinancialCards(metrics.financial);
            
            await this.updateCharts();
            
            this.updateCustomerOrdersTable();
            this.updateDateRange();
        } catch (error) {
            this.app.showNotification('Ошибка загрузки данных дашборда', 'error');
        }
    }

    //  Обновление данных 

    updateMetrics(metrics) {
        const orders = metrics.orders.value || 0;
        const ordersChange = metrics.orders.change || 0;
        this.setElementText('metricOrders', orders.toLocaleString());
        this.setElementText('metricOrdersChange', `${ordersChange}%`);

        const approved = metrics.approved.value || 0;
        const approvedChange = metrics.approved.change || 0;
        this.setElementText('metricApproved', approved.toLocaleString());
        this.setElementText('metricApprovedChange', `${approvedChange}%`);

        const users = metrics.users.value || 0;
        const newUsers = metrics.users.new || 0;
        const returningUsers = metrics.users.returning || 0;
        const inactiveUsers = metrics.users.inactive || 0;
        this.setElementText('metricUsers', users.toLocaleString());
        this.setElementText('usersNew', `${Math.round((newUsers / users) * 100) || 0}% New`);
        this.setElementText('usersReturning', `${Math.round((returningUsers / users) * 100) || 0}% Returning`);
        this.setElementText('usersInactive', `${Math.round((inactiveUsers / users) * 100) || 0}% Inactive`);
        this.createUsersMiniChart(newUsers, returningUsers, inactiveUsers);

        const subscriptions = metrics.subscriptions.value || 0;
        const paidSubs = metrics.subscriptions.paid || 0;
        const trialSubs = metrics.subscriptions.trial || 0;
        this.setElementText('metricSubscriptions', subscriptions.toLocaleString());
        this.setElementText('subscriptionsPaid', `${Math.round((paidSubs / subscriptions) * 100) || 0}% Paid`);
        this.setElementText('subscriptionsTrial', `${Math.round((trialSubs / subscriptions) * 100) || 0}% Trial`);
        this.createSubscriptionsMiniChart(paidSubs, trialSubs);
    }

    updateFinancialCards(financial) {
        const paidInvoices = financial.paidInvoices || 0;
        const fundsReceived = financial.fundsReceived || 0;

        this.setElementText('paidInvoices', `$${paidInvoices.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
        this.setElementText('paidInvoicesChange', '+15%');
        this.setElementText('fundsReceived', `$${fundsReceived.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
        this.setElementText('fundsReceivedChange', '+59%');
    }

    async updateCharts() {
        await this.createSalesChart();
        await this.createActivityChart();
    }

    //  Графики 

    async createSalesChart() {
        const ctx = document.getElementById('salesChart');
        if (!ctx || typeof Chart === 'undefined') return;

        if (this.salesChart) {
            try {
                this.salesChart.destroy();
            } catch (e) {
            }
            this.salesChart = null;
        }
        
        try {
            const existingChart = Chart.getChart(ctx);
            if (existingChart) {
                existingChart.destroy();
            }
        } catch (e) {
        }
        
        await new Promise(resolve => setTimeout(resolve, 50));

        const monthlyData = await this.api.getSalesChartData();
        
        const currentYear = new Date().getFullYear();
        this.setElementText('salesChartYear', currentYear);

        const themeColors = this.getThemeColors();

        try {
            const checkChart = Chart.getChart(ctx);
            if (checkChart) {
                checkChart.destroy();
            }
        } catch (e) {
        }
            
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

    async createActivityChart() {
        const ctx = document.getElementById('activityChart');
        if (!ctx || typeof Chart === 'undefined') {
            return;
        }

        if (this.activityChart) {
            try {
                this.activityChart.destroy();
            } catch (e) {
            }
            this.activityChart = null;
        }
        
        try {
            const existingChart = Chart.getChart(ctx);
            if (existingChart) {
                existingChart.destroy();
            }
        } catch (e) {
        }
        
        await new Promise(resolve => setTimeout(resolve, 50));

        const monthlyActivity = await this.api.getActivityChartData();
        
        const currentYear = new Date().getFullYear();
        this.setElementText('activityChartYear', currentYear);

        const themeColors = this.getThemeColors();

        try {
            const checkChart = Chart.getChart(ctx);
            if (checkChart) {
                checkChart.destroy();
            }
        } catch (e) {
        }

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


    createUsersMiniChart(newUsers, returningUsers, inactiveUsers) {
        const container = document.getElementById('usersChartMini');
        if (!container || !window.Chart) return;

        container.innerHTML = '<canvas></canvas>';
        const canvas = container.querySelector('canvas');
        if (!canvas || typeof Chart === 'undefined') return;

        const ctx = canvas.getContext('2d');
        
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            existingChart.destroy();
        }
        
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
        }
    }

    createSubscriptionsMiniChart(paid, trial) {
        const container = document.getElementById('subscriptionsChartMini');
        if (!container || !window.Chart) return;

        container.innerHTML = '<canvas></canvas>';
        const canvas = container.querySelector('canvas');
        if (!canvas || typeof Chart === 'undefined') return;

        const ctx = canvas.getContext('2d');
        
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            existingChart.destroy();
        }
        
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
        }
    }

    updateCustomerOrdersTable() {
        const tbody = document.getElementById('customerOrdersTableBody');
        if (!tbody) return;

        const tasks = (this.app.tasks || []).slice(0, 10);
        const clients = this.app.clients || [];

        if (tasks.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--text-secondary);">No orders yet</td></tr>';
            return;
        }

        tbody.innerHTML = tasks.map(task => {
            const client = clients.find(c => c.id === task.client_id);
            const clientName = client ? unescapeHtml(client.name || '') : 'Unknown';
            const clientCompany = client && client.company ? ` (${unescapeHtml(client.company || '')})` : '';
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

    setTheme(theme) {
        const dashboardBody = document.querySelector('.dashboard-body');

        if (!dashboardBody) return;

        this.currentTheme = theme;
        dashboardBody.setAttribute('data-theme', theme);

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

    getThemeColors() {
        const theme = (this.app && this.app.getTheme) ? this.app.getTheme() : this.currentTheme;
        
        if (theme === 'dark') {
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

    hideDashboard() {
        const modal = document.getElementById('dashboardModal');
        if (modal) {
            modal.classList.remove('show');
        }
    }

    async getStats() {
        try {
            return await this.api.getDashboardStats();
        } catch (error) {
            throw error;
        }
    }


    setElementText(id, text) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = text;
        }
    }

    //  Экспорт 

    async exportData() {
        try {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            
            const clientsData = await this.api.exportData('clients');
            if (clientsData.data && clientsData.data.length > 0) {
                this.exportToCSV(clientsData.data, 'clients', [
                    'id', 'name', 'email', 'phone', 'company', 'created_at'
                ]);
            }
            
            const tasksData = await this.api.exportData('tasks');
            if (tasksData.data && tasksData.data.length > 0) {
                this.exportToCSV(tasksData.data, 'tasks', [
                    'id', 'title', 'client_id', 'column_id', 'amount', 'created_at'
                ]);
            }
            
            this.app.showNotification(t('dashboard.exported'), 'success');
        } catch (error) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('dashboard.noData'), 'error');
        }
    }

    exportToCSV(data, type, fields) {
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        
        const headers = fields.map(field => {
            const key = `dashboard.csv.${field}`;
            return t(key) || field;
        });
        
        const rows = data.map(item => 
            fields.map(field => item[field] || '')
        );

        const csv = this.convertToCSV([headers, ...rows]);
        this.downloadCSV(csv, `${type}.csv`);
    }

    convertToCSV(data) {
        return data.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    }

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

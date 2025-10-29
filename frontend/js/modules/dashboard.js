/**
 * Модуль дашборда
 * Управляет статистикой и экспортом
 */

import { CONFIG } from '../core/config.js';
import { formatAmount } from '../utils/formatter.js';

export class DashboardModule {
    constructor(app, tasksModule, clientsModule) {
        this.app = app;
        this.tasks = tasksModule;
        this.clients = clientsModule;
    }

    /**
     * Показать дашборд
     */
    showDashboard() {
        const modal = document.getElementById('dashboardModal');
        if (!modal) {
            console.error('❌ Модальное окно дашборда не найдено');
            this.app.showNotification('Модальное окно дашборда не найдено', 'error');
            return;
        }

        const stats = this.calculateStats();
        
        // Обновляем элементы в существующей структуре
        const totalDealAmountEl = document.getElementById('totalDealAmount');
        const totalClientsEl = document.getElementById('totalClients');
        const activeTasksCountEl = document.getElementById('activeTasksCount');
        const conversionRateEl = document.getElementById('conversionRate');
        
        if (totalDealAmountEl) totalDealAmountEl.textContent = formatAmount(stats.totalAmount);
        if (totalClientsEl) totalClientsEl.textContent = stats.clientCount;
        if (activeTasksCountEl) activeTasksCountEl.textContent = stats.activeTasks;
        if (conversionRateEl) conversionRateEl.textContent = stats.conversionRate + '%';

        modal.classList.add('show');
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
            return col && (col.name.toLowerCase().includes('закрыто') || col.name.toLowerCase().includes('завершено'));
        }).length;
        const totalTasks = tasks.length;
        const conversionRate = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;
        
        return {
            totalAmount,
            totalClients: clients.length,
            totalTasks: totalTasks,
            conversionRate
        };
    }

    /**
     * Экспорт данных
     */
    exportData() {
        this.exportClientsToCSV();
        this.exportTasksToCSV();
        this.app.showNotification('Данные экспортированы', 'success');
    }

    /**
     * Экспорт клиентов в CSV
     */
    exportClientsToCSV() {
        const clients = this.clients.getAllClients();
        
        if (clients.length === 0) {
            this.app.showNotification('Нет данных для экспорта', 'warning');
            return;
        }

        const headers = ['ID', 'Имя', 'Email', 'Телефон', 'Компания', 'Дата создания'];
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

        const headers = ['ID', 'Название', 'Клиент', 'Колонка', 'Сумма', 'Дата'];
        const rows = tasks.map(task => [
            task.id,
            task.title,
            task.client_name || 'Без клиента',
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


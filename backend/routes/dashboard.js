const express = require('express');
const dbAsync = require('../utils/dbAsync');
const authenticateToken = require('../middleware/auth');
const corsMiddleware = require('../middleware/cors');
const { logger } = require('../utils/logger');
const { handleDatabaseError } = require('../utils/errorHandler');
const { validateExport } = require('../middleware/validators');
const { dashboardLimiter } = require('../middleware/rateLimiter');
const { logSuspiciousRequest, securityMiddleware } = require('../utils/securityLogger');

const router = express.Router();

router.use(corsMiddleware);

router.use(dashboardLimiter);

router.use(securityMiddleware);

// Константы

const BUSINESS_COEFFICIENTS = {
    ordersChange: 0.92,
    approvedChange: 0.966,
    paidInvoicesRatio: 0.2,
    fundsReceivedRatio: 0.95,
    newUsersRatio: 0.62,
    returningUsersRatio: 0.26,
    paidSubscriptionsRatio: 0.7
};

// Маршруты

router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        
        if (!userId) {
            logSuspiciousRequest(req, 'Попытка получения статистики без userId');
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        const tasks = await dbAsync.all(
            'SELECT * FROM tickets WHERE user_id = ?',
            [userId]
        );

        const clients = await dbAsync.all(
            'SELECT * FROM clients WHERE user_id = ?',
            [userId]
        );

        const columns = await dbAsync.all(
            'SELECT * FROM columns WHERE user_id = ?',
            [userId]
        );

        const totalAmount = tasks.reduce((sum, task) => sum + (parseFloat(task.amount) || 0), 0);
        const completedTasks = tasks.filter(t => {
            const col = columns.find(c => c.id === t.column_id);
            if (!col) return false;
            const colName = col.name.toLowerCase();
            return colName.includes('закрыто') || 
                   colName.includes('завершено') || 
                   colName.includes('closed') || 
                   colName.includes('completed');
        }).length;

        const totalTasks = tasks.length;
        const activeTasks = totalTasks - completedTasks;
        const conversionRate = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;

        res.json({
            totalAmount,
            totalClients: clients.length,
            totalTasks: totalTasks,
            activeTasks: activeTasks,
            completedTasks: completedTasks,
            conversionRate: parseFloat(conversionRate)
        });
    } catch (error) {
        logger.error('Ошибка получения статистики дашборда', error);
        logSuspiciousRequest(req, `Ошибка получения статистики: ${error.message}`);
        handleDatabaseError(error, res);
    }
});

router.get('/metrics', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        
        if (!userId) {
            logSuspiciousRequest(req, 'Попытка получения метрик без userId');
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        const tasks = await dbAsync.all(
            'SELECT * FROM tickets WHERE user_id = ?',
            [userId]
        );
        const clients = await dbAsync.all(
            'SELECT * FROM clients WHERE user_id = ?',
            [userId]
        );
        const columns = await dbAsync.all(
            'SELECT * FROM columns WHERE user_id = ?',
            [userId]
        );

        const totalAmount = tasks.reduce((sum, task) => sum + (parseFloat(task.amount) || 0), 0);
        const completedTasks = tasks.filter(t => {
            const col = columns.find(c => c.id === t.column_id);
            if (!col) return false;
            const colName = col.name.toLowerCase();
            return colName.includes('закрыто') || 
                   colName.includes('завершено') || 
                   colName.includes('closed') || 
                   colName.includes('completed');
        }).length;
        const totalTasks = tasks.length;
        const activeTasks = totalTasks - completedTasks;
        const totalClients = clients.length;

        const orders = totalTasks;
        const ordersChange = calculatePercentageChange(orders, orders * BUSINESS_COEFFICIENTS.ordersChange);

        const approved = completedTasks;
        const approvedChange = calculatePercentageChange(approved, approved * BUSINESS_COEFFICIENTS.approvedChange);

        const users = totalClients;
        const newUsers = Math.floor(users * BUSINESS_COEFFICIENTS.newUsersRatio);
        const returningUsers = Math.floor(users * BUSINESS_COEFFICIENTS.returningUsersRatio);
        const inactiveUsers = users - newUsers - returningUsers;

        const subscriptions = activeTasks;
        const paidSubs = Math.floor(subscriptions * BUSINESS_COEFFICIENTS.paidSubscriptionsRatio);
        const trialSubs = subscriptions - paidSubs;
        const paidInvoices = totalAmount * BUSINESS_COEFFICIENTS.paidInvoicesRatio;
        const fundsReceived = totalAmount * BUSINESS_COEFFICIENTS.fundsReceivedRatio;

        res.json({
            orders: {
                value: orders,
                change: ordersChange
            },
            approved: {
                value: approved,
                change: approvedChange
            },
            users: {
                value: users,
                new: newUsers,
                returning: returningUsers,
                inactive: inactiveUsers
            },
            subscriptions: {
                value: subscriptions,
                paid: paidSubs,
                trial: trialSubs
            },
            financial: {
                paidInvoices,
                fundsReceived,
                totalAmount
            }
        });
    } catch (error) {
        logger.error('Ошибка получения метрик дашборда', error);
        logSuspiciousRequest(req, `Ошибка получения метрик: ${error.message}`);
        handleDatabaseError(error, res);
    }
});

router.get('/charts/sales', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        
        if (!userId) {
            logSuspiciousRequest(req, 'Попытка получения данных графика продаж без userId');
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        const tasks = await dbAsync.all(
            'SELECT * FROM tickets WHERE user_id = ?',
            [userId]
        );

        const monthlyData = getMonthlySalesData(tasks);
        res.json({ data: monthlyData });
    } catch (error) {
        logger.error('Ошибка получения данных графика продаж', error);
        logSuspiciousRequest(req, `Ошибка получения данных графика продаж: ${error.message}`);
        handleDatabaseError(error, res);
    }
});

router.get('/charts/activity', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        
        if (!userId) {
            logSuspiciousRequest(req, 'Попытка получения данных графика активности без userId');
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        const tasks = await dbAsync.all(
            'SELECT * FROM tickets WHERE user_id = ?',
            [userId]
        );

        const monthlyData = getMonthlyActivityData(tasks);
        res.json({ data: monthlyData });
    } catch (error) {
        logger.error('Ошибка получения данных графика активности', error);
        logSuspiciousRequest(req, `Ошибка получения данных графика активности: ${error.message}`);
        handleDatabaseError(error, res);
    }
});

router.post('/export', authenticateToken, validateExport, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        const { type } = req.body;

        if (!userId) {
            logSuspiciousRequest(req, 'Попытка экспорта без userId');
            return res.status(400).json({ error: 'Некорректный токен авторизации' });
        }

        logger.info('Экспорт данных', { userId, type });

        if (type === 'clients') {
            const clients = await dbAsync.all(
                'SELECT * FROM clients WHERE user_id = ?',
                [userId]
            );
            res.json({ data: clients, type: 'clients' });
        } else if (type === 'tasks') {
            const tasks = await dbAsync.all(
                'SELECT * FROM tickets WHERE user_id = ?',
                [userId]
            );
            res.json({ data: tasks, type: 'tasks' });
        } else {
            logSuspiciousRequest(req, `Неверный тип экспорта: ${type}`);
            return res.status(400).json({ error: 'Неверный тип экспорта' });
        }
    } catch (error) {
        logger.error('Ошибка экспорта данных', error);
        logSuspiciousRequest(req, `Ошибка экспорта: ${error.message}`);
        handleDatabaseError(error, res);
    }
});

// Утилиты

function calculatePercentageChange(current, previous) {
    if (previous === 0) return 0;
    return parseFloat(((current - previous) / previous * 100).toFixed(1));
}

function getMonthlySalesData(tasks) {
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
            const randomMonth = Math.floor(Math.random() * 12);
            monthlyData[randomMonth] += parseFloat(task.amount || 0);
        }
    });

    const max = Math.max(...monthlyData, 1);
    return monthlyData.map(val => Math.floor((val / max) * 400000));
}

function getMonthlyActivityData(tasks) {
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

    const max = Math.max(...monthlyData, 1);
    const min = Math.min(...monthlyData);
    return monthlyData.map((val) => {
        const normalized = ((val - min) / (max - min || 1)) * 200000 + 200000;
        return Math.floor(normalized);
    });
}

module.exports = router;


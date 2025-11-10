const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { strictLimiter } = require('../middleware/rateLimiter');
const { logger } = require('../utils/logger');
const dbAsync = require('../utils/dbAsync');
const { handleDatabaseError } = require('../utils/errorHandler');
const { validateProject } = require('../middleware/validators');
const { logAudit } = require('../utils/auditLogger');
const corsMiddleware = require('../middleware/cors');

// Middleware

router.use(corsMiddleware);

// Маршруты

router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id;
        
        const projects = await dbAsync.all(`
            SELECT p.*, 
                   c.name as client_name, 
                   c.email as client_email, 
                   c.company as client_company,
                   COUNT(t.id) as tasks_count,
                   SUM(t.amount) as total_amount
            FROM projects p
            LEFT JOIN clients c ON p.client_id = c.id
            LEFT JOIN tickets t ON t.project_id = p.id
            WHERE p.user_id = ?
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `, [userId]);

        logger.success(`Найдено проектов: ${projects?.length || 0}`);
        
        res.json({
            data: projects || [],
            total: projects?.length || 0
        });
    } catch (error) {
        logger.error('Ошибка при получении проектов', error, { userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        if (isNaN(projectId) || projectId <= 0) {
            return res.status(400).json({ error: 'Invalid project ID' });
        }
        const userId = req.user.userId || req.user.id;

        const project = await dbAsync.get(`
            SELECT p.*, 
                   c.name as client_name, 
                   c.email as client_email, 
                   c.company as client_company,
                   c.phone as client_phone
            FROM projects p
            LEFT JOIN clients c ON p.client_id = c.id
            WHERE p.id = ? AND p.user_id = ?
        `, [projectId, userId]);

        if (!project) {
            return res.status(404).json({ error: 'Проект не найден' });
        }

        const tasks = await dbAsync.all(`
            SELECT t.*, c.name as column_name
            FROM tickets t
            JOIN columns c ON t.column_id = c.id
            WHERE t.project_id = ? AND t.user_id = ?
            ORDER BY t.position ASC
        `, [projectId, userId]);

        project.tasks = tasks || [];

        res.json(project);
    } catch (error) {
        logger.error('Ошибка при получении проекта', error, { projectId: req.params.id });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

router.post('/', authenticateToken, strictLimiter, validateProject, async (req, res) => {
    try {
        const { name, description, client_id, status, start_date, end_date, budget } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.info('Создание нового проекта', { name, client_id });

        const result = await dbAsync.run(`
            INSERT INTO projects (name, description, client_id, user_id, status, start_date, end_date, budget)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            name.trim(),
            description?.trim() || '',
            client_id || null,
            userId,
            status || 'active',
            start_date || null,
            end_date || null,
            budget || 0
        ]);

        logger.success('Проект создан', { projectId: result.lastID });

        logAudit({
            userId: userId,
            entityType: 'project',
            entityId: result.lastID,
            action: 'CREATE',
            newValues: {
                name: name.trim(),
                description: description?.trim() || '',
                client_id: client_id || null,
                status: status || 'active',
                start_date: start_date || null,
                end_date: end_date || null,
                budget: budget || 0
            },
            request: req
        });

        const project = await dbAsync.get(`
            SELECT p.*, 
                   c.name as client_name, 
                   c.email as client_email, 
                   c.company as client_company
            FROM projects p
            LEFT JOIN clients c ON p.client_id = c.id
            WHERE p.id = ?
        `, [result.lastID]);

        res.status(201).json(project);
    } catch (error) {
        logger.error('Ошибка при создании проекта', error, { userId: req.user?.userId });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

router.put('/:id', authenticateToken, strictLimiter, validateProject, async (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        if (isNaN(projectId) || projectId <= 0) {
            return res.status(400).json({ error: 'Invalid project ID' });
        }
        const { name, description, client_id, status, start_date, end_date, budget } = req.body;
        const userId = req.user.userId || req.user.id;

        logger.info('Обновление проекта', { projectId });

        const project = await dbAsync.get(
            "SELECT * FROM projects WHERE id = ? AND user_id = ?",
            [projectId, userId]
        );

        if (!project) {
            logger.warn('Проект не найден или не принадлежит пользователю', { projectId });
            return res.status(404).json({ error: 'Проект не найден' });
        }

        const oldValues = {
            name: project.name,
            description: project.description || '',
            client_id: project.client_id,
            status: project.status,
            start_date: project.start_date,
            end_date: project.end_date,
            budget: project.budget || 0
        };

        const newValues = {
            name: name.trim(),
            description: description?.trim() || '',
            client_id: client_id || null,
            status: status || 'active',
            start_date: start_date || null,
            end_date: end_date || null,
            budget: budget || 0
        };

        const result = await dbAsync.run(`
            UPDATE projects 
            SET name = ?, description = ?, client_id = ?, status = ?, 
                start_date = ?, end_date = ?, budget = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `, [
            name.trim(),
            description?.trim() || '',
            client_id || null,
            status || 'active',
            start_date || null,
            end_date || null,
            budget || 0,
            projectId,
            userId
        ]);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Проект не найден' });
        }

        logger.success('Проект обновлен', { projectId });

        logAudit({
            userId: userId,
            entityType: 'project',
            entityId: projectId,
            action: 'UPDATE',
            oldValues,
            newValues,
            request: req
        });

        const updatedProject = await dbAsync.get(`
            SELECT p.*, 
                   c.name as client_name, 
                   c.email as client_email, 
                   c.company as client_company
            FROM projects p
            LEFT JOIN clients c ON p.client_id = c.id
            WHERE p.id = ?
        `, [projectId]);

        res.json(updatedProject);
    } catch (error) {
        logger.error('Ошибка при обновлении проекта', error, { projectId: req.params.id });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

router.delete('/:id', authenticateToken, strictLimiter, async (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        if (isNaN(projectId) || projectId <= 0) {
            return res.status(400).json({ error: 'Invalid project ID' });
        }
        const userId = req.user.userId || req.user.id;

        logger.info('Удаление проекта', { projectId });

        const project = await dbAsync.get(
            "SELECT * FROM projects WHERE id = ? AND user_id = ?",
            [projectId, userId]
        );

        if (!project) {
            return res.status(404).json({ error: 'Проект не найден' });
        }

        const tasksCount = await dbAsync.get(
            "SELECT COUNT(*) as count FROM tickets WHERE project_id = ?",
            [projectId]
        );

        if (tasksCount && tasksCount.count > 0) {
            return res.status(400).json({ 
                error: `Нельзя удалить проект, содержащий ${tasksCount.count} задач(и). Сначала удалите или переместите задачи.`
            });
        }

        const result = await dbAsync.run(
            "DELETE FROM projects WHERE id = ? AND user_id = ?",
            [projectId, userId]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Проект не найден' });
        }

        logger.success('Проект удален', { projectId });

        logAudit({
            userId: userId,
            entityType: 'project',
            entityId: projectId,
            action: 'DELETE',
            oldValues: {
                name: project.name,
                description: project.description || '',
                client_id: project.client_id
            },
            request: req
        });

        res.json({ message: 'Проект успешно удален' });
    } catch (error) {
        logger.error('Ошибка при удалении проекта', error, { projectId: req.params.id });
        return handleDatabaseError(error, res, process.env.NODE_ENV === 'production');
    }
});

module.exports = router;


/**
 * Модуль Drag & Drop функциональности
 * Управляет перетаскиванием задач между колонками
 */

export class DragDropModule {
    constructor(app) {
        this.app = app;
        this.draggedTask = null;
        this.dropTarget = null;
    }

    /**
     * Инициализация Drag & Drop
     */
    init() {
        console.log('🎯 Инициализация Drag & Drop');
        
        // Добавляем обработчики ко всему документу
        document.addEventListener('dragstart', this.handleDragStart.bind(this));
        document.addEventListener('dragend', this.handleDragEnd.bind(this));
        document.addEventListener('dragover', this.handleDragOver.bind(this));
        document.addEventListener('drop', this.handleDrop.bind(this));
        document.addEventListener('dragleave', this.handleDragLeave.bind(this));
    }

    /**
     * Начало перетаскивания
     */
    handleDragStart(e) {
        const taskCard = e.target.closest('.task-card');
        if (!taskCard) return;
        
        this.draggedTask = {
            element: taskCard,
            id: parseInt(taskCard.dataset.taskId),
            columnId: parseInt(taskCard.closest('.column').dataset.columnId)
        };
        
        taskCard.style.opacity = '0.5';
        taskCard.classList.add('dragging');
        
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', ''); // Для IE
        
        console.log('🎯 Начато перетаскивание:', this.draggedTask);
    }

    /**
     * Конец перетаскивания
     */
    handleDragEnd(e) {
        if (!this.draggedTask) return;
        
        const taskCard = this.draggedTask.element;
        taskCard.style.opacity = '1';
        taskCard.classList.remove('dragging');
        
        // Убираем визуальные эффекты
        document.querySelectorAll('.column').forEach(col => {
            col.classList.remove('drag-over', 'drag-hover');
        });
        
        this.draggedTask = null;
        this.dropTarget = null;
    }

    /**
     * Перетаскивание над элементом
     */
    handleDragOver(e) {
        if (!this.draggedTask) return;
        
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        const column = e.target.closest('.column');
        if (column) {
            const columnId = parseInt(column.dataset.columnId);
            if (columnId !== this.draggedTask.columnId) {
                this.dropTarget = column;
                column.classList.add('drag-over');
            }
        }
        
        const tasksContainer = e.target.closest('.tasks-container');
        if (tasksContainer) {
            tasksContainer.classList.add('drag-hover');
        }
    }

    /**
     * Уход с элемента
     */
    handleDragLeave(e) {
        if (!this.draggedTask) return;
        
        const column = e.target.closest('.column');
        if (column && !column.contains(e.relatedTarget)) {
            column.classList.remove('drag-over');
        }
        
        const tasksContainer = e.target.closest('.tasks-container');
        if (tasksContainer && !tasksContainer.contains(e.relatedTarget)) {
            tasksContainer.classList.remove('drag-hover');
        }
    }

    /**
     * Отпускание задачи
     */
    async handleDrop(e) {
        const draggedTask = this.draggedTask;
        if (!draggedTask) return;
        
        e.preventDefault();
        e.stopPropagation();
        
        const targetColumn = e.target.closest('.column');
        if (!targetColumn) return;
        
        const newColumnId = parseInt(targetColumn.dataset.columnId);
        
        // Убираем визуальные эффекты
        document.querySelectorAll('.column, .tasks-container').forEach(el => {
            el.classList.remove('drag-over', 'drag-hover');
        });
        
        // Если переместили в ту же колонку - ничего не делаем
        if (newColumnId === draggedTask.columnId) {
            console.log('📍 Задача осталась в той же колонке');
            return;
        }
        
        const taskId = draggedTask.id;
        
        console.log('📦 Перемещение задачи:', {
            taskId,
            fromColumn: draggedTask.columnId,
            toColumn: newColumnId
        });
        
        try {
            // Перемещаем задачу на последнюю позицию в новой колонке
            const tasksInColumn = this.app.tasks.filter(t => t.column_id === newColumnId);
            const newPosition = tasksInColumn.length;
            
            // Отправляем запрос на сервер
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('Токен авторизации не найден');
            }
            
            const response = await fetch(`${this.app.api.apiUrl}/tickets/${taskId}/move`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    column_id: newColumnId,
                    position: newPosition
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Ошибка перемещения задачи' }));
                throw new Error(errorData.error || 'Ошибка перемещения задачи');
            }
            
            console.log('✅ Задача перемещена на сервере');
            
            // Обновляем локальное состояние
            const task = this.app.tasks.find(t => t.id === taskId);
            if (task) {
                task.column_id = newColumnId;
                task.position = newPosition;
                console.log('✅ Локальное состояние обновлено');
            }
            
            // Оптимизированное обновление интерфейса - просто перемещаем DOM элемент
            const taskElement = draggedTask.element;
            if (taskElement && taskElement.parentNode) {
                const taskHTML = taskElement.outerHTML;
                const targetContainer = targetColumn.querySelector('.tasks-container');
                
                // Удаляем элемент из старой колонки
                taskElement.remove();
                
                // Добавляем в новую колонку
                targetContainer.insertAdjacentHTML('beforeend', taskHTML);
                
                // Обновляем счетчики
                this.updateColumnCounters();
            } else {
                // Если элемент потерян, просто пересоздаем колонки
                this.app.renderColumns();
            }
            
            // Уведомление
            const t = this.app && this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.showNotification(t('task.moved'), 'success');
            
        } catch (error) {
            console.error('❌ Ошибка перемещения задачи:', error);
            const t = this.app && this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.showNotification(t('task.error') + ': ' + error.message, 'error');
        }
    }
    
    /**
     * Обновить счетчики задач в колонках
     */
    updateColumnCounters() {
        document.querySelectorAll('.column').forEach(column => {
            const columnId = parseInt(column.dataset.columnId);
            const tasksCount = column.querySelectorAll('.task-card').length;
            const counter = column.querySelector('.task-count');
            if (counter) {
                counter.textContent = tasksCount;
            }
        });
    }
    
    /**
     * Показать уведомление
     */
    showNotification(message, type = 'info') {
        const container = document.getElementById('notifications');
        if (!container) return;
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        container.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

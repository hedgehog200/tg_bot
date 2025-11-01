/**
 * Модуль календаря
 * Управляет событиями/встречами в календаре
 */

import { CONFIG } from '../core/config.js';

export class CalendarModule {
    constructor(app, api) {
        this.app = app;
        this.api = api;
        this.calendar = null;
        this.events = [];
    }

    /**
     * Инициализация календаря
     */
    async init() {
        if (typeof FullCalendar === 'undefined') {
            console.error('FullCalendar не загружен');
            return;
        }

        const calendarEl = document.getElementById('calendar');
        if (!calendarEl) {
            console.error('Элемент календаря не найден');
            return;
        }

        // Устанавливаем обработчики перед созданием календаря
        this.setupEventListeners();

        // Создаем календарь
        this.calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            locale: this.app.language?.getCurrentLanguage ? this.app.language.getCurrentLanguage() : (this.app.language?.i18n?.getLanguage ? this.app.language.i18n.getLanguage() : 'ru'),
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
            },
            firstDay: 1, // Понедельник как первый день недели
            height: 'auto',
            editable: true,
            droppable: true,
            selectable: true,
            selectMirror: true,
            dayMaxEvents: true,
            weekends: true,
            eventDisplay: 'block',
            eventTimeFormat: {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            },
            slotMinTime: '08:00:00',
            slotMaxTime: '20:00:00',
            slotDuration: '00:30:00',
            events: async (info, successCallback, failureCallback) => {
                try {
                    await this.loadEvents(info.start, info.end);
                    successCallback(this.events);
                } catch (error) {
                    console.error('Ошибка загрузки событий:', error);
                    failureCallback(error);
                }
            },
            eventClick: (info) => {
                // FullCalendar передает объект info с полем event
                if (info && info.event) {
                    this.handleEventClick(info);
                } else {
                    console.warn('⚠️ Некорректная структура info в eventClick:', info);
                }
            },
            dateClick: (info) => {
                this.handleDateClick(info);
            },
            eventDrop: (info) => {
                this.handleEventDrop(info);
            },
            eventResize: (info) => {
                this.handleEventResize(info);
            },
            eventClassNames: (info) => {
                return this.getEventClassNames(info.event);
            },
            eventContent: (info) => {
                return this.getEventContent(info);
            }
        });

        this.calendar.render();
    }

    /**
     * Загрузить события для календаря
     */
    async loadEvents(start, end) {
        try {
            // Получаем задачи (tickets) которые можно показать как события
            const tasks = this.app.tasks || [];
            const clients = this.app.clients || [];

            this.events = tasks.map(task => {
                const client = clients.find(c => c.id === task.client_id);
                let eventDate = null;

                // Если есть event_date, используем его, иначе created_at
                if (task.event_date) {
                    eventDate = new Date(task.event_date);
                } else if (task.created_at) {
                    eventDate = new Date(task.created_at);
                } else {
                    // Если нет даты, не показываем в календаре
                    return null;
                }

                // Определяем цвет события на основе колонки
                const column = this.app.columns.find(c => c.id === task.column_id);
                const color = this.getEventColor(column);

                return {
                    id: `task-${task.id}`,
                    title: task.title,
                    start: eventDate,
                    end: eventDate, // Можно добавить длительность позже
                    allDay: true, // По умолчанию весь день
                    backgroundColor: color,
                    borderColor: color,
                    textColor: '#ffffff',
                    extendedProps: {
                        taskId: task.id,
                        clientId: task.client_id,
                        clientName: client ? client.name : null,
                        company: client ? client.company : null,
                        amount: task.amount || 0,
                        description: task.description || '',
                        columnId: task.column_id,
                        columnName: column ? column.name : null
                    }
                };
            }).filter(event => event !== null);

            return this.events;
        } catch (error) {
            console.error('Ошибка загрузки событий:', error);
            return [];
        }
    }

    /**
     * Получить цвет события на основе колонки
     */
    getEventColor(column) {
        if (!column) return '#667eea';

        const columnName = column.name.toLowerCase();
        
        // Цвета в зависимости от статуса колонки
        if (columnName.includes('новая') || columnName.includes('new')) {
            return '#3b82f6'; // Синий
        } else if (columnName.includes('в работе') || columnName.includes('in progress')) {
            return '#f59e0b'; // Оранжевый
        } else if (columnName.includes('заверш') || columnName.includes('complete') || columnName.includes('закрыт') || columnName.includes('closed')) {
            return '#10b981'; // Зеленый
        } else if (columnName.includes('отмен') || columnName.includes('cancel')) {
            return '#ef4444'; // Красный
        } else {
            return '#667eea'; // Фиолетовый по умолчанию
        }
    }

    /**
     * Получить CSS классы для события
     */
    getEventClassNames(event) {
        const classes = ['calendar-event'];
        const columnId = event.extendedProps?.columnId;
        const column = this.app.columns.find(c => c.id === columnId);
        
        if (column) {
            const columnName = column.name.toLowerCase();
            if (columnName.includes('заверш') || columnName.includes('complete')) {
                classes.push('event-completed');
            } else if (columnName.includes('отмен') || columnName.includes('cancel')) {
                classes.push('event-cancelled');
            }
        }

        return classes;
    }

    /**
     * Получить контент события
     */
    getEventContent(info) {
        const clientName = info.event.extendedProps?.clientName;
        const amount = info.event.extendedProps?.amount;
        const title = info.event.title;

        return {
            html: `
                <div class="event-content">
                    <div class="event-title">${title}</div>
                    ${clientName ? `<div class="event-client">${clientName}</div>` : ''}
                    ${amount > 0 ? `<div class="event-amount">$${amount.toLocaleString()}</div>` : ''}
                </div>
            `
        };
    }

    /**
     * Обработка клика по событию
     */
    handleEventClick(info) {
        // FullCalendar передает объект info с полем event
        if (!info) {
            console.error('❌ info не определен');
            return;
        }
        
        const event = info.event;
        if (!event) {
            console.error('❌ info.event не определен:', info);
            return;
        }
        
        const taskId = event.extendedProps?.taskId;
        
        console.log('🖱️ Клик по событию календаря:', { 
            eventTitle: event.title, 
            taskId,
            extendedProps: event.extendedProps,
            fullEvent: event
        });
        
        if (taskId) {
            // Находим задачу и показываем модальное окно встречи
            const task = this.app.tasks.find(t => t.id === taskId);
            if (task) {
                this.showEventModal(task);
            } else {
                console.warn('⚠️ Задача не найдена:', taskId);
            }
        } else {
            console.warn('⚠️ У события нет taskId. ExtendedProps:', event.extendedProps);
        }
    }

    /**
     * Обработка клика по дате
     */
    handleDateClick(info) {
        // Показываем модальное окно для создания новой встречи
        this.showEventModal(null, info.dateStr);
    }

    /**
     * Обработка перемещения события
     */
    async handleEventDrop(info) {
        const taskId = info.event.extendedProps?.taskId;
        const newDate = info.event.start;

        if (taskId && newDate) {
            try {
                // Обновляем дату события в задаче
                await this.api.updateTask(taskId, {
                    event_date: newDate.toISOString()
                });

                // Перезагружаем данные
                await this.app.loadAppData();
                
                const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
                this.app.showNotification(t('calendar.eventUpdated'), 'success');
            } catch (error) {
                console.error('Ошибка обновления события:', error);
                info.revert(); // Откатываем изменение
                const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
                this.app.showNotification(t('calendar.updateError'), 'error');
            }
        }
    }

    /**
     * Обработка изменения размера события
     */
    async handleEventResize(info) {
        const taskId = info.event.extendedProps?.taskId;
        const newStart = info.event.start;
        const newEnd = info.event.end;

        if (taskId && newStart) {
            try {
                await this.api.updateTask(taskId, {
                    event_date: newStart.toISOString(),
                    event_end_date: newEnd ? newEnd.toISOString() : null
                });

                await this.app.loadAppData();
                
                const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
                this.app.showNotification(t('calendar.eventUpdated'), 'success');
            } catch (error) {
                console.error('Ошибка изменения размера события:', error);
                info.revert();
                const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
                this.app.showNotification(t('calendar.updateError'), 'error');
            }
        }
    }

    /**
     * Обновить календарь
     */
    async refresh() {
        if (this.calendar) {
            await this.loadEvents();
            this.calendar.refetchEvents();
        }
        // Переустанавливаем обработчики на случай, если DOM изменился
        this.setupEventListeners();
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        console.log('🔧 Настройка обработчиков событий календаря');
        
        // Используем делегирование событий через document для надежности
        // Это гарантирует, что обработчики будут работать даже если DOM еще не готов
        
        // Удаляем старые обработчики если есть
        if (this._eventListenersSet) {
            console.log('⚠️ Обработчики уже установлены, пропускаем');
            return;
        }
        
        // Обработчик для кнопки "Добавить встречу"
        document.addEventListener('click', (e) => {
            const addEventBtn = e.target.closest('#addEventBtn');
            if (addEventBtn) {
                e.preventDefault();
                e.stopPropagation();
                console.log('➕ Клик по кнопке "Добавить встречу"');
                
                if (typeof this.showEventModal === 'function') {
                    this.showEventModal();
                } else {
                    console.error('❌ Метод showEventModal не найден');
                }
            }
        });
        
        // Обработчик для кнопки "Сегодня"
        document.addEventListener('click', (e) => {
            const todayBtn = e.target.closest('#todayBtn');
            if (todayBtn && this.calendar) {
                e.preventDefault();
                e.stopPropagation();
                console.log('📅 Переход на сегодня');
                this.calendar.today();
            }
        });
        
        this._eventListenersSet = true;
        console.log('✅ Обработчики событий календаря установлены');
    }

    /**
     * Показать модальное окно для создания/редактирования встречи
     */
    showEventModal(task = null, dateStr = null) {
        console.log('📝 Показываем модальное окно встречи:', { task: task?.id, dateStr });
        
        // Проверяем наличие модального окна
        const modal = document.getElementById('eventModal');
        const form = document.getElementById('eventForm');
        const modalTitle = document.getElementById('eventModalTitle');
        
        console.log('🔍 Поиск элементов модального окна:', {
            modal: !!modal,
            form: !!form,
            modalTitle: !!modalTitle
        });
        
        if (!modal) {
            console.error('❌ Модальное окно eventModal не найдено. Проверьте, что оно есть в HTML.');
            // Показываем альтернативное уведомление
            if (this.app && typeof this.app.showNotification === 'function') {
                this.app.showNotification('Модальное окно встречи не найдено. Перезагрузите страницу.', 'error');
            }
            return;
        }
        
        if (!form) {
            console.error('❌ Форма eventForm не найдена');
            if (this.app && typeof this.app.showNotification === 'function') {
                this.app.showNotification('Форма встречи не найдена. Перезагрузите страницу.', 'error');
            }
            return;
        }
        
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        
        // Заполняем заголовок
        if (modalTitle) {
            modalTitle.textContent = task ? t('event.edit') : t('event.create');
        }
        
        // Очищаем форму
        form.reset();
        
        // Заполняем селекты
        this.updateEventSelects();
        
        // Если это редактирование, заполняем форму
        if (task) {
            document.getElementById('eventId').value = task.id;
            document.getElementById('eventTitle').value = task.title || '';
            document.getElementById('eventDescription').value = task.description || '';
            document.getElementById('eventColumn').value = task.column_id || '';
            document.getElementById('eventClient').value = task.client_id || '';
            document.getElementById('eventProject').value = task.project_id || '';
            document.getElementById('eventAmount').value = task.amount || 0;
            
            // Устанавливаем даты
            if (task.event_date) {
                const startDate = new Date(task.event_date);
                document.getElementById('eventStartDate').value = startDate.toISOString().slice(0, 16);
            }
            
            if (task.event_end_date) {
                const endDate = new Date(task.event_end_date);
                document.getElementById('eventEndDate').value = endDate.toISOString().slice(0, 16);
            }
        } else if (dateStr) {
            // Если передан dateStr, устанавливаем начальную дату
            const date = new Date(dateStr);
            date.setHours(date.getHours() + 1); // Через час
            document.getElementById('eventStartDate').value = date.toISOString().slice(0, 16);
            
            // Устанавливаем окончание через час после начала
            const endDate = new Date(date);
            endDate.setHours(endDate.getHours() + 1);
            document.getElementById('eventEndDate').value = endDate.toISOString().slice(0, 16);
        } else {
            // По умолчанию устанавливаем дату на сейчас + 1 час
            const now = new Date();
            now.setHours(now.getHours() + 1);
            document.getElementById('eventStartDate').value = now.toISOString().slice(0, 16);
            
            const endDate = new Date(now);
            endDate.setHours(endDate.getHours() + 1);
            document.getElementById('eventEndDate').value = endDate.toISOString().slice(0, 16);
        }
        
        // Открываем модальное окно
        modal.classList.add('show');
        
        // Инициализируем кастомные select после небольшой задержки для гарантии готовности DOM
        setTimeout(() => {
            initAllCustomSelects(modal, { searchable: true });
            
            // Обновляем значения кастомных select если они были установлены
            if (task) {
                const columnEl = document.getElementById('eventColumn');
                const clientEl = document.getElementById('eventClient');
                const projectEl = document.getElementById('eventProject');
                if (columnEl && columnEl.customSelectInstance) columnEl.customSelectInstance.updateValue();
                if (clientEl && clientEl.customSelectInstance) clientEl.customSelectInstance.updateValue();
                if (projectEl && projectEl.customSelectInstance) projectEl.customSelectInstance.updateValue();
            }
        }, 50);
    }

    /**
     * Обновить селекты в форме встречи
     */
    updateEventSelects() {
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        
        // Обновляем селект колонок
        const columnSelect = document.getElementById('eventColumn');
        if (columnSelect && this.app.columns) {
            columnSelect.innerHTML = `<option value="">${t('event.selectStatus')}</option>`;
            this.app.columns.forEach(column => {
                const option = document.createElement('option');
                option.value = column.id;
                option.textContent = column.name;
                columnSelect.appendChild(option);
            });
        }
        
        // Обновляем селект клиентов
        const clientSelect = document.getElementById('eventClient');
        if (clientSelect && this.app.clients) {
            clientSelect.innerHTML = `<option value="">${t('event.noClient')}</option>`;
            this.app.clients.forEach(client => {
                const option = document.createElement('option');
                option.value = client.id;
                option.textContent = `${client.name}${client.company ? ` (${client.company})` : ''}`;
                clientSelect.appendChild(option);
            });
        }
        
        // Обновляем селект проектов
        const projectSelect = document.getElementById('eventProject');
        if (projectSelect && this.app.projects) {
            projectSelect.innerHTML = `<option value="">${t('event.noProject')}</option>`;
            this.app.projects.forEach(project => {
                const option = document.createElement('option');
                option.value = project.id;
                const client = this.app.clients?.find(c => c.id === project.client_id);
                const clientText = client ? ` (${client.name})` : '';
                option.textContent = `${project.name}${clientText}`;
                projectSelect.appendChild(option);
            });
        }
    }

    /**
     * Обработка отправки формы встречи
     */
    async handleEventSubmit(form) {
        try {
            const formData = new FormData(form);
            const eventId = formData.get('id');
            
            const startDate = formData.get('start_date');
            const endDate = formData.get('end_date');
            const columnId = formData.get('column_id');
            const clientId = formData.get('client_id');
            const projectId = formData.get('project_id');
            
            // Валидация
            if (!columnId || columnId === '' || columnId === 'null') {
                throw new Error('Статус обязателен для выбора');
            }
            
            const parsedColumnId = parseInt(columnId);
            if (isNaN(parsedColumnId) || parsedColumnId < 1) {
                throw new Error('Некорректный ID статуса');
            }
            
            // Преобразуем даты в ISO 8601
            let isoStartDate = null;
            if (startDate && startDate !== '') {
                const date = new Date(startDate);
                if (!isNaN(date.getTime())) {
                    isoStartDate = date.toISOString();
                }
            }
            
            let isoEndDate = null;
            if (endDate && endDate !== '') {
                const date = new Date(endDate);
                if (!isNaN(date.getTime())) {
                    isoEndDate = date.toISOString();
                }
            }
            
            const taskData = {
                title: formData.get('title').trim(),
                description: (formData.get('description') || '').trim() || null,
                column_id: parsedColumnId,
                client_id: clientId && clientId !== '' && clientId !== 'null' ? parseInt(clientId) : null,
                project_id: projectId && projectId !== '' && projectId !== 'null' ? parseInt(projectId) : null,
                amount: parseFloat(formData.get('amount')) || 0,
                event_date: isoStartDate,
                event_end_date: isoEndDate
            };
            
            console.log('📝 Данные встречи перед отправкой:', taskData);
            
            if (eventId) {
                await this.app.tasksModule.updateTask(parseInt(eventId), taskData);
            } else {
                await this.app.tasksModule.createTask(taskData);
            }
            
            // Закрываем модальное окно
            const modal = form.closest('.modal');
            if (modal) {
                modal.classList.remove('show');
            }
            
            // Перезагружаем данные
            await this.app.loadAppData();
            
            // Обновляем календарь
            await this.refresh();
            
            // Показываем уведомление
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            const message = eventId ? t('event.updated') : t('event.created');
            this.app.showNotification(message, 'success');
            
        } catch (error) {
            console.error('❌ Ошибка сохранения встречи:', error);
            
            let errorMessage = error.message || 'Ошибка сохранения встречи';
            
            if (error.errors && Array.isArray(error.errors)) {
                const validationErrors = error.errors.map(e => {
                    const field = e.path || e.param || 'поле';
                    const msg = e.msg || e.message || String(e);
                    return `${field}: ${msg}`;
                }).join('; ');
                errorMessage = `Ошибки валидации: ${validationErrors}`;
            }
            
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(errorMessage, 'error');
            alert(errorMessage);
        }
    }

    /**
     * Получить статистику событий для дашборда
     */
    getEventsStats() {
        const events = this.events || [];
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay() + 1); // Понедельник
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6); // Воскресенье
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        return {
            total: events.length,
            today: events.filter(e => {
                const eventDate = new Date(e.start);
                return eventDate.toDateString() === today.toDateString();
            }).length,
            thisWeek: events.filter(e => {
                const eventDate = new Date(e.start);
                return eventDate >= weekStart && eventDate <= weekEnd;
            }).length,
            thisMonth: events.filter(e => {
                const eventDate = new Date(e.start);
                return eventDate >= monthStart && eventDate <= monthEnd;
            }).length,
            upcoming: events.filter(e => {
                const eventDate = new Date(e.start);
                return eventDate > now;
            }).length,
            completed: events.filter(e => {
                const columnId = e.extendedProps?.columnId;
                const column = this.app.columns.find(c => c.id === columnId);
                return column && (column.name.toLowerCase().includes('заверш') || 
                       column.name.toLowerCase().includes('complete') || 
                       column.name.toLowerCase().includes('закрыт') || 
                       column.name.toLowerCase().includes('closed'));
            }).length
        };
    }
}


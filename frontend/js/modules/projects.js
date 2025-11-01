/**
 * Модуль управления проектами
 * Управляет CRUD операциями над проектами и синхронизацией с клиентами
 */

export class ProjectsModule {
    constructor(app, api) {
        this.app = app;
        this.api = api;
        this.projects = [];
    }

    /**
     * Загрузить проекты
     */
    async loadProjects() {
        try {
            this.projects = await this.api.loadProjects();
            return this.projects;
        } catch (error) {
            console.error('❌ Ошибка загрузки проектов:', error);
            return [];
        }
    }

    /**
     * Создать проект
     */
    async createProject(projectData) {
        try {
            const newProject = await this.api.createProject(projectData);
            this.projects.push(newProject);
            
            // Синхронизируем с основным массивом приложения
            if (this.app.projects) {
                this.app.projects.push(newProject);
            }
            
            console.log('✅ Проект создан:', newProject.id);
            return newProject;
        } catch (error) {
            console.error('❌ Ошибка создания проекта:', error);
            throw error;
        }
    }

    /**
     * Обновить проект
     */
    async updateProject(projectId, projectData) {
        try {
            const updatedProject = await this.api.updateProject(projectId, projectData);
            const index = this.projects.findIndex(p => p.id === projectId);
            if (index !== -1) {
                this.projects[index] = updatedProject;
            }
            
            // Синхронизируем с основным массивом приложения
            if (this.app.projects) {
                const appIndex = this.app.projects.findIndex(p => p.id === projectId);
                if (appIndex !== -1) {
                    this.app.projects[appIndex] = updatedProject;
                }
            }
            
            console.log('✅ Проект обновлен:', projectId);
            return updatedProject;
        } catch (error) {
            console.error('❌ Ошибка обновления проекта:', error);
            throw error;
        }
    }

    /**
     * Удалить проект
     */
    async deleteProject(projectId) {
        try {
            await this.api.deleteProject(projectId);
            this.projects = this.projects.filter(p => p.id !== projectId);
            
            // Синхронизируем с основным массивом приложения
            if (this.app.projects) {
                this.app.projects = this.app.projects.filter(p => p.id !== projectId);
            }
            
            console.log('✅ Проект удален:', projectId);
            return true;
        } catch (error) {
            console.error('❌ Ошибка удаления проекта:', error);
            throw error;
        }
    }

    /**
     * Получить проект по ID
     */
    getProjectById(projectId) {
        return this.projects.find(p => p.id === projectId);
    }

    /**
     * Получить проекты клиента
     */
    getProjectsByClient(clientId) {
        return this.projects.filter(p => p.client_id === clientId);
    }

    /**
     * Получить все проекты
     */
    getAllProjects() {
        return this.projects;
    }

    /**
     * Показать модальное окно для создания/редактирования проекта
     */
    showProjectModal(projectId = null, clientId = null) {
        console.log('📝 Показываем модальное окно проекта:', { projectId, clientId });
        
        const modal = document.getElementById('projectModal');
        const form = document.getElementById('projectForm');
        const modalTitle = document.getElementById('projectModalTitle');
        
        if (!modal || !form) {
            console.error('❌ Модальное окно или форма не найдены');
            return;
        }
        
        // Заполняем заголовок
        if (modalTitle) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            modalTitle.textContent = projectId ? t('project.edit') : t('project.create');
        }
        
        // Очищаем форму
        form.reset();
        
        // Заполняем клиентов
        this.updateClientSelect();
        
        // Если это редактирование, заполняем форму
        if (projectId) {
            const project = this.projects.find(p => p.id === projectId);
            if (project) {
                document.getElementById('projectId').value = project.id;
                document.getElementById('projectName').value = project.name || '';
                document.getElementById('projectDescription').value = project.description || '';
                document.getElementById('projectClient').value = project.client_id || '';
                document.getElementById('projectStatus').value = project.status || 'active';
                document.getElementById('projectBudget').value = project.budget || 0;
                
                if (project.start_date) {
                    const startDate = new Date(project.start_date);
                    document.getElementById('projectStartDate').value = startDate.toISOString().slice(0, 16);
                }
                
                if (project.end_date) {
                    const endDate = new Date(project.end_date);
                    document.getElementById('projectEndDate').value = endDate.toISOString().slice(0, 16);
                }
            }
        } else if (clientId) {
            // Если создание нового проекта, устанавливаем клиента
            const clientEl = document.getElementById('projectClient');
            if (clientEl) clientEl.value = clientId;
        }
        
        // Открываем модальное окно
        modal.classList.add('show');
        
        // Инициализируем кастомные select после небольшой задержки для гарантии готовности DOM
        setTimeout(() => {
            initAllCustomSelects(modal, { searchable: true });
            
            // Обновляем значения кастомных select если они были установлены
            if (projectId || clientId) {
                const clientEl = document.getElementById('projectClient');
                if (clientEl && clientEl.customSelectInstance) clientEl.customSelectInstance.updateValue();
            }
        }, 50);
    }

    /**
     * Обновить список клиентов в селекте
     */
    updateClientSelect() {
        const select = document.getElementById('projectClient');
        if (!select || !this.app.clients) return;
        
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        select.innerHTML = `<option value="">${t('project.noClient')}</option>`;
        this.app.clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = `${client.name}${client.company ? ` (${client.company})` : ''}`;
            select.appendChild(option);
        });
    }

    /**
     * Обработка отправки формы проекта
     */
    async handleProjectSubmit(form) {
        try {
            const formData = new FormData(form);
            const projectId = formData.get('id');
            
            const startDate = formData.get('start_date');
            const endDate = formData.get('end_date');
            
            const clientId = formData.get('client_id');
            
            const projectData = {
                name: formData.get('name').trim(),
                description: (formData.get('description') || '').trim() || null,
                client_id: clientId && clientId !== '' && clientId !== 'null' ? parseInt(clientId) : null,
                status: formData.get('status') || 'active',
                budget: parseFloat(formData.get('budget')) || 0
            };
            
            // Добавляем даты только если они указаны
            if (startDate && startDate !== '') {
                const date = new Date(startDate);
                if (!isNaN(date.getTime())) {
                    projectData.start_date = date.toISOString();
                }
            }
            
            if (endDate && endDate !== '') {
                const date = new Date(endDate);
                if (!isNaN(date.getTime())) {
                    projectData.end_date = date.toISOString();
                }
            }
            
            console.log('📝 Данные проекта перед отправкой:', projectData);
            
            if (projectId) {
                await this.updateProject(parseInt(projectId), projectData);
            } else {
                await this.createProject(projectData);
            }
            
            // Закрываем модальное окно
            form.closest('.modal').classList.remove('show');
            
            // Перезагружаем данные
            console.log('🔄 Перезагрузка данных после создания проекта...');
            await this.app.loadAppData();
            
            // Обновляем интерфейс
            if (this.app.renderProjectsView) {
                this.app.renderProjectsView();
            }
            
            // Показываем уведомление об успехе
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            const message = projectId ? t('project.updated') : t('project.created');
            this.app.showNotification(message, 'success');
            
        } catch (error) {
            console.error('❌ Ошибка сохранения проекта:', error);
            
            let errorMessage = error.message || 'Ошибка сохранения проекта';
            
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
     * Удалить проект (UI)
     */
    async deleteProjectUI(projectId) {
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        if (!confirm(t('project.deleteConfirm'))) return;
        
        try {
            await this.deleteProject(projectId);
            
            // Перезагружаем данные
            await this.app.loadAppData();
            
            // Обновляем интерфейс
            if (this.app.renderProjectsView) {
                this.app.renderProjectsView();
            }
            
            this.app.showNotification(t('project.deleted'), 'success');
        } catch (error) {
            console.error('❌ Ошибка удаления проекта:', error);
            const errorMessage = error.message || t('project.error');
            this.app.showNotification(errorMessage, 'error');
            alert(errorMessage);
        }
    }
}


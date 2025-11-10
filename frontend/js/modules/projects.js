import { unescapeHtml } from '../utils/html-unescape.js';
import { initAllCustomSelects } from '../utils/custom-select.js';

export class ProjectsModule {
    constructor(app, api) {
        this.app = app;
        this.api = api;
        this.projects = [];
    }

    //  CRUD операции 

    async loadProjects() {
        try {
            this.projects = await this.api.loadProjects();
            return this.projects;
        } catch (error) {
            console.error('❌ Ошибка загрузки проектов:', error);
            return [];
        }
    }

    async createProject(projectData) {
        try {
            const newProject = await this.api.createProject(projectData);
            this.projects.push(newProject);
            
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

    async updateProject(projectId, projectData) {
        try {
            const updatedProject = await this.api.updateProject(projectId, projectData);
            const index = this.projects.findIndex(p => p.id === projectId);
            if (index !== -1) {
                this.projects[index] = updatedProject;
            }
            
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

    async deleteProject(projectId) {
        try {
            await this.api.deleteProject(projectId);
            this.projects = this.projects.filter(p => p.id !== projectId);
            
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

    getProjectById(projectId) {
        return this.projects.find(p => p.id === projectId);
    }

    getProjectsByClient(clientId) {
        return this.projects.filter(p => p.client_id === clientId);
    }

    getAllProjects() {
        return this.projects;
    }

    //  UI методы 

    showProjectModal(projectId = null, clientId = null) {
        console.log('📝 Показываем модальное окно проекта:', { projectId, clientId });
        
        const modal = document.getElementById('projectModal');
        const form = document.getElementById('projectForm');
        const modalTitle = document.getElementById('projectModalTitle');
        
        if (!modal || !form) {
            console.error('❌ Модальное окно или форма не найдены');
            return;
        }
        
        if (modalTitle) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            modalTitle.textContent = projectId ? t('project.edit') : t('project.create');
        }

        form.reset();
        
        this.updateClientSelect();
        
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
            const clientEl = document.getElementById('projectClient');
            if (clientEl) clientEl.value = clientId;
        }
        
        modal.classList.add('show');
        
        setTimeout(() => {
            initAllCustomSelects(modal, { searchable: true });
            
            if (projectId || clientId) {
                const clientEl = document.getElementById('projectClient');
                if (clientEl && clientEl.customSelectInstance) clientEl.customSelectInstance.updateValue();
            }
        }, 50);
    }

    updateClientSelect() {
        const select = document.getElementById('projectClient');
        if (!select || !this.app.clients) return;
        
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        select.innerHTML = `<option value="">${t('project.noClient')}</option>`;
        this.app.clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = `${unescapeHtml(client.name || '')}${client.company ? ` (${unescapeHtml(client.company || '')})` : ''}`;
            select.appendChild(option);
        });
    }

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
            
            form.closest('.modal').classList.remove('show');
            
            console.log('🔄 Перезагрузка данных после создания проекта...');
            await this.app.loadAppData();
            
            if (this.app.renderProjectsView) {
                this.app.renderProjectsView();
            }
            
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

    async deleteProjectUI(projectId) {
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        if (!confirm(t('project.deleteConfirm'))) return;
        
        try {
            await this.deleteProject(projectId);
            
            await this.app.loadAppData();
            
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


/**
 * Модуль управления клиентами
 * Управляет CRUD операциями над клиентами
 */

import { CONFIG } from '../core/config.js';

export class ClientsModule {
    constructor(app, api) {
        this.app = app;
        this.api = api;
        this.clients = [];
    }

    /**
     * Загрузить клиентов
     */
    async loadClients() {
        try {
            this.clients = await this.api.loadClients();
            return this.clients;
        } catch (error) {
            console.error('❌ Ошибка загрузки клиентов:', error);
            return [];
        }
    }

    /**
     * Создать клиента
     */
    async createClient(clientData) {
        try {
            // Валидация
            const errors = this.validateClient(clientData);
            if (errors.length > 0) {
                throw new Error(errors.join(', '));
            }

            const newClient = await this.api.createClient(clientData);
            this.clients.push(newClient);
            
            console.log('✅ Клиент создан:', newClient.id);
            return newClient;
        } catch (error) {
            console.error('❌ Ошибка создания клиента:', error);
            throw error;
        }
    }

    /**
     * Обновить клиента
     */
    async updateClient(clientId, clientData) {
        try {
            // Валидация
            const errors = this.validateClient(clientData);
            if (errors.length > 0) {
                throw new Error(errors.join(', '));
            }

            const updatedClient = await this.api.updateClient(clientId, clientData);
            const index = this.clients.findIndex(c => c.id === clientId);
            if (index !== -1) {
                this.clients[index] = updatedClient;
            }
            
            console.log('✅ Клиент обновлен:', clientId);
            return updatedClient;
        } catch (error) {
            console.error('❌ Ошибка обновления клиента:', error);
            throw error;
        }
    }

    /**
     * Удалить клиента
     */
    async deleteClient(clientId) {
        try {
            await this.api.deleteClient(clientId);
            this.clients = this.clients.filter(c => c.id !== clientId);
            
            console.log('✅ Клиент удален:', clientId);
            return true;
        } catch (error) {
            console.error('❌ Ошибка удаления клиента:', error);
            throw error;
        }
    }

    /**
     * Получить клиента по ID
     */
    getClientById(clientId) {
        return this.clients.find(c => c.id === clientId);
    }

    /**
     * Получить всех клиентов
     */
    getAllClients() {
        return this.clients;
    }

    /**
     * Валидация данных клиента
     */
    validateClient(clientData) {
        const errors = [];

        if (!clientData.name || clientData.name.trim().length === 0) {
            errors.push('Имя клиента обязательно');
        }
        
        if (clientData.name && clientData.name.length > CONFIG.maxClientNameLength) {
            errors.push(`Имя не может превышать ${CONFIG.maxClientNameLength} символов`);
        }

        if (clientData.email && clientData.email.length > CONFIG.maxEmailLength) {
            errors.push(`Email не может превышать ${CONFIG.maxEmailLength} символов`);
        }

        if (clientData.phone && clientData.phone.length > CONFIG.maxPhoneLength) {
            errors.push(`Телефон не может превышать ${CONFIG.maxPhoneLength} символов`);
        }

        if (clientData.company && clientData.company.length > CONFIG.maxClientNameLength) {
            errors.push(`Название компании не может превышать ${CONFIG.maxClientNameLength} символов`);
        }

        return errors;
    }

    /**
     * Обновить список клиентов в селекте
     */
    updateClientSelect(selectElement) {
        if (!selectElement || !this.clients) return;

        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        selectElement.innerHTML = `<option value="">${t('client.form.selectClientPlaceholder')}</option>` +
            this.clients.map(client => 
                `<option value="${client.id}">${client.name}${client.company ? ` (${client.company})` : ''}</option>`
            ).join('');
        
        // Инициализируем Select2 если доступен
        if (typeof $ !== 'undefined' && $.fn.select2) {
            $(selectElement).select2({
                theme: 'bootstrap-5',
                width: '100%',
                dropdownParent: $('#taskModal'),
                placeholder: 'Выберите клиента',
                allowClear: true
            });
        }
    }
    
    /**
     * Показать модальное окно клиентов
     */
    showClientsModal() {
        console.log('👥 Показываем модальное окно клиентов');
        
        const modal = document.getElementById('clientsModal');
        if (!modal) {
            console.error('❌ Модальное окно клиентов не найдено');
            return;
        }
        
        modal.classList.add('show');
        this.renderClientsList();
        
        // Добавляем обработчики для кнопок внутри модального окна
        this.setupClientsModalHandlers();
    }
    
    /**
     * Настройка обработчиков модального окна клиентов
     */
    setupClientsModalHandlers() {
        // Кнопка "Добавить клиента" внутри модального окна
        const addClientBtn = document.getElementById('addClientBtn');
        if (addClientBtn) {
            // Удаляем старые обработчики, если есть
            const newAddBtn = addClientBtn.cloneNode(true);
            addClientBtn.parentNode.replaceChild(newAddBtn, addClientBtn);
            
            newAddBtn.addEventListener('click', () => {
                console.log('➕ Добавить нового клиента');
                this.showClientForm(null);
            });
        }
        
        // Кнопка закрытия модального окна
        const closeBtn = document.getElementById('closeClientsModal');
        if (closeBtn) {
            // Удаляем старые обработчики
            const newCloseBtn = closeBtn.cloneNode(true);
            closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
            
            newCloseBtn.addEventListener('click', () => {
                this.hideClientsModal();
            });
        }
        
        // Закрытие при клике на overlay
        const modal = document.getElementById('clientsModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideClientsModal();
                }
            });
        }
    }
    
    /**
     * Скрыть модальное окно клиентов
     */
    hideClientsModal() {
        const modal = document.getElementById('clientsModal');
        if (modal) {
            modal.classList.remove('show');
        }
    }
    
    /**
     * Рендеринг списка клиентов
     */
    renderClientsList() {
        const clientsList = document.getElementById('clientsList');
        if (!clientsList) {
            console.error('❌ Список клиентов не найден в DOM');
            return;
        }
        
        const clients = this.app.clients || [];
        console.log('📋 Рендерим список клиентов:', clients.length);
        
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        
        if (clients.length === 0) {
            const emptyText = t('client.empty');
            clientsList.innerHTML = `<li class="empty-state"><i class="fas fa-user-plus"></i> <p>${emptyText}</p></li>`;
            return;
        }
        
        // Очищаем список и создаем элементы правильно
        clientsList.innerHTML = '';
        
        clients.forEach(client => {
            const item = document.createElement('li');
            item.className = 'client-item';
            item.dataset.clientId = client.id;
            
            const clientInfo = document.createElement('div');
            clientInfo.className = 'client-info';
            
            const nameDiv = document.createElement('div');
            nameDiv.className = 'client-name';
            nameDiv.textContent = client.name || '';
            
            clientInfo.appendChild(nameDiv);
            
            if (client.company) {
                const companyDiv = document.createElement('div');
                companyDiv.className = 'client-company';
                companyDiv.textContent = client.company;
                clientInfo.appendChild(companyDiv);
            }
            
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'client-actions';
            
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            
            const editBtn = document.createElement('button');
            editBtn.className = 'edit-client';
            editBtn.dataset.clientId = client.id;
            editBtn.title = t('common.edit');
            editBtn.innerHTML = '<i class="fas fa-edit"></i>';
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-client';
            deleteBtn.dataset.clientId = client.id;
            deleteBtn.title = t('common.delete');
            deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
            
            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);
            
            item.appendChild(clientInfo);
            item.appendChild(actionsDiv);
            
            clientsList.appendChild(item);
        });
        
        // Добавляем обработчики
        clientsList.querySelectorAll('.client-item').forEach(item => {
            item.addEventListener('click', () => {
                const clientId = parseInt(item.dataset.clientId);
                console.log('👆 Клик по клиенту:', clientId);
                this.showClientForm(clientId);
            });
        });
        
        clientsList.querySelectorAll('.edit-client').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const clientId = parseInt(btn.dataset.clientId);
                console.log('✏️ Редактировать клиента:', clientId);
                this.showClientForm(clientId);
            });
        });
        
        clientsList.querySelectorAll('.delete-client').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const clientId = parseInt(btn.dataset.clientId);
                console.log('🗑️ Удалить клиента:', clientId);
                this.deleteClientUI(clientId);
            });
        });
    }
    
    /**
     * Показать форму клиента
     */
    showClientForm(clientId = null) {
        const container = document.getElementById('clientFormContainer');
        if (!container) return;
        
        if (clientId) {
            const clients = this.app.clients || [];
            const client = clients.find(c => c.id === clientId);
            if (!client) {
                console.error('❌ Клиент не найден:', clientId);
                return;
            }
            
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            
            // Создаем форму используя DOM API для правильного экранирования
            const formContainer = document.createElement('div');
            formContainer.className = 'client-form';
            formContainer.innerHTML = `
                <h4>${t('client.form.edit')}</h4>
                <form id="clientForm">
                    <input type="hidden" name="id" value="${client.id}">
                    <div class="form-group">
                        <label for="clientName">${t('client.name')} <span class="required">*</span></label>
                        <div class="input-group">
                            <input type="text" id="clientName" name="name" required data-i18n-placeholder="client.namePlaceholder">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="clientEmail">${t('client.email')}</label>
                        <div class="input-group">
                            <input type="email" id="clientEmail" name="email" placeholder="email@example.com">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="clientPhone">${t('client.phone')}</label>
                        <div class="input-group">
                            <input type="tel" id="clientPhone" name="phone" placeholder="+7 (999) 999-99-99">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="clientCompany">${t('client.company')}</label>
                        <div class="input-group">
                            <input type="text" id="clientCompany" name="company" data-i18n-placeholder="client.companyPlaceholder">
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary client-form-cancel-btn">${t('common.cancel')}</button>
                        <button type="submit" class="btn btn-primary">${t('common.save')}</button>
                    </div>
                </form>
            `;
            
            // Устанавливаем значения через value, что автоматически экранирует
            const nameInput = formContainer.querySelector('#clientName');
            const emailInput = formContainer.querySelector('#clientEmail');
            const phoneInput = formContainer.querySelector('#clientPhone');
            const companyInput = formContainer.querySelector('#clientCompany');
            
            if (nameInput) nameInput.value = client.name || '';
            if (emailInput) emailInput.value = client.email || '';
            if (phoneInput) phoneInput.value = client.phone || '';
            if (companyInput) companyInput.value = client.company || '';
            
            container.innerHTML = '';
            container.appendChild(formContainer);
        } else {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            
            container.innerHTML = `
                <div class="client-form">
                    <h4>${t('client.form.new')}</h4>
                    <form id="clientForm">
                        <div class="form-group">
                            <label for="clientName">${t('client.name')} <span class="required">*</span></label>
                            <div class="input-group">
                                <input type="text" id="clientName" name="name" required data-i18n-placeholder="client.namePlaceholder">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientEmail">${t('client.email')}</label>
                            <div class="input-group">
                                <input type="email" id="clientEmail" name="email" placeholder="email@example.com">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientPhone">${t('client.phone')}</label>
                            <div class="input-group">
                                <input type="tel" id="clientPhone" name="phone" placeholder="+7 (999) 999-99-99">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientCompany">${t('client.company')}</label>
                            <div class="input-group">
                                <input type="text" id="clientCompany" name="company" data-i18n-placeholder="client.companyPlaceholder">
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary client-form-cancel-btn">${t('common.cancel')}</button>
                            <button type="submit" class="btn btn-primary">${t('client.create')}</button>
                        </div>
                    </form>
                </div>
            `;
            
            // Применяем переводы
            if (this.app.language) {
                this.app.language.translatePage();
            }
        }
        
        // Обработчик формы
        const form = document.getElementById('clientForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleClientSubmit(e.target);
            });
        }
        
        // Обработчики кнопок отмены (их может быть несколько в форме)
        container.querySelectorAll('.client-form-cancel-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.hideClientForm();
            });
        });
    }
    
    /**
     * Скрыть форму клиента
     */
    hideClientForm() {
        const container = document.getElementById('clientFormContainer');
        if (container) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            const emptyText = t('client.form.selectClient');
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-plus"></i>
                    <p>${emptyText}</p>
                </div>
            `;
        }
    }
    
    /**
     * Обработка отправки формы клиента
     */
    async handleClientSubmit(form) {
        try {
            const formData = new FormData(form);
            const clientId = formData.get('id');
            
            const clientData = {
                name: formData.get('name'),
                email: formData.get('email') || '',
                phone: formData.get('phone') || '',
                company: formData.get('company') || ''
            };
            
            if (clientId) {
                await this.updateClient(parseInt(clientId), clientData);
            } else {
                await this.createClient(clientData);
            }
            
            this.renderClientsList();
            this.hideClientForm();
            
            // Обновляем список в основном виде, если он открыт
            if (this.app.renderClientsInView) {
                await this.loadClients(); // Перезагружаем список клиентов
                this.app.clients = this.clients;
                this.app.renderClientsInView();
            }
            
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('client.created'), 'success');
        } catch (error) {
            console.error('❌ Ошибка сохранения клиента:', error);
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('client.error') + ': ' + error.message, 'error');
        }
    }
    
    /**
     * Удалить клиента (UI)
     */
    async deleteClientUI(clientId) {
        const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
        if (!confirm(t('client.deleteConfirm'))) return;
        
        try {
            await this.deleteClient(clientId);
            this.renderClientsList();
            this.hideClientForm();
            
            // Обновляем список в основном виде, если он открыт
            if (this.app.renderClientsInView) {
                await this.loadClients(); // Перезагружаем список клиентов
                this.app.clients = this.clients;
                this.app.renderClientsInView();
            }
            
            this.app.showNotification(t('client.deleted'), 'success');
        } catch (error) {
            console.error('❌ Ошибка удаления клиента:', error);
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('client.error'), 'error');
        }
    }
    
    /**
     * Escape HTML
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}



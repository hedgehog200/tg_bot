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

        selectElement.innerHTML = '<option value="">-- Выберите клиента --</option>' +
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
        
        if (clients.length === 0) {
            clientsList.innerHTML = '<li class="empty-state"><i class="fas fa-user-plus"></i> <p>Нет клиентов</p></li>';
            return;
        }
        
        clientsList.innerHTML = clients.map(client => `
            <li class="client-item" data-client-id="${client.id}">
                <div class="client-info">
                    <strong>${this.escapeHtml(client.name)}</strong>
                    ${client.company ? `<span class="client-company">${this.escapeHtml(client.company)}</span>` : ''}
                </div>
                <div class="client-actions">
                    <button class="edit-client" data-client-id="${client.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-client" data-client-id="${client.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `).join('');
        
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
            
            container.innerHTML = `
                <div class="client-form">
                    <h4>Редактировать клиента</h4>
                    <form id="clientForm">
                        <input type="hidden" name="id" value="${client.id}">
                        <div class="form-group">
                            <label for="clientName">Имя <span class="required">*</span></label>
                            <div class="input-group">
                                <input type="text" id="clientName" name="name" value="${this.escapeHtml(client.name)}" required placeholder="Введите имя клиента">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientEmail">Email</label>
                            <div class="input-group">
                                <input type="email" id="clientEmail" name="email" value="${client.email || ''}" placeholder="email@example.com">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientPhone">Телефон</label>
                            <div class="input-group">
                                <input type="tel" id="clientPhone" name="phone" value="${client.phone || ''}" placeholder="+7 (999) 999-99-99">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientCompany">Компания</label>
                            <div class="input-group">
                                <input type="text" id="clientCompany" name="company" value="${client.company || ''}" placeholder="Название компании">
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" onclick="this.app.clientsModule.hideClientForm()">Отмена</button>
                            <button type="submit" class="btn btn-primary">Сохранить</button>
                        </div>
                    </form>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="client-form">
                    <h4>Новый клиент</h4>
                    <form id="clientForm">
                        <div class="form-group">
                            <label for="clientName">Имя <span class="required">*</span></label>
                            <div class="input-group">
                                <input type="text" id="clientName" name="name" required placeholder="Введите имя клиента">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientEmail">Email</label>
                            <div class="input-group">
                                <input type="email" id="clientEmail" name="email" placeholder="email@example.com">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientPhone">Телефон</label>
                            <div class="input-group">
                                <input type="tel" id="clientPhone" name="phone" placeholder="+7 (999) 999-99-99">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="clientCompany">Компания</label>
                            <div class="input-group">
                                <input type="text" id="clientCompany" name="company" placeholder="Название компании">
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" onclick="this.app.clientsModule.hideClientForm()">Отмена</button>
                            <button type="submit" class="btn btn-primary">Создать</button>
                        </div>
                    </form>
                </div>
            `;
        }
        
        // Обработчик формы
        const form = document.getElementById('clientForm');
        if (form) {
            form.onsubmit = async (e) => {
                e.preventDefault();
                await this.handleClientSubmit(e.target);
            };
        }
    }
    
    /**
     * Скрыть форму клиента
     */
    hideClientForm() {
        const container = document.getElementById('clientFormContainer');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-plus"></i>
                    <p>Выберите клиента или добавьте нового</p>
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
            
            this.app.showNotification('Клиент успешно сохранен', 'success');
        } catch (error) {
            console.error('❌ Ошибка сохранения клиента:', error);
            this.app.showNotification('Ошибка сохранения клиента: ' + error.message, 'error');
        }
    }
    
    /**
     * Удалить клиента (UI)
     */
    async deleteClientUI(clientId) {
        if (!confirm('Удалить этого клиента?')) return;
        
        try {
            await this.deleteClient(clientId);
            this.renderClientsList();
            this.hideClientForm();
            this.app.showNotification('Клиент успешно удален', 'success');
        } catch (error) {
            console.error('❌ Ошибка удаления клиента:', error);
            this.app.showNotification('Ошибка удаления клиента', 'error');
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



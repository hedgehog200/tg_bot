/**
 * Модуль аутентификации
 * Управляет входом, регистрацией, выходом
 */

import { CONFIG } from '../core/config.js';
import { escapeHtml } from '../utils/formatter.js';

export class AuthModule {
    constructor(app) {
        this.app = app;
        this.apiUrl = CONFIG.apiUrl;
        this.currentUser = null;
    }

    /**
     * Проверка токена
     */
    async verifyToken(token) {
        try {
            console.log('🔐 Проверка токена...');
            
            const response = await fetch(`${this.apiUrl}/auth/verify`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                console.log('✅ Токен действителен');
                return true;
            } else {
                console.log('❌ Токен недействителен, статус:', response.status);
                return false;
            }
        } catch (error) {
            console.error('❌ Ошибка проверки токена:', error);
            return false;
        }
    }

    /**
     * Вход в систему
     */
    async login(username, password) {
        try {
            console.log('🔑 Попытка входа');

            const response = await fetch(`${this.apiUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Ошибка входа');
            }

            const data = await response.json();
            localStorage.setItem('token', data.token);
            this.currentUser = data.user;
            
            console.log('✅ Успешный вход');
            return data;
        } catch (error) {
            console.error('❌ Ошибка входа:', error);
            throw error;
        }
    }

    /**
     * Регистрация
     */
    async register(username, password) {
        try {
            console.log('📝 Попытка регистрации');

            // Валидация
            if (username.length < CONFIG.minUsernameLength) {
                throw new Error(`Логин должен содержать минимум ${CONFIG.minUsernameLength} символа`);
            }
            if (password.length < CONFIG.minPasswordLength) {
                throw new Error(`Пароль должен содержать минимум ${CONFIG.minPasswordLength} символов`);
            }

            const response = await fetch(`${this.apiUrl}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (!response.ok) {
                const error = await response.json();
                const t = this.app && this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
                throw new Error(error.error || t('auth.registerError'));
            }

            const data = await response.json();
            localStorage.setItem('token', data.token);
            this.currentUser = data.user;
            
            console.log('✅ Успешная регистрация');
            return data;
        } catch (error) {
            console.error('❌ Ошибка регистрации:', error);
            throw error;
        }
    }

    /**
     * Выход из системы
     */
    logout() {
        console.log('👋 Выход из системы');
        localStorage.removeItem('token');
        this.currentUser = null;
        this.showAuthForms();
        this.app.showNotification('Вы вышли из системы', 'info');
    }

    /**
     * Получить токен
     */
    getToken() {
        return localStorage.getItem('token');
    }

    /**
     * Проверить авторизован ли пользователь
     */
    isAuthenticated() {
        return !!this.getToken() && !!this.currentUser;
    }

    /**
     * Получить текущего пользователя
     */
    getCurrentUser() {
        return this.currentUser;
    }

    /**
     * Получить заголовки для API запросов
     */
    getAuthHeaders() {
        const token = this.getToken();
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    }

    /**
     * Показать формы аутентификации
     */
    showAuthForms() {
        console.log('🔐 Показываем формы аутентификации');
        
        document.body.innerHTML = `
            <div class="auth-container">
                <div class="auth-card">
                    <div class="auth-header">
                        <h1><i class="fas fa-chart-line"></i> ClientFlow</h1>
                        <p>Управляйте своими клиентами эффективно</p>
                    </div>

                    <!-- Форма входа -->
                    <div class="auth-form active" id="loginForm">
                        <h2>Вход в систему</h2>
                        <div id="loginError" class="error-message"></div>
                        <form id="loginFormElement">
                            <div class="form-group">
                                <label for="loginUsername">Логин</label>
                                <div class="input-group">
                                    <i class="fas fa-user"></i>
                                    <input type="text" id="loginUsername" name="username" required>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="loginPassword">Пароль</label>
                                <div class="input-group">
                                    <i class="fas fa-lock"></i>
                                    <input type="password" id="loginPassword" name="password" required>
                                    <button type="button" class="toggle-password" data-target="loginPassword">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                </div>
                            </div>
                            <button type="submit" class="btn btn-primary btn-full">
                                <i class="fas fa-sign-in-alt"></i>
                                Войти
                            </button>
                        </form>

                        <div class="auth-footer">
                            <p>Нет аккаунта? <a href="#" id="showRegister">Зарегистрироваться</a></p>
                        </div>
                    </div>

                    <!-- Форма регистрации -->
                    <div class="auth-form" id="registerForm">
                        <h2>Регистрация</h2>
                        <div id="registerError" class="error-message"></div>
                        <form id="registerFormElement">
                            <div class="form-group">
                                <label for="registerUsername">Логин</label>
                                <div class="input-group">
                                    <i class="fas fa-user"></i>
                                    <input type="text" id="registerUsername" name="username" required>
                                </div>
                                <small>Минимум ${CONFIG.minUsernameLength} символа</small>
                            </div>
                            <div class="form-group">
                                <label for="registerPassword">Пароль</label>
                                <div class="input-group">
                                    <i class="fas fa-lock"></i>
                                    <input type="password" id="registerPassword" name="password" required>
                                    <button type="button" class="toggle-password" data-target="registerPassword">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                </div>
                                <small>Минимум ${CONFIG.minPasswordLength} символов</small>
                            </div>
                            <button type="submit" class="btn btn-primary btn-full">
                                <i class="fas fa-user-plus"></i>
                                Зарегистрироваться
                            </button>
                        </form>

                        <div class="auth-footer">
                            <p>Уже есть аккаунт? <a href="#" id="showLogin">Войти</a></p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Настройка обработчиков
        this.setupAuthEventListeners();
    }

    /**
     * Настройка обработчиков событий для форм аутентификации
     */
    setupAuthEventListeners() {
        // Переключение между формами
        document.getElementById('showRegister')?.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('loginForm')?.classList.remove('active');
            document.getElementById('registerForm')?.classList.add('active');
        });

        document.getElementById('showLogin')?.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('registerForm')?.classList.remove('active');
            document.getElementById('loginForm')?.classList.add('active');
        });

        // Показать/скрыть пароль
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.target;
                const passwordInput = document.getElementById(targetId);
                const icon = btn.querySelector('i');
                
                if (passwordInput.type === 'password') {
                    passwordInput.type = 'text';
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                } else {
                    passwordInput.type = 'password';
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
            });
        });

        // Обработка входа
        document.getElementById('loginFormElement')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleLogin(e.target);
        });

        // Обработка регистрации
        document.getElementById('registerFormElement')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleRegister(e.target);
        });
    }

    /**
     * Обработка входа
     */
    async handleLogin(form) {
        const username = form.querySelector('#loginUsername').value;
        const password = form.querySelector('#loginPassword').value;
        const errorDiv = document.getElementById('loginError');

        errorDiv.textContent = '';

        try {
            await this.login(username, password);
            await this.app.loadAppData();
            this.app.showApp();
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('auth.loginSuccess'), 'success');
        } catch (error) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            errorDiv.textContent = error.message || t('auth.loginError');
            console.error('❌ Ошибка входа:', error);
        }
    }

    /**
     * Обработка регистрации
     */
    async handleRegister(form) {
        const username = form.querySelector('#registerUsername').value;
        const password = form.querySelector('#registerPassword').value;
        const errorDiv = document.getElementById('registerError');

        errorDiv.textContent = '';

        try {
            await this.register(username, password);
            await this.app.loadAppData();
            this.app.showApp();
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            this.app.showNotification(t('auth.registerSuccess'), 'success');
        } catch (error) {
            const t = this.app.language ? this.app.language.t.bind(this.app.language) : (key) => key;
            errorDiv.textContent = error.message || t('auth.registerError');
            console.error('❌ Ошибка регистрации:', error);
        }
    }
}


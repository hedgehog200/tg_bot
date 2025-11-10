import { CONFIG } from '../core/config.js';
import { escapeHtml } from '../utils/formatter.js';
import { logger } from '../utils/logger.js';

export class AuthModule {
    constructor(app) {
        this.app = app;
        this.apiUrl = CONFIG.apiUrl;
        this.currentUser = null;
    }

    //  Аутентификация 


    async verifyToken(token) {
        try {
            logger.debug('Проверка токена');
            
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
                logger.success('Токен действителен');
                return true;
            } else {
                logger.warn('Токен недействителен', { status: response.status });
                return false;
            }
        } catch (error) {
            logger.error('Ошибка проверки токена', error);
            return false;
        }
    }

    
    async login(username, password) {
        try {
            logger.debug('Попытка входа', { username });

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
            
            logger.success('Успешный вход', { username });
            return data;
        } catch (error) {
            logger.error('Ошибка входа', error, { username });
            throw error;
        }
    }


    async register(username, password) {
        try {
            logger.debug('Попытка регистрации', { username });

            if (!username || username.trim().length === 0) {
                throw new Error('Логин обязателен');
            }
            if (!password || password.trim().length === 0) {
                throw new Error('Пароль обязателен');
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
            
            logger.success('Успешная регистрация', { username });
            return data;
        } catch (error) {
            logger.error('Ошибка регистрации', error, { username });
            throw error;
        }
    }


    logout() {
        logger.info('Выход из системы');
        localStorage.removeItem('token');
        this.currentUser = null;
        this.showAuthForms();
        this.app.showNotification('Вы вышли из системы', 'info');
    }


    getToken() {
        return localStorage.getItem('token');
    }

    getUsername() {
        if (this.currentUser && this.currentUser.username) {
            return this.currentUser.username;
        }
        const token = this.getToken();
        if (token) {
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                return payload.username || payload.userId || 'User';
            } catch (e) {
                return 'User';
            }
        }
        return 'User';
    }

    isAuthenticated() {
        return !!this.getToken() && !!this.currentUser;
    }


    getCurrentUser() {
        return this.currentUser;
    }

    //  Утилиты 

    getAuthHeaders() {
        const token = this.getToken();
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    }

    //  UI методы 

    showAuthForms() {
        logger.debug('Показываем формы аутентификации');
        
        document.body.innerHTML = `
            <div class="auth-container">
                <div class="auth-card">
                    <div class="auth-header">
                        <h1><i class="fas fa-chart-line"></i> ClientFlow</h1>
                        <p>Управляйте своими клиентами эффективно</p>
                    </div>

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
                                <small>Минимум 3 символа</small>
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
                                <small>Минимум 6 символов</small>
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

        this.setupAuthEventListeners();
    }

    setupAuthEventListeners() {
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

        
        document.getElementById('loginFormElement')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleLogin(e.target);
        });

        document.getElementById('registerFormElement')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleRegister(e.target);
        });
    }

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
            logger.error('Ошибка входа', error);
        }
    }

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
            logger.error('Ошибка регистрации', error);
        }
    }
}


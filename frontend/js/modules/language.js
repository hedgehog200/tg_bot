/**
 * Модуль для управления языком интерфейса
 */

import { i18n } from '../utils/i18n.js';

export class LanguageModule {
    constructor(app) {
        this.app = app;
        this.i18n = i18n;
        this.init();
    }
    
    /**
     * Инициализация модуля
     */
    init() {
        // Обновляем язык документа
        this.i18n.updatePageLanguage();
        
        // Применяем переводы к существующим элементам
        this.translatePage();
    }
    
    /**
     * Перевести страницу
     */
    translatePage() {
        // Обновляем элементы с data-i18n атрибутом
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            const translation = this.i18n.translate(key);
            
            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                if (element.type === 'submit' || element.type === 'button') {
                    element.value = translation;
                }
            } else {
                element.textContent = translation;
            }
        });
        
        // Обновляем placeholder'ы
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            element.placeholder = this.i18n.translate(key);
        });
        
        // Обновляем элементы с data-i18n-title атрибутом
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            element.title = this.i18n.translate(key);
        });
        
        // Обновляем элементы с data-i18n-html атрибутом
        document.querySelectorAll('[data-i18n-html]').forEach(element => {
            const key = element.getAttribute('data-i18n-html');
            element.innerHTML = this.i18n.translate(key);
        });
    }
    
    /**
     * Переключить язык
     */
    switchLanguage(lang) {
        if (this.i18n.setLanguage(lang)) {
            this.translatePage();
            // Обновляем переключатель языка
            this.updateLanguageSwitcher();
            
            // Уведомляем приложение об изменении языка
            if (this.app && typeof this.app.onLanguageChange === 'function') {
                this.app.onLanguageChange(lang);
            }
            
            return true;
        }
        return false;
    }
    
    /**
     * Обновить переключатель языка
     */
    updateLanguageSwitcher() {
        const currentLangText = document.querySelector('.current-language');
        const langChecks = document.querySelectorAll('.language-check');
        
        if (currentLangText) {
            const currentLang = this.i18n.getLanguage();
            const languages = this.i18n.getAvailableLanguages();
            const langInfo = languages.find(l => l.code === currentLang);
            
            if (langInfo) {
                currentLangText.textContent = langInfo.flag;
                currentLangText.title = langInfo.name;
            }
        }
        
        // Обновляем галочки выбранного языка
        if (langChecks) {
            const currentLang = this.i18n.getLanguage();
            langChecks.forEach(check => {
                if (check.dataset.langCheck === currentLang) {
                    check.style.display = 'inline-block';
                } else {
                    check.style.display = 'none';
                }
            });
        }
    }
    
    /**
     * Получить перевод
     */
    t(key, params) {
        return this.i18n.translate(key, params);
    }
    
    /**
     * Получить текущий язык
     */
    getCurrentLanguage() {
        return this.i18n.getLanguage();
    }
}


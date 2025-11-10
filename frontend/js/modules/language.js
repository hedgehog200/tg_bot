import { i18n } from '../utils/i18n.js';

export class LanguageModule {
    constructor(app) {
        this.app = app;
        this.i18n = i18n;
        this.init();
    }
    
    //  Инициализация 
    
    init() {
        this.i18n.updatePageLanguage();
        
        this.translatePage();
    }
    
    translatePage() {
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
        
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            element.placeholder = this.i18n.translate(key);
        });
        
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            element.title = this.i18n.translate(key);
        });
        
        document.querySelectorAll('[data-i18n-html]').forEach(element => {
            const key = element.getAttribute('data-i18n-html');
            element.innerHTML = this.i18n.translate(key);
        });
    }
    
    //  Управление языком 
    
    switchLanguage(lang) {
        if (this.i18n.setLanguage(lang)) {
            this.translatePage();
            this.updateLanguageSwitcher();
            
            if (this.app && typeof this.app.onLanguageChange === 'function') {
                this.app.onLanguageChange(lang);
            }
            
            return true;
        }
        return false;
    }
    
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
    
    t(key, params) {
        return this.i18n.translate(key, params);
    }
    
    //  Утилиты 
    
    getCurrentLanguage() {
        return this.i18n.getLanguage();
    }
}


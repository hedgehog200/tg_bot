/**
 * DOM утилиты
 */

/**
 * Получить элемент по ID
 */
export function getElement(id) {
    return document.getElementById(id);
}

/**
 * Создать элемент
 */
export function createElement(tag, className = '', innerHTML = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (innerHTML) element.innerHTML = innerHTML;
    return element;
}

/**
 * Добавить обработчик события
 */
export function addEventListener(selector, event, handler) {
    const element = document.querySelector(selector);
    if (element) {
        element.addEventListener(event, handler);
    }
}

/**
 * Показать элемент
 */
export function showElement(element) {
    if (typeof element === 'string') {
        element = getElement(element);
    }
    if (element) {
        element.style.display = '';
        element.classList.add('show');
    }
}

/**
 * Скрыть элемент
 */
export function hideElement(element) {
    if (typeof element === 'string') {
        element = getElement(element);
    }
    if (element) {
        element.style.display = 'none';
        element.classList.remove('show');
    }
}

/**
 * Переключить класс
 */
export function toggleClass(element, className) {
    element.classList.toggle(className);
}

/**
 * Установить значение
 */
export function setValue(id, value) {
    const element = getElement(id);
    if (element) {
        element.value = value;
    }
}

/**
 * Получить значение
 */
export function getValue(id) {
    const element = getElement(id);
    return element ? element.value : null;
}

/**
 * Очистить форму
 */
export function clearForm(formId) {
    const form = getElement(formId);
    if (form) {
        form.reset();
    }
}


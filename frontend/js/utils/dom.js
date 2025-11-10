// Получение элементов

export function getElement(id) {
    return document.getElementById(id);
}

// Создание элементов

export function createElement(tag, className = '', innerHTML = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (innerHTML) element.innerHTML = innerHTML;
    return element;
}

// Обработчики событий

export function addEventListener(selector, event, handler) {
    const element = document.querySelector(selector);
    if (element) {
        element.addEventListener(event, handler);
    }
}

// Управление видимостью

export function showElement(element) {
    if (typeof element === 'string') {
        element = getElement(element);
    }
    if (element) {
        element.style.display = '';
        element.classList.add('show');
    }
}

export function hideElement(element) {
    if (typeof element === 'string') {
        element = getElement(element);
    }
    if (element) {
        element.style.display = 'none';
        element.classList.remove('show');
    }
}

// Управление классами

export function toggleClass(element, className) {
    element.classList.toggle(className);
}

// Управление значениями

export function setValue(id, value) {
    const element = getElement(id);
    if (element) {
        element.value = value;
    }
}

export function getValue(id) {
    const element = getElement(id);
    return element ? element.value : null;
}

// Управление формами

export function clearForm(formId) {
    const form = getElement(formId);
    if (form) {
        form.reset();
    }
}


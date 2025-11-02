/**
 * Утилиты для форматирования данных
 */

/**
 * Экранирование HTML для защиты от XSS
 */
export function escapeHtml(text) {
    if (!text) return '';
    
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

/**
 * Форматирование даты
 */
export function formatDate(dateString) {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const now = new Date();
    
    // Сбрасываем время до начала дня
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const nowOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const diffTime = nowOnly - dateOnly;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return 'Сегодня';
    } else if (diffDays === 1) {
        return 'Вчера';
    } else if (diffDays > 1 && diffDays <= 7) {
        return `${diffDays} дн. назад`;
    } else if (diffDays < 0 && diffDays >= -1) {
        return 'Завтра';
    } else {
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
}

/**
 * Форматирование суммы
 */
export function formatAmount(amount) {
    if (!amount) return '0 ₽';
    return new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
}

/**
 * Форматирование для CSV
 */
export function formatForCSV(data) {
    if (data === null || data === undefined) return '""';
    const string = String(data).replace(/"/g, '""');
    return `"${string}"`;
}


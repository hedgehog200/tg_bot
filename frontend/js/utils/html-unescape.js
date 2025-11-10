// Декодирование HTML-сущностей

export function unescapeHtml(html) {
    if (!html) return '';
    
    const map = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&#039;': "'",
        '&#39;': "'"
    };
    
    return html.toString().replace(/&amp;|&lt;|&gt;|&quot;|&#039;|&#39;/g, m => map[m] || m);
}

// Декодирование объектов

export function unescapeObject(obj) {
    if (obj === null || obj === undefined) return obj;
    
    if (typeof obj === 'string') {
        return unescapeHtml(obj);
    }
    
    if (Array.isArray(obj)) {
        return obj.map(item => unescapeObject(item));
    }
    
    if (typeof obj === 'object') {
        const result = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                if (typeof obj[key] === 'string' && (key === 'name' || key === 'company' || key === 'title' || key === 'description')) {
                    result[key] = unescapeHtml(obj[key]);
                } else {
                    result[key] = unescapeObject(obj[key]);
                }
            }
        }
        return result;
    }
    
    return obj;
}


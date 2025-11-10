export const CONFIG = {
    apiUrl: '/api',
    cacheTime: 30000,
    notificationDuration: 3000,
    animationDuration: 300,
    isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent),
    isTouch: 'ontouchstart' in window || navigator.maxTouchPoints > 0
};

export const ENV = {
    isProduction: window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1',
    isDevelopment: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
};


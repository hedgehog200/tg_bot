/**
 * Конфигурация приложения ClientFlow
 */

export const CONFIG = {
    // API URL
    apiUrl: 'http://localhost:3000/api',
    
    // Cache settings
    cacheTime: 30000, // 30 секунд
    
    // Rate limiting
    rateLimitWindow: 15 * 60 * 1000, // 15 минут
    maxAttempts: 5,
    
    // JWT
    tokenKey: 'token',
    tokenExpiresIn: '7d',
    
    // Validation
    minUsernameLength: 3,
    maxUsernameLength: 50,
    minPasswordLength: 6,
    maxPasswordLength: 100,
    maxTitleLength: 50,
    maxDescriptionLength: 1000,
    maxClientNameLength: 100,
    maxEmailLength: 100,
    maxPhoneLength: 20,
    
    // UI
    notificationDuration: 3000,
    animationDuration: 300,
    
    // Mobile detection
    isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent),
    isTouch: 'ontouchstart' in window || navigator.maxTouchPoints > 0
};

// Environment
export const ENV = {
    isProduction: false,
    isDevelopment: true
};


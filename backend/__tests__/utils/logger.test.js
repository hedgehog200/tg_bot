/**
 * Unit тесты для logger утилиты
 */

const { sanitizeLogData, logger } = require('../../utils/logger');

describe('Logger Utils', () => {
    describe('sanitizeLogData', () => {
        test('должен маскировать пароли', () => {
            const data = {
                username: 'testuser',
                password: 'secret123'
            };
            const result = sanitizeLogData(data);
            expect(result.password).toBe('[REDACTED]');
            expect(result.username).toBe('testuser');
        });

        test('должен маскировать токены', () => {
            const data = {
                token: 'abc123',
                jwt: 'def456'
            };
            const result = sanitizeLogData(data);
            expect(result.token).toBe('[REDACTED]');
            expect(result.jwt).toBe('[REDACTED]');
        });

        test('должен обрабатывать вложенные объекты', () => {
            const data = {
                user: {
                    username: 'test',
                    password: 'secret',
                    email: 'test@example.com'
                }
            };
            const result = sanitizeLogData(data);
            expect(result.user.password).toBe('[REDACTED]');
            expect(result.user.username).toBe('test');
            expect(result.user.email).toBe('test@example.com');
        });

        test('должен обрабатывать массивы', () => {
            const data = [
                { username: 'user1', password: 'pass1' },
                { username: 'user2', password: 'pass2' }
            ];
            const result = sanitizeLogData(data);
            expect(result[0].password).toBe('[REDACTED]');
            expect(result[1].password).toBe('[REDACTED]');
        });

        test('не должен изменять безопасные данные', () => {
            const data = {
                name: 'John',
                age: 30,
                email: 'john@example.com'
            };
            const result = sanitizeLogData(data);
            expect(result).toEqual(data);
        });
    });

    describe('logger methods', () => {
        // Тесты проверяют что методы существуют и не выбрасывают ошибки
        test('должен иметь метод info', () => {
            expect(typeof logger.info).toBe('function');
            expect(() => logger.info('test')).not.toThrow();
        });

        test('должен иметь метод error', () => {
            expect(typeof logger.error).toBe('function');
            expect(() => logger.error('test')).not.toThrow();
        });

        test('должен иметь метод warn', () => {
            expect(typeof logger.warn).toBe('function');
            expect(() => logger.warn('test')).not.toThrow();
        });

        test('должен иметь метод debug', () => {
            expect(typeof logger.debug).toBe('function');
            expect(() => logger.debug('test')).not.toThrow();
        });

        test('должен иметь метод success', () => {
            expect(typeof logger.success).toBe('function');
            expect(() => logger.success('test')).not.toThrow();
        });
    });
});


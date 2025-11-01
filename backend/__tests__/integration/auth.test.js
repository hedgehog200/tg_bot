/**
 * Integration тесты для API аутентификации
 */

// Устанавливаем переменные окружения ДО всех require
process.env.JWT_SECRET = 'test-secret-key-for-testing-minimum-32-characters-long';
process.env.NODE_ENV = 'test';
process.env.ENABLE_FILE_LOGGING = 'false';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createTestDatabase, clearTestDatabase, closeTestDatabase, TEST_DB_PATH } = require('../setup/testDb');

// Мокаем database.js ПЕРЕД require server.js
jest.mock('../../database', () => {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const TEST_DB_PATH = path.join(__dirname, '../setup/../../test.db');
    const db = new sqlite3.Database(TEST_DB_PATH);
    // Включаем внешние ключи
    db.run("PRAGMA foreign_keys = ON");
    return db;
});

const dbAsync = require('../../utils/dbAsync');
const app = require('../../server');

let testDb;
let testUser;
let authToken;

beforeAll(async () => {
    // Создаем тестовую БД
    testDb = await createTestDatabase();
    
    // Создаем тестового пользователя
    const hashedPassword = await bcrypt.hash('testpass123', 10);
    const result = await dbAsync.run(
        "INSERT INTO users (username, password) VALUES (?, ?)",
        ['testuser', hashedPassword]
    );
    
    testUser = {
        id: result.lastID,
        username: 'testuser',
        password: 'testpass123'
    };
    
    // Создаем токен для тестового пользователя
    authToken = jwt.sign(
        { userId: testUser.id, username: testUser.username },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
}, 30000);

afterAll(async () => {
    // Очищаем и закрываем тестовую БД
    await clearTestDatabase(testDb);
    await closeTestDatabase(testDb);
});

describe('POST /api/auth/register', () => {
    beforeEach(async () => {
        // Очищаем пользователей перед каждым тестом (кроме testUser)
        await dbAsync.run("DELETE FROM users WHERE username != ?", ['testuser']);
    });

    test('должен зарегистрировать нового пользователя', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'newuser',
                password: 'password123'
            });

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('token');
        expect(response.body).toHaveProperty('user');
        expect(response.body.user).toHaveProperty('username', 'newuser');
        expect(response.body.user).toHaveProperty('id');
    });

    test('должен вернуть ошибку если пользователь уже существует', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'testuser',
                password: 'password123'
            });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });

    test('должен вернуть ошибку если username слишком короткий', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'ab',
                password: 'password123'
            });

        expect(response.status).toBe(400);
    });

    test('должен вернуть ошибку если пароль слишком короткий', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'newuser',
                password: '12345'
            });

        expect(response.status).toBe(400);
    });
});

describe('POST /api/auth/login', () => {
    test('должен войти с правильными credentials', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                username: 'testuser',
                password: 'testpass123'
            });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('token');
        expect(response.body).toHaveProperty('user');
        expect(response.body.user).toHaveProperty('username', 'testuser');
    });

    test('должен вернуть ошибку с неправильным паролем', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                username: 'testuser',
                password: 'wrongpassword'
            });

        expect(response.status).toBe(401);
        expect(response.body).toHaveProperty('error');
    });

    test('должен вернуть ошибку с несуществующим пользователем', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                username: 'nonexistent',
                password: 'password123'
            });

        expect(response.status).toBe(401);
        expect(response.body).toHaveProperty('error');
    });
});

describe('GET /api/auth/verify', () => {
    test('должен проверить валидный токен', async () => {
        const response = await request(app)
            .get('/api/auth/verify')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('user');
        expect(response.body.user).toHaveProperty('username', 'testuser');
    });

    test('должен вернуть ошибку без токена', async () => {
        const response = await request(app)
            .get('/api/auth/verify');

        expect(response.status).toBe(401);
    });

    test('должен вернуть ошибку с невалидным токеном', async () => {
        const response = await request(app)
            .get('/api/auth/verify')
            .set('Authorization', 'Bearer invalid-token');

        expect(response.status).toBe(401);
    });
});


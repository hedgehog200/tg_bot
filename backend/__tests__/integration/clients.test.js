/**
 * Integration тесты для API клиентов
 */

process.env.JWT_SECRET = 'test-secret-key-for-testing-minimum-32-characters-long';
process.env.NODE_ENV = 'test';
process.env.ENABLE_FILE_LOGGING = 'false';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createTestDatabase, clearTestDatabase, closeTestDatabase, TEST_DB_PATH } = require('../setup/testDb');

jest.mock('../../database', () => {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const TEST_DB_PATH = path.join(__dirname, '../setup/../../test.db');
    const db = new sqlite3.Database(TEST_DB_PATH);
    db.run("PRAGMA foreign_keys = ON");
    return db;
});

const dbAsync = require('../../utils/dbAsync');
const app = require('../../server');

let testDb;
let testUser;
let authToken;

beforeAll(async () => {
    testDb = await createTestDatabase();
    
    const hashedPassword = await bcrypt.hash('testpass123', 10);
    const userResult = await dbAsync.run(
        "INSERT INTO users (username, password) VALUES (?, ?)",
        ['testuser', hashedPassword]
    );
    
    testUser = {
        id: userResult.lastID,
        username: 'testuser'
    };
    
    authToken = jwt.sign(
        { userId: testUser.id, username: testUser.username },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
}, 30000);

afterAll(async () => {
    await clearTestDatabase(testDb);
    await closeTestDatabase(testDb);
});

describe('GET /api/clients', () => {
    beforeEach(async () => {
        await dbAsync.run("DELETE FROM clients WHERE user_id = ?", [testUser.id]);
    });

    test('должен получить список клиентов', async () => {
        // Создаем тестового клиента
        await dbAsync.run(
            "INSERT INTO clients (name, email, phone, company, user_id) VALUES (?, ?, ?, ?, ?)",
            ['Иван Иванов', 'ivan@test.com', '+79001234567', 'Тестовая компания', testUser.id]
        );

        const response = await request(app)
            .get('/api/clients')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('pagination');
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test('должен вернуть пустой список если клиентов нет', async () => {
        const response = await request(app)
            .get('/api/clients')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
    });
});

describe('POST /api/clients', () => {
    beforeEach(async () => {
        await dbAsync.run("DELETE FROM clients WHERE user_id = ?", [testUser.id]);
    });

    test('должен создать нового клиента', async () => {
        const response = await request(app)
            .post('/api/clients')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                name: 'Новый клиент',
                email: 'client@test.com',
                phone: '+79001234567',
                company: 'Компания'
            });

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('name', 'Новый клиент');
        expect(response.body).toHaveProperty('email', 'client@test.com');
    });

    test('должен вернуть ошибку без name', async () => {
        const response = await request(app)
            .post('/api/clients')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                email: 'client@test.com'
            });

        expect(response.status).toBe(400);
    });
});

describe('PUT /api/clients/:id', () => {
    let testClient;

    beforeEach(async () => {
        await dbAsync.run("DELETE FROM clients WHERE user_id = ?", [testUser.id]);
        
        const result = await dbAsync.run(
            "INSERT INTO clients (name, email, phone, company, user_id) VALUES (?, ?, ?, ?, ?)",
            ['Исходный клиент', 'old@test.com', '+79001234567', 'Старая компания', testUser.id]
        );
        
        testClient = { id: result.lastID };
    });

    test('должен обновить клиента', async () => {
        const response = await request(app)
            .put(`/api/clients/${testClient.id}`)
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                name: 'Обновленный клиент',
                email: 'new@test.com',
                phone: '+79007654321',
                company: 'Новая компания'
            });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('name', 'Обновленный клиент');
        expect(response.body).toHaveProperty('email', 'new@test.com');
    });
});

describe('DELETE /api/clients/:id', () => {
    let testClient;

    beforeEach(async () => {
        await dbAsync.run("DELETE FROM clients WHERE user_id = ?", [testUser.id]);
        
        const result = await dbAsync.run(
            "INSERT INTO clients (name, email, phone, company, user_id) VALUES (?, ?, ?, ?, ?)",
            ['Клиент для удаления', 'delete@test.com', '+79001234567', 'Компания', testUser.id]
        );
        
        testClient = { id: result.lastID };
    });

    test('должен удалить клиента', async () => {
        const response = await request(app)
            .delete(`/api/clients/${testClient.id}`)
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('message');
    });
});


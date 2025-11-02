/**
 * Integration тесты для API задач (tickets)
 */

process.env.JWT_SECRET = 'test-secret-key-for-testing-minimum-32-characters-long';
process.env.NODE_ENV = 'test';
process.env.ENABLE_FILE_LOGGING = 'false';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createTestDatabase, clearTestDatabase, closeTestDatabase, TEST_DB_PATH } = require('../setup/testDb');

// Мокаем database.js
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
let testColumn;

beforeAll(async () => {
    testDb = await createTestDatabase();
    
    // Создаем тестового пользователя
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
    
    // Создаем тестовую колонку
    const columnResult = await dbAsync.run(
        "INSERT INTO columns (name, position, user_id) VALUES (?, ?, ?)",
        ['Тестовая колонка', 1, testUser.id]
    );
    
    testColumn = {
        id: columnResult.lastID
    };
}, 30000);

afterAll(async () => {
    await clearTestDatabase(testDb);
    await closeTestDatabase(testDb);
});

describe('GET /api/tickets', () => {
    beforeEach(async () => {
        await dbAsync.run("DELETE FROM tickets WHERE user_id = ?", [testUser.id]);
    });

    test('должен получить список задач', async () => {
        // Создаем тестовую задачу
        await dbAsync.run(
            "INSERT INTO tickets (title, description, column_id, position, user_id, amount) VALUES (?, ?, ?, ?, ?, ?)",
            ['Тестовая задача', 'Описание', testColumn.id, 1, testUser.id, 1000]
        );

        const response = await request(app)
            .get('/api/tickets')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('pagination');
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('должен вернуть пустой список если задач нет', async () => {
        const response = await request(app)
            .get('/api/tickets')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
    });
});

describe('POST /api/tickets', () => {
    beforeEach(async () => {
        await dbAsync.run("DELETE FROM tickets WHERE user_id = ?", [testUser.id]);
    });

    test('должен создать новую задачу', async () => {
        const response = await request(app)
            .post('/api/tickets')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                title: 'Новая задача',
                description: 'Описание задачи',
                column_id: testColumn.id,
                amount: 5000
            });

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('title', 'Новая задача');
        expect(response.body).toHaveProperty('column_id', testColumn.id);
    });

    test('должен вернуть ошибку без title', async () => {
        const response = await request(app)
            .post('/api/tickets')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                description: 'Описание',
                column_id: testColumn.id
            });

        expect(response.status).toBe(400);
    });

    test('должен вернуть ошибку без column_id', async () => {
        const response = await request(app)
            .post('/api/tickets')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                title: 'Задача',
                description: 'Описание'
            });

        expect(response.status).toBe(400);
    });
});

describe('PUT /api/tickets/:id', () => {
    let testTicket;

    beforeEach(async () => {
        await dbAsync.run("DELETE FROM tickets WHERE user_id = ?", [testUser.id]);
        
        // Создаем тестовую задачу
        const result = await dbAsync.run(
            "INSERT INTO tickets (title, description, column_id, position, user_id, amount) VALUES (?, ?, ?, ?, ?, ?)",
            ['Исходная задача', 'Описание', testColumn.id, 1, testUser.id, 1000]
        );
        
        testTicket = { id: result.lastID };
    });

    test('должен обновить задачу', async () => {
        const response = await request(app)
            .put(`/api/tickets/${testTicket.id}`)
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                title: 'Обновленная задача',
                description: 'Новое описание',
                column_id: testColumn.id,
                amount: 2000
            });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('title', 'Обновленная задача');
        expect(response.body).toHaveProperty('amount', 2000);
    });

    test('должен вернуть 404 для несуществующей задачи', async () => {
        const response = await request(app)
            .put('/api/tickets/99999')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                title: 'Задача',
                column_id: testColumn.id
            });

        expect(response.status).toBe(404);
    });
});

describe('DELETE /api/tickets/:id', () => {
    let testTicket;

    beforeEach(async () => {
        await dbAsync.run("DELETE FROM tickets WHERE user_id = ?", [testUser.id]);
        
        const result = await dbAsync.run(
            "INSERT INTO tickets (title, description, column_id, position, user_id, amount) VALUES (?, ?, ?, ?, ?, ?)",
            ['Задача для удаления', 'Описание', testColumn.id, 1, testUser.id, 1000]
        );
        
        testTicket = { id: result.lastID };
    });

    test('должен удалить задачу', async () => {
        const response = await request(app)
            .delete(`/api/tickets/${testTicket.id}`)
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('message');
    });

    test('должен вернуть 404 для несуществующей задачи', async () => {
        const response = await request(app)
            .delete('/api/tickets/99999')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(404);
    });
});


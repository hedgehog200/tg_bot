/**
 * Integration тесты для API колонок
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

describe('GET /api/columns', () => {
    beforeEach(async () => {
        await dbAsync.run("DELETE FROM columns WHERE user_id = ?", [testUser.id]);
    });

    test('должен получить список колонок', async () => {
        // Создаем тестовую колонку
        await dbAsync.run(
            "INSERT INTO columns (name, position, user_id) VALUES (?, ?, ?)",
            ['Тестовая колонка', 1, testUser.id]
        );

        const response = await request(app)
            .get('/api/columns')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeGreaterThan(0);
    });

    test('должен автоматически создать колонки по умолчанию если их нет', async () => {
        const response = await request(app)
            .get('/api/columns')
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeGreaterThan(0);
    });
});

describe('POST /api/columns', () => {
    beforeEach(async () => {
        await dbAsync.run("DELETE FROM columns WHERE user_id = ?", [testUser.id]);
    });

    test('должен создать новую колонку', async () => {
        const response = await request(app)
            .post('/api/columns')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                name: 'Новая колонка'
            });

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body).toHaveProperty('name', 'Новая колонка');
        expect(response.body).toHaveProperty('user_id', testUser.id);
    });

    test('должен вернуть ошибку без name', async () => {
        const response = await request(app)
            .post('/api/columns')
            .set('Authorization', `Bearer ${authToken}`)
            .send({});

        expect(response.status).toBe(400);
    });
});

describe('PUT /api/columns/:id', () => {
    let testColumn;

    beforeEach(async () => {
        await dbAsync.run("DELETE FROM columns WHERE user_id = ?", [testUser.id]);
        
        const result = await dbAsync.run(
            "INSERT INTO columns (name, position, user_id) VALUES (?, ?, ?)",
            ['Исходная колонка', 1, testUser.id]
        );
        
        testColumn = { id: result.lastID };
    });

    test('должен обновить колонку', async () => {
        const response = await request(app)
            .put(`/api/columns/${testColumn.id}`)
            .set('Authorization', `Bearer ${authToken}`)
            .send({
                name: 'Обновленная колонка'
            });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('name', 'Обновленная колонка');
    });
});

describe('DELETE /api/columns/:id', () => {
    let testColumn;

    beforeEach(async () => {
        await dbAsync.run("DELETE FROM columns WHERE user_id = ?", [testUser.id]);
        
        const result = await dbAsync.run(
            "INSERT INTO columns (name, position, user_id) VALUES (?, ?, ?)",
            ['Колонка для удаления', 1, testUser.id]
        );
        
        testColumn = { id: result.lastID };
    });

    test('должен удалить колонку без задач', async () => {
        const response = await request(app)
            .delete(`/api/columns/${testColumn.id}`)
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('message');
    });

    test('должен вернуть ошибку при попытке удалить колонку с задачами', async () => {
        // Создаем задачу в колонке
        await dbAsync.run(
            "INSERT INTO tickets (title, description, column_id, position, user_id, amount) VALUES (?, ?, ?, ?, ?, ?)",
            ['Задача', 'Описание', testColumn.id, 1, testUser.id, 1000]
        );

        const response = await request(app)
            .delete(`/api/columns/${testColumn.id}`)
            .set('Authorization', `Bearer ${authToken}`);

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty('error');
    });
});


const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, './')));

let db;

// 1. الاتصال بقاعدة البيانات وإنشاء الجداول
(async () => {
    db = await open({
        filename: path.join(__dirname, 'gold_store.db'),
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            phone TEXT,
            role TEXT DEFAULT 'Customer'
        );
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            category TEXT,
            weight REAL,
            karat TEXT,
            price REAL,
            currency TEXT,
            description TEXT
        );
        CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer TEXT,
            productName TEXT,
            price REAL,
            currency TEXT,
            date TEXT
        );
    `);

    // --- إضافة مستخدم مسؤول افتراضي للتجربة ---
    const adminCheck = await db.get('SELECT * FROM users WHERE username = ?', ['admin']);
    if (!adminCheck) {
        await db.run('INSERT INTO users (username, password, phone, role) VALUES (?, ?, ?, ?)', 
        ['admin', '123456', '0500000000', 'Admin']);
        console.log("⚠️ تم إنشاء حساب مسؤول افتراضي: admin / 123456");
    }

    console.log("✅ قاعدة بيانات SQLite جاهزة والعمل بالنظام الموحد.");
})();

// --- نظام المستخدمين (Login & Register) ---

app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await db.get('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
        if (user) {
            res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
        } else {
            res.status(401).json({ success: false, message: "بيانات الدخول غير صحيحة" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "خطأ في الخادم" });
    }
});

// بقية المسارات (Register, Products, Sales) كما هي في كودك...
app.post('/register', async (req, res) => {
    const { username, password, phone, role } = req.body;
    try {
        await db.run('INSERT INTO users (username, password, phone, role) VALUES (?, ?, ?, ?)', 
        [username, password, phone, role || 'Customer']);
        res.json({ success: true });
    } catch (e) {
        res.status(400).json({ message: "اسم المستخدم موجود مسبقاً" });
    }
});

app.get('/users', async (req, res) => {
    const users = await db.all('SELECT id, username, role, phone FROM users');
    res.json(users);
});

app.delete('/users/:id', async (req, res) => {
    await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true });
});

app.get('/api/products', async (req, res) => {
    const products = await db.all('SELECT * FROM products');
    res.json(products);
});

app.post('/api/add-product', async (req, res) => {
    const { name, category, weight, karat, price, currency, desc } = req.body;
    await db.run(`INSERT INTO products (name, category, weight, karat, price, currency, description) VALUES (?,?,?,?,?,?,?)`,
    [name, category, weight, karat, price, currency, desc]);
    res.json({ success: true });
});

app.delete('/api/products/:id', async (req, res) => {
    await db.run('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true });
});

app.get('/api/sales', async (req, res) => {
    const sales = await db.all('SELECT * FROM sales ORDER BY id DESC');
    res.json(sales);
});

app.post('/api/checkout', async (req, res) => {
    const { customer, items, currency } = req.body;
    const date = new Date().toLocaleString('ar-SA');
    for (const item of items) {
        await db.run('INSERT INTO sales (customer, productName, price, currency, date) VALUES (?, ?, ?, ?, ?)', 
        [customer, item.name, item.price, currency, date]);
    }
    res.json({ success: true });
});

app.listen(PORT, () => console.log(`🚀 السيرفر يعمل على http://localhost:${PORT}`));
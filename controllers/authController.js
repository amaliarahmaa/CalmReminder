const bcrypt = require('bcryptjs');
const db = require('../config/db');

exports.showRegister = (req, res) => {
    res.render('register', { error: null });
};

exports.showLogin = (req, res) => {
    res.render('login', { error: null });
};

exports.register = (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.render('register', { error: 'Semua field harus diisi' });

    db.query('SELECT * FROM users WHERE username = ?', [username], (err, results) => {
        if (err) return res.render('register', { error: 'Database error' });
        if (results.length > 0) return res.render('register', { error: 'Username sudah dipakai' });

        const hashed = bcrypt.hashSync(password, 10);
        db.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashed], (err2) => {
            if (err2) return res.render('register', { error: 'Database error' });
            res.redirect('/auth/login');
        });
    });
};

exports.login = (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.render('login', { error: 'Semua field harus diisi' });

    db.query('SELECT * FROM users WHERE username = ?', [username], (err, results) => {
        if (err) return res.render('login', { error: 'Database error' });
        if (results.length === 0) return res.render('login', { error: 'User tidak ditemukan' });

        const user = results[0];
        const match = bcrypt.compareSync(password, user.password);
        if (!match) return res.render('login', { error: 'Password salah' });

        // Simpan session
        req.session.user = { id: user.id, username: user.username };
        res.redirect('/');
    });
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/auth/login');
    });
};

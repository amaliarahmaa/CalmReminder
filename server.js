require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const mqtt = require("mqtt");
const db = require("./config/db");
const path = require("path");
const { requireAuth } = require("./middleware/auth");

const app = express();
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));

const session = require('express-session');
app.use(session({
    secret: process.env.SESSION_SECRET || 'keyboard cat',
    resave: false,
    saveUninitialized: false
}));

// expose session user to views
app.use((req, res, next) => {
    res.locals.user = req.session?.user || null;
    next();
});

// 1. SETUP TAMPILAN (EJS)
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

// auth routes
app.use('/auth', require('./routes/auth'));

// 2. MQTT CONNECTION
const mqttClient = mqtt.connect(`mqtt://${process.env.MQTT_URL}`);

mqttClient.on("connect", () => {
    console.log("MQTT Connected (Menunggu data...)");
    mqttClient.subscribe(process.env.MQTT_TOPIC);
});

mqttClient.on("message", (topic, msg, packet) => {
    try {
        // Ignore retained messages (often cause old/stale payloads on subscribe)
        if (packet && packet.retain) {
            console.log("Ignored retained MQTT message on topic:", topic);
            return;
        }

        const data = JSON.parse(msg.toString());

        // Basic validation: require heartRate and temp to be numeric
        const heartRate = Number(data.heartRate);
        const temp = Number(data.temp);
        if (Number.isNaN(heartRate) || Number.isNaN(temp)) {
            console.log("Ignored MQTT message with invalid payload:", data);
            return;
        }

        // Optionally ensure message is from expected topic
        if (process.env.MQTT_TOPIC && topic !== process.env.MQTT_TOPIC) {
            console.log("Ignored message from unexpected topic:", topic);
            return;
        }

        console.log("Data masuk:", data);

        const sql = `INSERT INTO readings (heartRate, temp, hum, accX, accY, accZ) VALUES (?, ?, ?, ?, ?, ?)`;
        const values = [heartRate, temp, data.hum, data.mpu?.accX, data.mpu?.accY, data.mpu?.accZ];

        db.query(sql, values, (err) => {
            if (err) console.log("DB Error:", err);
            else console.log("Saved to DB");
        });
    } catch (error) {
        console.error("Error parsing MQTT:", error);
    }
});

// 3. ROUTE DASHBOARD (INI YANG DIPERBAIKI)
app.get("/", requireAuth, (req, res) => {
    // Ambil SEMUA data
    const sql = "SELECT * FROM readings ORDER BY id DESC";
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error("Database Error:", err);
            return res.send("Database Error");
        }

        // === [PENTING] DEFINISI VARIABEL HARUS DI SINI ===
        // Supaya terbaca oleh res.render di bawah nanti
        let latestData = { 
            id: 0,
            heartRate: 0, 
            temp: 0, 
            hum: 0, 
            createdAt: null 
        };
        
        let status = "Relax";
        let message = "Kondisi Normal";

        // Cek apakah database ada isinya?
        if (results.length > 0) {
            const row = results[0]; // Data paling atas (terbaru)
            
            // Update isi variabel latestData
            latestData = {
                id: row.id,
                heartRate: row.heartRate || row.heartrate || 0,
                temp: row.temp || row.temperature || row.Temp || 0,
                hum: row.hum || 0,
                createdAt: row.createdAt
            };

            // Logika Status
            if (latestData.heartRate > 100) {
                status = "Stress";
                message = "Take a Break!";
            }
        } else {
            console.log("Database kosong (dashboard pakai data default 0)");
        }

        // === KIRIM KE FRONTEND ===
        // Sekarang 'latestData' pasti sudah dikenali (tidak undefined lagi)
        res.render("index", {
            latest: latestData,  
            history: results,    
            status: status,
            message: message
        });
    });
});

// 4. API
app.get("/api/readings", (req, res) => {
    db.query("SELECT * FROM readings ORDER BY id DESC LIMIT 20", (err, results) => {
        if (err) return res.status(500).json({ error: err });
        res.json(results);
    });
});

// 5. START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server Admin siap di: http://localhost:${PORT}`);
});
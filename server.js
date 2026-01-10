require("dotenv").config();
const express = require("express");
const http = require('http');
const session = require("express-session");
const socket = require('./socket'); // ✅ Import socket.js
const path = require("path");

const authRoutes = require("./routes/auth");
const readingsRoutes = require("./routes/reading");

const app = express();
const server = http.createServer(app); // ✅ PENTING: Pakai ini untuk Socket.IO

// ✅ Initialize Socket.IO
const io = socket.init(server);

// ===== MIDDLEWARE =====
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: "calm-reminder-secret",
    resave: false,
    saveUninitialized: false,
  })
);

// ===== VIEW ENGINE =====
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ===== STATIC =====
app.use(express.static(path.join(__dirname, "public")));

// ===== ROUTES =====
app.use("/auth", authRoutes);
app.use("/", require("./routes/reading"));

// ===== TEST MQTT ENDPOINT =====
app.get('/test-mqtt', (req, res) => {
  const testData = {
    heartRate: Math.floor(Math.random() * 60) + 60,
    temp: (36 + Math.random()).toFixed(1),
    hum: Math.floor(Math.random() * 30) + 40,
    mpu: {
      accX: (Math.random() * 2 - 1).toFixed(2),
      accY: (Math.random() * 2 - 1).toFixed(2),
      accZ: (9.81 + Math.random() * 0.5 - 0.25).toFixed(2)
    }
  };
  
  // ✅ Emit via socket.io instance
  io.emit('sensorData', testData);
  res.json({ success: true, data: testData });
});

// ✅ START SERVER (HANYA SATU KALI!)
// ⚠️ HAPUS app.listen() yang lama, pakai server.listen()
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Socket.IO ready on port ${PORT}`);
});

// ✅ Start MQTT Listener SETELAH server ready
require('./mqtt/listener');
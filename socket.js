const socketIO = require('socket.io');

let io;
let isAutoMode = false; // Status global Mode Auto

module.exports = {
  init: (server) => {
    io = socketIO(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    io.on('connection', (socket) => {
      console.log('✅ Client connected:', socket.id);
      
      // Berikan status autoMode terbaru ke web saat baru buka
      socket.emit('auto-mode-status', isAutoMode);

      // ===== MENERIMA KONTROL DARI DASHBOARD WEB =====
      socket.on('led-control', (command) => {
        console.log('🎛️ Command dari Web:', command);
        
        // Import mqttClient dari listener
        const { mqttClient } = require('./mqtt/listener');
        
        if (command === 'auto') {
          isAutoMode = true;
          console.log('🤖 Mode AUTO Aktif');
        } else {
          isAutoMode = false; // Matikan auto jika klik On/Off manual
          
          // Publish perintah On/Off manual ke ESP32
          const payload = JSON.stringify({ led: command });
          mqttClient.publish('actuator/led/calmreminder', payload, { qos: 1 });
          console.log('📤 Perintah Manual Terkirim:', payload);
        }
        
        // Kirim balik status ke Dashboard untuk update UI
        socket.emit('led-status', {
          state: command,
          autoMode: isAutoMode,
          timestamp: new Date().toISOString()
        });
      });
      
      socket.on('disconnect', () => {
        console.log('❌ Client disconnected:', socket.id);
      });
    });

    return io;
  },
  
  getIO: () => {
    if (!io) throw new Error('Socket.IO not initialized!');
    return io;
  },

  // Fungsi ini dipanggil oleh listener.js setiap ada data MQTT masuk
  emit: (event, data) => {
    if (io) {
      // 1. Kirim data ke Dashboard Web agar grafik bergerak
      io.emit(event, data);

      // 2. LOGIKA OTOMATIS (Hanya jalan jika isAutoMode = true)
      if (event === 'sensorData' && isAutoMode) {
          const { mqttClient } = require('./mqtt/listener');
          let decision = (data.status === "STRESS" || data.heartRate > 100 || data.temp > 37) ? "on" : "off";

          const autoPayload = JSON.stringify({ led: decision });
          mqttClient.publish('actuator/led/calmreminder', autoPayload, { qos: 1 });

          // TAMBAHKAN INI: Kirim konfirmasi ke UI agar teksnya berubah
          io.emit('led-status', {
              state: decision,
              autoMode: true,
              message: decision === 'on' ? 'LED Merah Aktif' : 'LED Hijau Aktif'
          });

          console.log(`🤖 [AUTO EXECUTE] BPM:${data.heartRate} -> LED:${decision.toUpperCase()}`);
      }
    }
  }
};
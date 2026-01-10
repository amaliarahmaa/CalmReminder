require('dotenv').config();
const mqtt = require('mqtt');
const socketModule = require('../socket'); // Memanggil modul socket.js kita

// ================= MQTT CONNECTION CONFIG =================
const client = mqtt.connect({
  host: process.env.HIVEMQ_HOST,
  port: parseInt(process.env.HIVEMQ_PORT),
  protocol: 'mqtts',
  username: process.env.HIVEMQ_USERNAME,
  password: process.env.HIVEMQ_PASSWORD,
  clientId: 'calmreminder_backend_' + Math.random().toString(16).substr(2, 8),
  clean: true,
  reconnectPeriod: 5000
});

// ================= MQTT CONNECT EVENT =================
client.on('connect', () => {
  console.log('✅ MQTT Connected to HiveMQ Cloud');
  console.log('📡 Host:', process.env.HIVEMQ_HOST);

  // Subscribe ke topik data sensor dari ESP32
  client.subscribe('sensor/data/calmreminder', { qos: 1 }, (err) => {
    if (!err) {
      console.log('📡 Subscribed: sensor/data/calmreminder');
    } else {
      console.error('❌ Subscribe error:', err);
    }
  });
});

// ================= MQTT MESSAGE PROCESSING =================
client.on('message', (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log('📩 MQTT Data:', data);
    
    // Persiapkan data objek yang bersih untuk dikirim ke Web dan diolah logic
    const sensorData = {
      heartRate: data.heartRate || 0,
      temp: data.temp || 0,
      status: data.status || "RELAX", // Penting untuk logika AUTO
      mpu: {
        accX: data.mpu?.accX || 0,
        accY: data.mpu?.accY || 0,
        accZ: data.mpu?.accZ || 9.81
      },
      timestamp: new Date().toISOString()
    };

    console.log('📩 MQTT Data Received:', sensorData.status);

    /** * Memanggil socketModule.emit() 
     * Ini akan menjalankan io.emit ke browser SEKALIGUS 
     * menjalankan logika if(isAutoMode) yang ada di socket.js
     */
    socketModule.emit('sensorData', sensorData);
    console.log('🚀 Emit to Web:', sensorData);

  } catch (err) {
    console.error('❌ MQTT Parse Error:', err.message);
  }
});

// ================= MQTT ERROR HANDLING =================
client.on('error', err => {
  console.error('❌ MQTT Error:', err.message);
});

client.on('offline', () => {
  console.log('🔌 MQTT Offline');
});

client.on('reconnect', () => {
  console.log('🔄 MQTT Reconnecting...');
});

// Export client agar bisa digunakan oleh socket.js untuk mengirim perintah balik
module.exports = {
  mqttClient: client
};
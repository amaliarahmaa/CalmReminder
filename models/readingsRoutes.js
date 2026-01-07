const mongoose = require("mongoose");

const ReadingSchema = new mongoose.Schema({
  heartRate: Number,
  temp: Number,
  hum: Number,
  mpu: {
    accX: Number,
    accY: Number,
    accZ: Number
  }
}, { timestamps: true });

module.exports = mongoose.model("Reading", ReadingSchema);

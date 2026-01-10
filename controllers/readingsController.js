const db = require("../config/firebase");

exports.dashboard = async (req, res) => {
  try {
    const readings = [];
    
    // 1️⃣ Ambil semua user
    const usersSnapshot = await db.collection("users").get();
    
    // 2️⃣ Loop setiap user, ambil sensor_data-nya
    for (const userDoc of usersSnapshot.docs) {
      const sensorSnapshot = await db
        .collection("users")
        .doc(userDoc.id)
        .collection("sensor_data")
        .orderBy("timestamp", "desc")
        .limit(20)
        .get();
      
      sensorSnapshot.docs.forEach(doc => {
        readings.push({
          id: doc.id,
          email: userDoc.data().email,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp
        });
      });
    }

    // 3️⃣ Sort gabungan data by timestamp
    readings.sort((a, b) => {
      const timeA = a.timestamp instanceof Date ? a.timestamp : new Date(a.timestamp);
      const timeB = b.timestamp instanceof Date ? b.timestamp : new Date(b.timestamp);
      return timeB - timeA;
    });

    console.log("📊 Total data:", readings.length);
    
    // 4️⃣ Ambil data terbaru
    const latest = readings.length > 0 ? readings[0] : {};
    
    // 5️⃣ Tentukan status
    const status = latest.heartRate > 100 ? 'Stress' : 'Relax';
    const message = latest.heartRate > 100 
      ? 'Detak jantung tinggi terdeteksi' 
      : 'Kondisi normal';
    
    // ✅ PERBAIKAN: Kirim variable 'user' ke view
    res.render("index", { 
      history: readings,
      latest: latest,
      status: status,
      message: message,
      user: req.user || null  // ← TAMBAHKAN INI
    });
    
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).send("Gagal load data");
  }
};
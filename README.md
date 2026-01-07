# smarthm-backend — Authentication notes

Menambahkan fitur login sederhana berbasis session.

Quick start (PowerShell):

```powershell
cd "d:\Tugas Kuliah\Semester 5\Pemrograman IoT Prak\project\smarthm-backend"
npm install

# Buat tabel users (jalankan SQL di MySQL):
# - buka mysql client, lalu jalankan isi file migrations/create_users.sql

# Buat file .env jika belum ada (contoh):
# PORT=3000
# MQTT_URL=broker.hivemq.com
# MQTT_TOPIC=smarthm/readings
# DB_HOST=localhost
# DB_USER=root
# DB_PASS=your_db_password
# DB_NAME=smarthm
# SESSION_SECRET=your_secret_here

npm start
```

Routes auth:
- GET  /auth/register
- POST /auth/register
- GET  /auth/login
- POST /auth/login
- GET  /auth/logout

Views: `views/register.ejs`, `views/login.ejs`

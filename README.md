# 💰 Budget Tracker API

REST API sederhana untuk mengelola transaksi, budget, dan laporan keuangan pribadi.  
Dibuat dengan **Node.js**, **Express**, dan **PostgreSQL**.  
Mendukung **autentikasi JWT**, **filter transaksi**, **pagination**, dan **export CSV**.

---

## 🚀 Fitur Utama

- **Autentikasi User** (Register, Login, JWT Auth)
- **Manajemen Transaksi**
  - Tambah, ubah, hapus transaksi
  - Filter berdasarkan bulan, kategori, dan tipe (income/expense)
  - Pagination & pencarian deskripsi
- **Ringkasan Keuangan**
  - Total income, total expense, dan saldo
  - Ringkasan per kategori
- **Manajemen Budget**
  - Tambah budget bulanan per kategori
  - Laporan budget vs pengeluaran
- **Export CSV**
  - Export semua transaksi
  - Export ringkasan keuangan

---

## 📦 Teknologi

- [Node.js](https://nodejs.org/) + [Express.js](https://expressjs.com/)
- [PostgreSQL](https://www.postgresql.org/)
- [bcrypt](https://www.npmjs.com/package/bcrypt) (hashing password)
- [jsonwebtoken](https://www.npmjs.com/package/jsonwebtoken) (JWT Auth)
- [json2csv](https://www.npmjs.com/package/json2csv) (Export CSV)
- [dotenv](https://www.npmjs.com/package/dotenv) (env config)

---

## ⚙️ Instalasi

1. **Clone repo**

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Buat file `.env` dari .env.example**

4. **Buat database & tabel**

   ```sql
   CREATE DATABASE budget_tracker_db;

   CREATE TABLE users (
       id SERIAL PRIMARY KEY,
       email VARCHAR(255) UNIQUE NOT NULL,
       password TEXT NOT NULL,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE transactions (
       id SERIAL PRIMARY KEY,
       user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
       amount NUMERIC(12, 2) NOT NULL,
       type VARCHAR(50) NOT NULL,
       category VARCHAR(100),
       description TEXT,
       date DATE,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE budgets (
       id SERIAL PRIMARY KEY,
       user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
       category VARCHAR(100) NOT NULL,
       amount NUMERIC(12, 2) NOT NULL,
       month VARCHAR(7) NOT NULL
   );
   ```

5. **Jalankan server**
   ```bash
   npm run dev
   ```

---

## 🔑 Autentikasi

Gunakan **JWT** pada setiap request ke endpoint yang membutuhkan login:

```
Authorization: Bearer <token>
```

---

## 📡 Endpoint Utama

### Auth

- `POST /auth/register` — Register user baru
  **Request Body:**

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

- `POST /auth/login` — Login user

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

- `PUT /auth/password` — Edit user password

```json
{
  "newPassword": "rahasia12",
  "oldPassword": "rahasia1"
}
```

### Transactions

- `POST /transaction` — Tambah transaksi

```json
{
  "amount": 15000,
  "type": "expense",
  "description": "Dinner",
  "category": "food",
  "date": "2025-08-15"
}
```

- `GET /transaction` — Ambil semua transaksi (support filter & pagination)

```
Query Params:
- `month` → format `YYYY-MM` (contoh: `2025-07`) - Optional
- `category` → string kategori transaksi - Optional
- `type` → `income` atau `expense` - Optional
- `limit` → default `10`
- `page` → default `1`
```

- `GET /transaction/:id` — Ambil transaksi by ID
- `GET /transaction/summary` — Ringkasan income/expense
- `GET /transaction/summary-by-category` — Ringkasan per kategori
- `PUT /transaction/:id` — Update transaksi

```json
{
  "amount": 15000,
  "type": "expense",
  "description": "Dinner",
  "category": "food",
  "date": "2025-08-15"
}
```

- `DELETE /transaction/:id` — Hapus transaksi

### Budgets

- `POST /budget` — Tambah budget

```json
{
  "category": "transportasi",
  "amount": 20000,
  "month": "2025-07"
}
```

- `GET /budgets/report` — Laporan budget vs pengeluaran

```
Query Params:
- `month` → format `YYYY-MM` (contoh: `2025-07`) - Mandatory
```

### Export CSV

- `GET /transaction/export` — Export semua transaksi
- `GET /transaction/export/summary` — Export ringkasan transaksi

---


```markdown
# 💊 PharmaFlow

**PharmaFlow** is a smart, real-time Warehouse Management System (WMS) built for medical and pharmaceutical warehouses. 

When urgent hospital orders come in, PharmaFlow automatically picks the right medicine batches, organizes worker pick-up routes, and handles emergency stock shortages—all automatically in real time.

---

## 🌟 What Problem Does PharmaFlow Solve?

In regular warehouses, workers manually check expiration dates, sort urgent emergency orders, and find replacement stock when items are missing. This causes delays that can put hospital patients at risk.

**PharmaFlow solves this by automating the entire process:**

* 🏥 **Prioritizes Urgent Hospital Orders:** Automatically bumps ICU and emergency room orders to the top of the queue.
* ⏳ **First-Expired, First-Out (FEFO):** Automatically selects medicine batches that expire soonest to reduce waste and keep medicines safe.
* 🗺️ **Smart Re-Routing:** If a worker finds a broken or missing bottle, the system automatically redirects them to an adjacent shelf for replacement stock.
* 🚨 **Instant Recall Lockout:** Instantly locks recalled or expired medicines so workers cannot accidentally ship them.
* ⚡ **Live Updates:** Managers and workers see instant updates on their screens without needing to refresh the page.

---

## 🚀 How to Run PharmaFlow on Your Computer

### Step 1: Clone the Project
Open your terminal and run:
```bash
git clone [https://github.com/Bhavanasri30/pharmaflow.git](https://github.com/Bhavanasri30/pharmaflow.git)
cd pharmaflow

```

### Step 2: Install Dependencies

```bash
npm install

```

### Step 3: Start the App

```bash
npm run dev

```

### Step 4: Open in Browser

Open your browser and go to:

```text
http://localhost:3000

```

---

## 💻 Tech Stack Used

* **Frontend (User Interface):** React, TypeScript, Tailwind CSS
* **Backend (Server):** Node.js, Express
* **Real-Time Communication:** Socket.IO (WebSockets)
* **Build Tool:** Vite

---

## 📜 License

This project is licensed under the **MIT License**.

```

***

### 📤 How to Update GitHub with this README

Run these 3 simple commands in your terminal to save it to GitHub:

```powershell
git add README.md
git commit -m "Update README with simple easy-to-read format"
git push origin main

```

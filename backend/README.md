# 💊 PharmaFlow Operations Backend

> **Smart Pharmaceutical Distribution Warehouse Operations & Order Fulfillment System**
>
> Autonomous backend engine powering priority calculation, FEFO allocation, picker route optimization, safety quarantine, cold-chain telemetry, and live Socket.IO events.

---

## 📋 Table of Contents
1. [Core Philosophy](#-core-philosophy)
2. [System Architecture & Workflow](#-system-architecture--workflow)
3. [Decision Engine Details](#-decision-engine-details)
4. [Requirements & Prerequisites](#-requirements--prerequisites)
5. [Installation & Setup](#-installation--setup)
6. [Environment Variables](#-environment-variables)
7. [Database Seeding](#-database-seeding)
8. [Running the Server](#-running-the-server)
9. [REST API Documentation](#-rest-api-documentation)
10. [Socket.IO Real-Time Events](#-socketio-real-time-events)
11. [Simulation Commands & Scenarios](#-simulation-commands--scenarios)
12. [Connecting Frontend to Backend](#-connecting-frontend-to-backend)

---

## 🧠 Core Philosophy

PharmaFlow is **not a passive CRUD application**. It acts as an autonomous warehouse intelligence system:

> **Users monitor the warehouse. The system detects problems and makes decisions automatically. Humans intervene only when necessary.**

```text
🔴 EVENT / INCOMING ORDER
       ↓
🧠 MULTI-FACTOR PRIORITY ENGINE (ICU/Trauma SLA Triage)
       ↓
📦 FEFO ALLOCATION ENGINE (Earliest Valid Expiry First)
       ↓
🗺️ PICKER ROUTE OPTIMIZER (Aisle Sequence A->B->C->D)
       ↓
📝 DECISION RECORDED ("What PharmaFlow Decided")
       ↓
⚡ DATABASE ATOMIC UPDATE + REAL-TIME SOCKET.IO BROADCAST
```

---

## 🏗️ Folder Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection logic
│   │   └── env.js                # Environment variable loader
│   ├── models/
│   │   ├── Medicine.js           # SKU catalog, units, temperature requirements
│   │   ├── Batch.js              # Batch numbers, expiry dates, recall flags
│   │   ├── Inventory.js          # Bin locations (Aisles A-D), quantities
│   │   ├── Order.js              # Orders, SLA deadlines, customer tiers
│   │   ├── PickerTask.js         # Pick waves, route nodes, exception statuses
│   │   ├── Decision.js           # "What PharmaFlow Decided" audit logs
│   │   ├── Alert.js              # Critical/Warning alerts
│   │   └── WarehouseEvent.js     # Immutable event stream
│   ├── decision-engine/
│   │   ├── priority.engine.js    # Multi-factor emergency priority score (0-100)
│   │   ├── fefo.engine.js        # First Expired, First Out batch selector
│   │   ├── allocation.engine.js  # Atomic stock reservation
│   │   ├── routing.engine.js     # Warehouse walk path optimization
│   │   ├── exception.engine.js   # Missing/damaged inventory auto-rerouting
│   │   ├── reorder.engine.js     # Safety floor PO recommendation generator
│   │   └── bottleneck.engine.js  # Station congestion & delay diagnosis
│   ├── services/
│   │   ├── order.service.js      # Order lifecycle orchestration
│   │   ├── inventory.service.js  # Stock catalog, quarantine, cold-chain
│   │   ├── picker.service.js     # Handheld scanner step confirmation
│   │   ├── notification.service.js
│   │   └── analytics.service.js  # Live KPI & throughput calculations
│   ├── controllers/
│   │   ├── dashboard.controller.js
│   │   ├── order.controller.js
│   │   ├── inventory.controller.js
│   │   ├── picker.controller.js
│   │   ├── analytics.controller.js
│   │   └── simulation.controller.js
│   ├── routes/
│   │   ├── dashboard.routes.js
│   │   ├── order.routes.js
│   │   ├── inventory.routes.js
│   │   ├── picker.routes.js
│   │   ├── analytics.routes.js
│   │   └── simulation.routes.js
│   ├── socket/
│   │   └── socket.js             # Socket.IO emitter & subscription handlers
│   ├── middleware/
│   │   ├── error.middleware.js   # Centralized error handler
│   │   └── validation.middleware.js
│   ├── utils/
│   │   ├── logger.js             # Formatted console logger
│   │   └── response.js           # Standardized JSON response helpers
│   ├── seed/
│   │   └── seedDatabase.js       # Complete database initializer
│   ├── app.js                    # Express app definition
│   └── server.js                 # HTTP & Socket.IO server startup
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Requirements & Prerequisites

- **Node.js**: `v18.0.0` or higher
- **MongoDB**: `v6.0` or higher (local or MongoDB Atlas)
- **Package Manager**: `npm` or `yarn`

---

## 🚀 Installation & Setup

1. **Navigate to the backend folder**:
   ```bash
   cd backend
   ```

2. **Install all dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   ```bash
   cp .env.example .env
   ```

---

## 🔐 Environment Variables

Inside `backend/.env`:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Port for Express HTTP & WebSocket server |
| `MONGODB_URI` | `mongodb://localhost:27017/pharmaflow` | MongoDB connection string |
| `CLIENT_URL` | `http://localhost:5173` | Frontend URL for CORS origin matching |
| `NODE_ENV` | `development` | Application environment |

---

## 📦 Database Seeding

Initialize the database with 16 realistic pharmaceutical medicines, 48 multi-stage batches, warehouse bins across Aisles A–D, active orders, picker waves, decisions, and alerts:

```bash
npm run seed
```

---

## 🏃 Running the Server

- **Development Mode (with live hot reload via nodemon)**:
  ```bash
  npm run dev
  ```

- **Production Mode**:
  ```bash
  npm run start
  ```

Once started, the backend is accessible at `http://localhost:5000`.

---

## 📡 REST API Documentation

### 1. Dashboard & Telemetry
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard` | Returns KPIs, Needs Attention alerts, recent autonomous decisions, warehouse zone status, and packing station queues. |
| `GET` | `/api/health` | Healthcheck and server uptime verification. |

### 2. Orders Management
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/orders` | Query orders with optional filtering (`status`, `priority`, `search`, `page`, `limit`). |
| `GET` | `/api/orders/:id` | Get comprehensive order details including priority breakdown, assigned batches, and picker task. |
| `POST` | `/api/orders` | Create an order. Automatically executes Priority Engine, FEFO Allocation, and creates Picker Task. |
| `POST` | `/api/orders/:id/override` | Manager manual batch override. |
| `POST` | `/api/orders/:id/dispatch` | Mark an order as dispatched. |

### 3. Inventory & Batches
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/inventory` | Complete SKU catalog with batch breakdown, expiry dates, and bin locations. |
| `GET` | `/api/inventory/:sku` | Detailed SKU batch inspection. |
| `POST` | `/api/inventory/quarantine` | Safely lock a batch from allocation (`{ batchNumber, reason }`). |
| `POST` | `/api/inventory/release` | Release a quarantined batch back to active stock. |
| `POST` | `/api/inventory/reorder` | Replenish inventory with a new batch (`{ sku, quantity }`). |
| `POST` | `/api/inventory/temperature` | Log IoT sensor temperature reading for a bin (`{ bin, temperature }`). |

### 4. Handheld Picker Terminal
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/picker/tasks` | Get active picker tasks and waves. |
| `GET` | `/api/picker/tasks/:id` | Get specific picker task with optimized route nodes. |
| `POST` | `/api/picker/tasks/:id/pick` | Confirm barcode pick scan for an item. Updates inventory and advances route. |
| `POST` | `/api/picker/tasks/:id/missing` | Report missing item. Autonomously finds alternative bin and recalculates route. |
| `POST` | `/api/picker/tasks/:id/damaged` | Report damaged item. Quarantines stock and reroutes picker to clean stock. |

### 5. Analytics & Delays
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/analytics` | Returns fulfillment rates, pick speeds, SLA performance, and delay bottlenecks. |

### 6. Live Simulation Triggers
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/simulation/emergency-order` | Injects an urgent ICU order into the real priority and allocation engine. |
| `POST` | `/api/simulation/item-missing` | Simulates a missing item exception on an active wave. |
| `POST` | `/api/simulation/item-damaged` | Simulates damaged packaging and executes instant safety quarantine. |
| `POST` | `/api/simulation/packing-delay` | Triggers station throughput congestion and rebalances packing load. |
| `POST` | `/api/simulation/low-stock` | Triggers safety floor breach and generates PO replenishment recommendation. |
| `POST` | `/api/simulation/batch-recall` | Simulates FDA Class I batch recall, locking all stock and creating alerts. |

---

## ⚡ Socket.IO Real-Time Events

The server broadcasts live events to subscribed clients:

| Event Name | Payload Description |
| :--- | :--- |
| `order:new` | Dispatched when a new order is received and triaged. |
| `order:updated` | Dispatched when order status changes (allocated, picking, dispatched). |
| `inventory:updated` | Dispatched on stock deductions, quarantines, or restocking. |
| `decision:created` | Dispatched when PharmaFlow records an autonomous decision. |
| `alert:created` | Dispatched when a new Warning/Critical alert is triggered. |
| `alert:resolved` | Dispatched when an alert is resolved. |
| `picker:task-created` | Dispatched when an optimized picking wave is assigned. |
| `picker:task-updated` | Dispatched on pick confirmations or route reroutes. |
| `warehouse:updated` | Dispatched on zone congestion or station status changes. |
| `analytics:updated` | Dispatched when operational metrics are updated. |

---

## 🧪 Simulation Commands & Scenarios

You can trigger realistic warehouse simulations using `curl`:

### Emergency ICU Order:
```bash
curl -X POST http://localhost:5000/api/simulation/emergency-order
```

### Item Missing in Bin:
```bash
curl -X POST http://localhost:5000/api/simulation/item-missing
```

### Damaged Item Quarantine:
```bash
curl -X POST http://localhost:5000/api/simulation/item-damaged
```

### Packing Delay Rebalance:
```bash
curl -X POST http://localhost:5000/api/simulation/packing-delay
```

### Batch Recall (Class I):
```bash
curl -X POST http://localhost:5000/api/simulation/batch-recall \
  -H "Content-Type: application/json" \
  -d '{"batchNumber": "BAT-2024-101"}'
```

---

## 🔌 Connecting Frontend to Backend

To connect the React frontend:

1. **Set the Backend API Base URL** in frontend `.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   VITE_WS_URL=http://localhost:5000
   ```

2. **Connect Socket.IO in Frontend Context**:
   ```javascript
   import { io } from 'socket.io-client';

   const socket = io(import.meta.env.VITE_WS_URL || 'http://localhost:5000');

   socket.on('decision:created', ({ decision }) => {
     console.log('New Autonomous Decision:', decision);
   });

   socket.on('alert:created', ({ alert }) => {
     console.log('New Alert:', alert);
   });
   ```

3. **Fetch Initial Dashboard State**:
   ```javascript
   const res = await fetch(`${import.meta.env.VITE_API_URL}/dashboard`);
   const { data } = await res.json();
   ```

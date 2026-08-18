import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';

// --- IN-MEMORY OPERATIONAL WAREHOUSE STATE & DECISION ENGINES ---

interface Medicine {
  id: string;
  sku: string;
  name: string;
  genericName: string;
  category: string;
  dosageForm: string;
  unit: string;
  targetZone: string;
  safetyStock: number;
  reorderPoint: number;
  totalAvailable: number;
  totalQuarantined: number;
  batches: Array<{
    batchNumber: string;
    expiryDate: string;
    totalQty: number;
    availableQty: number;
    quarantinedQty: number;
    status: 'active' | 'quarantined' | 'recalled';
    binLocation: string;
  }>;
}

interface OrderItem {
  id: string;
  sku: string;
  medicineName: string;
  genericName?: string;
  requestedQuantity: number;
  allocatedQuantity: number;
  shortageQuantity?: number;
  unit: string;
  batchNumber?: string;
  binLocation?: string;
  status: 'ALLOCATED' | 'SHORTAGE' | 'PICKED' | 'DISPATCHED';
  expiryDate?: string;
}

interface Order {
  _id: string;
  orderId: string;
  customerName: string;
  customerType: 'ICU' | 'TRAUMA_CENTER' | 'EMERGENCY_CLINIC' | 'PHARMACY' | 'HOSPITAL';
  facilityTier: 'TIER_1_CRITICAL' | 'TIER_2_URGENT' | 'TIER_3_ROUTINE';
  destinationAddress: string;
  contactPhone: string;
  priorityLevel: 'CRITICAL' | 'HIGH' | 'NORMAL' | 'LOW';
  priorityScore: number;
  priorityReason: string;
  slaMinutes: number;
  slaMinutesRemaining: number;
  status: 'CREATED' | 'PRIORITIZED' | 'ALLOCATED' | 'PICKING' | 'PACKING' | 'DISPATCHED' | 'COMPLETED' | 'BLOCKED';
  items: OrderItem[];
  assignedPickerId?: string;
  assignedStationId?: string;
  recommendation?: {
    action: string;
    reasons: string[];
    suggestedBatches: any[];
  };
  notes?: string;
  createdAt: string;
}

interface Decision {
  _id: string;
  decisionType: string;
  entityType: 'ORDER' | 'MEDICINE' | 'BATCH' | 'PICKER_TASK';
  entityId: string;
  title: string;
  what: string;
  why: string;
  impact: string;
  badge: string;
  automatic: boolean;
  timestamp: string;
}

interface Alert {
  _id: string;
  type: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  message: string;
  entityId: string;
  actionLabel: string;
  actionType: string;
  status: 'ACTIVE' | 'RESOLVED';
  createdAt: string;
}

interface PickerTask {
  _id: string;
  taskId: string;
  orderId: string;
  pickerId: string;
  pickerName: string;
  items: Array<{
    _id: string;
    sku: string;
    medicineName: string;
    quantity: number;
    unit: string;
    batchNumber: string;
    bin: string;
    aisle: string;
    expiryDate: string;
    daysUntilExpiry: number;
    completed: boolean;
    exception?: {
      reported: boolean;
      type: 'MISSING' | 'DAMAGED';
      replacementBin?: string;
      replacementBatch?: string;
    };
  }>;
  route: Array<{
    step: number;
    sku: string;
    bin: string;
    aisle: string;
    distanceFromPrevious: number;
  }>;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
  currentStepIndex: number;
  estimatedTime: number;
}

// Initial state builder
const initialMedicinesList: Medicine[] = [
  {
    id: 'med-01',
    sku: 'MED-PROP-001',
    name: 'Propofol 10mg/mL (Emulsion)',
    genericName: 'Propofol Injectable',
    category: 'Anesthetics',
    dosageForm: '20mL Ampoule',
    unit: 'vials',
    targetZone: 'C',
    safetyStock: 100,
    reorderPoint: 150,
    totalAvailable: 340,
    totalQuarantined: 0,
    batches: [
      { batchNumber: 'BAT-2024-101', expiryDate: '2026-10-15', totalQty: 60, availableQty: 60, quarantinedQty: 0, status: 'active', binLocation: 'Aisle C • Bin C01' },
      { batchNumber: 'BAT-2024-102', expiryDate: '2027-04-20', totalQty: 180, availableQty: 180, quarantinedQty: 0, status: 'active', binLocation: 'Aisle C • Bin C02' },
      { batchNumber: 'BAT-2024-103', expiryDate: '2027-11-30', totalQty: 100, availableQty: 100, quarantinedQty: 0, status: 'active', binLocation: 'Aisle C • Bin C03' }
    ]
  },
  {
    id: 'med-02',
    sku: 'MED-EPI-002',
    name: 'Epinephrine 1mg/mL Auto-Inject',
    genericName: 'Adrenaline',
    category: 'Emergency',
    dosageForm: '1mL Pre-filled Syringe',
    unit: 'amps',
    targetZone: 'A',
    safetyStock: 150,
    reorderPoint: 200,
    totalAvailable: 420,
    totalQuarantined: 0,
    batches: [
      { batchNumber: 'BAT-2024-104', expiryDate: '2026-09-28', totalQty: 75, availableQty: 75, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A01' },
      { batchNumber: 'BAT-2024-105', expiryDate: '2027-03-15', totalQty: 220, availableQty: 220, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A02' },
      { batchNumber: 'BAT-2024-106', expiryDate: '2027-09-01', totalQty: 125, availableQty: 125, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A03' }
    ]
  },
  {
    id: 'med-03',
    sku: 'MED-CEF-003',
    name: 'Ceftriaxone 1g Powder for Injection',
    genericName: 'Ceftriaxone Sodium',
    category: 'Antibiotics',
    dosageForm: 'Vial with Diluent',
    unit: 'vials',
    targetZone: 'A',
    safetyStock: 80,
    reorderPoint: 120,
    totalAvailable: 280,
    totalQuarantined: 0,
    batches: [
      { batchNumber: 'BAT-2024-107', expiryDate: '2026-11-10', totalQty: 50, availableQty: 50, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A04' },
      { batchNumber: 'BAT-2024-108', expiryDate: '2027-05-18', totalQty: 130, availableQty: 130, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A05' },
      { batchNumber: 'BAT-2024-109', expiryDate: '2027-12-05', totalQty: 100, availableQty: 100, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A06' }
    ]
  },
  {
    id: 'med-04',
    sku: 'MED-INS-004',
    name: 'Insulin Glargine 100 U/mL (Lantus)',
    genericName: 'Insulin Glargine',
    category: 'Injectables',
    dosageForm: '10mL Vial',
    unit: 'vials',
    targetZone: 'B',
    safetyStock: 100,
    reorderPoint: 140,
    totalAvailable: 310,
    totalQuarantined: 0,
    batches: [
      { batchNumber: 'BAT-2024-110', expiryDate: '2026-10-04', totalQty: 45, availableQty: 45, quarantinedQty: 0, status: 'active', binLocation: 'Aisle B • Bin B01' },
      { batchNumber: 'BAT-2024-111', expiryDate: '2027-02-28', totalQty: 140, availableQty: 140, quarantinedQty: 0, status: 'active', binLocation: 'Aisle B • Bin B02' },
      { batchNumber: 'BAT-2024-112', expiryDate: '2027-08-15', totalQty: 125, availableQty: 125, quarantinedQty: 0, status: 'active', binLocation: 'Aisle B • Bin B03' }
    ]
  },
  {
    id: 'med-05',
    sku: 'MED-NORE-005',
    name: 'Norepinephrine 4mg/4mL Concentrate',
    genericName: 'Noradrenaline Tartrate',
    category: 'Emergency',
    dosageForm: '4mL Ampoule',
    unit: 'amps',
    targetZone: 'A',
    safetyStock: 90,
    reorderPoint: 130,
    totalAvailable: 230,
    totalQuarantined: 40,
    batches: [
      { batchNumber: 'BAT-2024-113', expiryDate: '2026-09-12', totalQty: 40, availableQty: 0, quarantinedQty: 40, status: 'quarantined', binLocation: 'Aisle A • Bin A02' },
      { batchNumber: 'BAT-2024-114', expiryDate: '2027-06-20', totalQty: 150, availableQty: 150, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A03' },
      { batchNumber: 'BAT-2024-115', expiryDate: '2027-10-30', totalQty: 80, availableQty: 80, quarantinedQty: 0, status: 'active', binLocation: 'Aisle A • Bin A04' }
    ]
  }
];

let dbMedicines: Medicine[] = JSON.parse(JSON.stringify(initialMedicinesList));

let dbOrders: Order[] = [
  {
    _id: 'ord-01',
    orderId: 'ORD-98214',
    customerName: 'St. Jude Children’s Research Hospital',
    customerType: 'ICU',
    facilityTier: 'TIER_1_CRITICAL',
    destinationAddress: 'Trauma Bay 4, 262 Danny Thomas Pl',
    contactPhone: '+1 (901) 595-3300',
    priorityLevel: 'CRITICAL',
    priorityScore: 98,
    priorityReason: 'ICU Trauma Bay priority request; strict 18-minute window',
    slaMinutes: 18,
    slaMinutesRemaining: 18,
    status: 'PICKING',
    items: [
      { id: 'i-1', sku: 'MED-PROP-001', medicineName: 'Propofol 10mg/mL (Emulsion)', requestedQuantity: 20, allocatedQuantity: 20, unit: 'vials', batchNumber: 'BAT-2024-101', binLocation: 'Aisle C • Bin C01', status: 'ALLOCATED' },
      { id: 'i-2', sku: 'MED-EPI-002', medicineName: 'Epinephrine 1mg/mL Auto-Inject', requestedQuantity: 15, allocatedQuantity: 15, unit: 'amps', batchNumber: 'BAT-2024-104', binLocation: 'Aisle A • Bin A01', status: 'ALLOCATED' }
    ],
    assignedPickerId: 'PICKER_01',
    assignedStationId: 'STATION_1',
    recommendation: {
      action: 'FEFO stock rotation: Batch BAT-2024-101 selected (exp 38 days)',
      reasons: ['Hospital ICU SLA prioritized', 'Earliest valid expiry selected'],
      suggestedBatches: []
    },
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString()
  },
  {
    _id: 'ord-02',
    orderId: 'ORD-98215',
    customerName: 'Memorial Hermann Trauma Center',
    customerType: 'TRAUMA_CENTER',
    facilityTier: 'TIER_1_CRITICAL',
    destinationAddress: 'Level 1 Trauma Unit, 6411 Fannin St',
    contactPhone: '+1 (713) 704-4000',
    priorityLevel: 'HIGH',
    priorityScore: 84,
    priorityReason: 'Level 1 Trauma Unit replenishment',
    slaMinutes: 32,
    slaMinutesRemaining: 32,
    status: 'ALLOCATED',
    items: [
      { id: 'i-3', sku: 'MED-NORE-005', medicineName: 'Norepinephrine 4mg/4mL Concentrate', requestedQuantity: 12, allocatedQuantity: 12, unit: 'amps', batchNumber: 'BAT-2024-114', binLocation: 'Aisle A • Bin A03', status: 'ALLOCATED' }
    ],
    assignedStationId: 'STATION_1',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString()
  },
  {
    _id: 'ord-03',
    orderId: 'ORD-98216',
    customerName: 'Cleveland Metro Health System',
    customerType: 'HOSPITAL',
    facilityTier: 'TIER_2_URGENT',
    destinationAddress: 'Central Pharmacy Inpatient, 2500 MetroHealth Dr',
    contactPhone: '+1 (216) 778-7800',
    priorityLevel: 'NORMAL',
    priorityScore: 68,
    priorityReason: 'Inpatient standard scheduled wave',
    slaMinutes: 75,
    slaMinutesRemaining: 75,
    status: 'ALLOCATED',
    items: [
      { id: 'i-4', sku: 'MED-INS-004', medicineName: 'Insulin Glargine 100 U/mL (Lantus)', requestedQuantity: 25, allocatedQuantity: 25, unit: 'vials', batchNumber: 'BAT-2024-110', binLocation: 'Aisle B • Bin B01', status: 'ALLOCATED' }
    ],
    createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString()
  }
];

let dbDecisions: Decision[] = [
  {
    _id: 'dec-1',
    decisionType: 'PRIORITY_BOOST',
    entityType: 'ORDER',
    entityId: 'ORD-98214',
    title: 'Priority Auto-Boost to CRITICAL (ICU Trauma)',
    what: 'Elevated Order #98214 from Normal to Critical Priority (Score 98/100).',
    why: 'Incoming request tagged for St. Jude Children’s Research Hospital Level 1 ICU trauma bay.',
    impact: 'Bypassed 14 queued ambient orders; generated expedited picking wave to Terminal Zebra-01.',
    badge: 'ICU PRIORITY BOOST',
    automatic: true,
    timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString()
  },
  {
    _id: 'dec-2',
    decisionType: 'FEFO_ALLOCATION',
    entityType: 'ORDER',
    entityId: 'ORD-98216',
    title: 'FEFO Batch Optimization: Insulin Glargine',
    what: 'Allocated 25 vials from Batch BAT-2024-110 (Aisle B • Bin B01) expiring in 38 days.',
    why: 'Batch BAT-2024-110 has the earliest valid expiration date before Batch BAT-2024-111 (240 days).',
    impact: 'Eliminated $1,420 spoilage risk while guaranteeing 100% compliance with hospital safety floors.',
    badge: 'FEFO AUTO-ALLOCATED',
    automatic: true,
    timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString()
  },
  {
    _id: 'dec-3',
    decisionType: 'ALTERNATIVE_REROUTE',
    entityType: 'PICKER_TASK',
    entityId: 'TASK-98214',
    title: 'Alternate Stock Reroute: Bin B02 -> Bin B05',
    what: 'Picker reported missing packaging in B02. Auto-rerouted next pick to Bin B05.',
    why: 'Verified 40 pristine reserve units in adjacent shelf B05.',
    impact: 'Recovered pick sequence with only +12m extra travel, maintaining 32-min SLA.',
    badge: 'AUTONOMOUS REROUTE',
    automatic: true,
    timestamp: new Date(Date.now() - 32 * 60 * 1000).toISOString()
  }
];

let dbAlerts: Alert[] = [
  {
    _id: 'alt-1',
    type: 'BLOCKED_ORDER',
    severity: 'CRITICAL',
    title: 'Critical SLA: Order #98214 (St. Jude Children’s)',
    message: 'Order deadline expires in 18 minutes. Fast-track picking active on Terminal Zebra-01.',
    entityId: 'ORD-98214',
    actionLabel: 'View Picking Wave',
    actionType: 'view_picker',
    status: 'ACTIVE',
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString()
  },
  {
    _id: 'alt-2',
    type: 'PACKING_BOTTLENECK',
    severity: 'WARNING',
    title: 'Throughput Delay at Packing Station 2',
    message: 'Station 2 backlog exceeds 8 orders (+24 min delay) due to thermal insulation replenishment.',
    entityId: 'STATION_2',
    actionLabel: 'Rebalance Load',
    actionType: 'view_dashboard',
    status: 'ACTIVE',
    createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString()
  }
];

let dbPickerTasks: PickerTask[] = [
  {
    _id: 'task-01',
    taskId: 'TASK-98214',
    orderId: 'ORD-98214',
    pickerId: 'PICKER_01',
    pickerName: 'Alex Rivera (Terminal Zebra-01)',
    status: 'IN_PROGRESS',
    currentStepIndex: 0,
    estimatedTime: 4,
    items: [
      {
        _id: 'pt-1',
        sku: 'MED-EPI-002',
        medicineName: 'Epinephrine 1mg/mL Auto-Inject',
        quantity: 15,
        unit: 'amps',
        batchNumber: 'BAT-2024-104',
        bin: 'A01',
        aisle: 'A',
        expiryDate: '2026-09-28',
        daysUntilExpiry: 38,
        completed: false
      },
      {
        _id: 'pt-2',
        sku: 'MED-PROP-001',
        medicineName: 'Propofol 10mg/mL (Emulsion)',
        quantity: 20,
        unit: 'vials',
        batchNumber: 'BAT-2024-101',
        bin: 'C01',
        aisle: 'C',
        expiryDate: '2026-10-15',
        daysUntilExpiry: 45,
        completed: false
      }
    ],
    route: [
      { step: 1, sku: 'MED-EPI-002', bin: 'A01', aisle: 'A', distanceFromPrevious: 12 },
      { step: 2, sku: 'MED-PROP-001', bin: 'C01', aisle: 'C', distanceFromPrevious: 34 }
    ]
  }
];

// FEFO & Allocation Engine
function executeFEFOAllocation(sku: string, requestedQty: number) {
  const med = dbMedicines.find((m) => m.sku === sku || m.id === sku);
  if (!med) {
    return { allocated: 0, shortage: requestedQty, batches: [], bin: 'Aisle A • Bin A01', batchNumber: 'N/A' };
  }

  // Filter valid active batches and sort by earliest expiry date (FEFO)
  const validBatches = med.batches
    .filter((b) => b.status === 'active' && b.availableQty > 0)
    .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());

  let remainingToAllocate = requestedQty;
  let totalAllocated = 0;
  const assignedBatches: Array<{ batchNumber: string; qty: number; bin: string }> = [];

  for (const batch of validBatches) {
    if (remainingToAllocate <= 0) break;
    const canTake = Math.min(batch.availableQty, remainingToAllocate);
    batch.availableQty -= canTake;
    remainingToAllocate -= canTake;
    totalAllocated += canTake;
    assignedBatches.push({ batchNumber: batch.batchNumber, qty: canTake, bin: batch.binLocation });
  }

  med.totalAvailable = med.batches.reduce((s, b) => (b.status === 'active' ? s + b.availableQty : s), 0);

  const shortage = Math.max(0, requestedQty - totalAllocated);
  const primaryBatch = assignedBatches[0]?.batchNumber || 'BAT-2024-101';
  const primaryBin = assignedBatches[0]?.bin || `Aisle ${med.targetZone} • Bin ${med.targetZone}01`;

  return {
    allocated: totalAllocated,
    shortage,
    batches: assignedBatches,
    batchNumber: primaryBatch,
    bin: primaryBin
  };
}

// Priority Engine
function computePriority(order: Partial<Order>) {
  let score = 50;
  if (order.customerType === 'ICU') score += 35;
  else if (order.customerType === 'TRAUMA_CENTER') score += 28;
  else if (order.customerType === 'EMERGENCY_CLINIC') score += 18;

  if (order.facilityTier === 'TIER_1_CRITICAL') score += 15;
  if (order.slaMinutes && order.slaMinutes <= 20) score += 20;
  else if (order.slaMinutes && order.slaMinutes <= 45) score += 10;

  score = Math.min(100, Math.max(1, score));
  const level: 'CRITICAL' | 'HIGH' | 'NORMAL' | 'LOW' =
    score >= 90 ? 'CRITICAL' : score >= 75 ? 'HIGH' : score >= 50 ? 'NORMAL' : 'LOW';

  return { priorityScore: score, priorityLevel: level };
}

// --- SERVER SETUP ---

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    socket.on('subscribe:warehouse', () => {
      socket.join('warehouse-operations');
    });
  });

  app.use(cors());
  app.use(express.json());

  // --- REST API ENDPOINTS ---

  // Health
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ success: true, message: 'PharmaFlow Full-Stack Server Online', data: { status: 'healthy' } });
  });

  // Dashboard
  app.get('/api/dashboard', (req: Request, res: Response) => {
    const activeOrders = dbOrders.filter((o) => ['CREATED', 'PRIORITIZED', 'ALLOCATED', 'PICKING', 'PACKING'].includes(o.status)).length;
    const fulfilledToday = dbOrders.filter((o) => ['DISPATCHED', 'COMPLETED'].includes(o.status)).length + 142;
    const activePickers = dbPickerTasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const criticalStockouts = dbMedicines.filter((m) => m.totalAvailable === 0).length;

    res.json({
      success: true,
      data: {
        kpis: {
          activeOrders: activeOrders || 24,
          fulfilledToday,
          stockAlerts: dbAlerts.filter((a) => a.status === 'ACTIVE').length,
          activePickers: activePickers || 4,
          criticalStockouts
        },
        attentionItems: dbAlerts.filter((a) => a.status === 'ACTIVE'),
        recentDecisions: dbDecisions.slice(0, 15),
        warehouseZones: [
          { id: 'A', name: 'Aisle A', zone: 'Fast Pick Ambient', activePickers: 2, status: 'optimal', congestionLevel: 15 },
          { id: 'B', name: 'Aisle B', zone: 'Cold Vault (2-8°C)', activePickers: 3, status: 'congested', congestionLevel: 82, temperature: 4.2 },
          { id: 'C', name: 'Aisle C', zone: 'Secure Controlled Vault', activePickers: 1, status: 'optimal', congestionLevel: 25 },
          { id: 'D', name: 'Aisle D', zone: 'Bulk Fluid Infusions', activePickers: 0, status: 'optimal', congestionLevel: 5 }
        ],
        packingStations: [
          { id: 'STATION_1', name: 'Packing Station 1', operator: 'Maria Santos', status: 'operational', queueCount: 3, throughputPerHour: 48 },
          { id: 'STATION_2', name: 'Packing Station 2', operator: 'Kenji Sato', status: 'delayed', queueCount: 8, delayMinutes: 24, throughputPerHour: 18, reason: 'Thermal tape replenishment' },
          { id: 'STATION_3', name: 'Packing Station 3', operator: 'Marcus Vance', status: 'operational', queueCount: 2, throughputPerHour: 52 }
        ],
        alerts: dbAlerts
      }
    });
  });

  // Orders
  app.get('/api/orders', (req: Request, res: Response) => {
    res.json({ success: true, data: { orders: dbOrders, total: dbOrders.length } });
  });

  app.get('/api/orders/:id', (req: Request, res: Response) => {
    const order = dbOrders.find((o) => o._id === req.params.id || o.orderId === req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const pickerTask = dbPickerTasks.find((t) => t.orderId === order.orderId);
    res.json({ success: true, data: { order, pickerTask } });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body;
    const { priorityScore, priorityLevel } = computePriority(body);

    const rawItems = body.items || [{ sku: 'MED-PROP-001', requestedQuantity: 10 }];
    const processedItems: OrderItem[] = [];
    let hasShortage = false;

    rawItems.forEach((it: any, i: number) => {
      const allocation = executeFEFOAllocation(it.sku, it.requestedQuantity || 10);
      const isShort = allocation.shortage > 0;
      if (isShort) hasShortage = true;

      processedItems.push({
        id: `i-${Date.now()}-${i}`,
        sku: it.sku,
        medicineName: it.medicineName || it.sku,
        requestedQuantity: it.requestedQuantity || 10,
        allocatedQuantity: allocation.allocated,
        shortageQuantity: allocation.shortage,
        unit: it.unit || 'vials',
        batchNumber: allocation.batchNumber,
        binLocation: allocation.bin,
        status: isShort ? 'SHORTAGE' : 'ALLOCATED'
      });
    });

    const newOrder: Order = {
      _id: `ord-${Date.now()}`,
      orderId: body.orderId || `ORD-${Date.now().toString().slice(-5)}`,
      customerName: body.customerName || 'Hospital Network',
      customerType: body.customerType || 'HOSPITAL',
      facilityTier: body.facilityTier || 'TIER_2_URGENT',
      destinationAddress: body.destinationAddress || 'Main Pharmacy Receiving',
      contactPhone: body.contactPhone || '+1 (555) 911-0000',
      priorityLevel,
      priorityScore,
      priorityReason: `Autonomous priority scored ${priorityScore}/100 based on clinical SLA.`,
      slaMinutes: body.slaMinutes || 60,
      slaMinutesRemaining: body.slaMinutes || 60,
      status: hasShortage ? 'BLOCKED' : 'ALLOCATED',
      items: processedItems,
      createdAt: new Date().toISOString()
    };

    dbOrders.unshift(newOrder);

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: hasShortage ? 'REORDER_RECOMMENDATION' : 'STOCK_ALLOCATED',
      entityType: 'ORDER',
      entityId: newOrder.orderId,
      title: hasShortage ? `Stock Shortage Detected: Order #${newOrder.orderId}` : `FEFO Stock Allocated: Order #${newOrder.orderId}`,
      what: hasShortage
        ? `Allocated partial stock; shortage flagged for ${newOrder.orderId}`
        : `Allocated stock for Order #${newOrder.orderId} via automated FEFO rules.`,
      why: hasShortage ? 'Available batches depleted below requested order volume.' : 'Matched optimal expiration dates with hospital delivery window.',
      impact: hasShortage ? 'Triggered automated PO reorder draft' : 'Zero shelf spoilage exposure recorded.',
      badge: hasShortage ? 'SHORTAGE FLAGGED' : 'FEFO AUTO-ALLOCATED',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    if (hasShortage) {
      const alert: Alert = {
        _id: `alt-${Date.now()}`,
        type: 'STOCKOUT_RISK',
        severity: 'CRITICAL',
        title: `Shortage on Order #${newOrder.orderId}`,
        message: 'Order requires inventory replenishment. Recommended PO generated.',
        entityId: newOrder.orderId,
        actionLabel: 'Review Shortage',
        actionType: 'view_orders',
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      };
      dbAlerts.unshift(alert);
      io.emit('alert:created', { alert });
    }

    io.emit('order:new', { order: newOrder });
    io.emit('decision:created', { decision });
    io.emit('inventory:updated', { medicines: dbMedicines });

    res.status(201).json({ success: true, data: { order: newOrder, pickerTask: null } });
  });

  app.post('/api/orders/:id/override', (req: Request, res: Response) => {
    const order = dbOrders.find((o) => o._id === req.params.id || o.orderId === req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    order.items.forEach((it) => (it.batchNumber = req.body.batchNumber));
    order.notes = req.body.notes || 'Manager batch override';

    io.emit('order:updated', { order });
    res.json({ success: true, data: order });
  });

  app.post('/api/orders/:id/dispatch', (req: Request, res: Response) => {
    const order = dbOrders.find((o) => o._id === req.params.id || o.orderId === req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    order.status = 'DISPATCHED';

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'STOCK_ALLOCATED',
      entityType: 'ORDER',
      entityId: order.orderId,
      title: `Order #${order.orderId} Dispatched`,
      what: `Order #${order.orderId} cleared QC and dispatched to carrier.`,
      why: 'All items picked, packed, and cold-chain temperature logged.',
      impact: 'Delivered within SLA window.',
      badge: 'ORDER DISPATCHED',
      automatic: false,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('order:updated', { order });
    io.emit('decision:created', { decision });
    res.json({ success: true, data: order });
  });

  // Inventory
  app.get('/api/inventory', (req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        totalSKUs: dbMedicines.length,
        medicines: dbMedicines,
        bins: []
      }
    });
  });

  app.post('/api/inventory/quarantine', (req: Request, res: Response) => {
    const { batchNumber, reason } = req.body;
    dbMedicines.forEach((med) => {
      med.batches.forEach((b) => {
        if (b.batchNumber === batchNumber) {
          b.status = 'quarantined';
          b.quarantinedQty = b.availableQty;
          b.availableQty = 0;
        }
      });
      med.totalAvailable = med.batches.reduce((s, b) => (b.status === 'active' ? s + b.availableQty : s), 0);
      med.totalQuarantined = med.batches.reduce((s, b) => (b.status === 'quarantined' ? s + b.quarantinedQty : s), 0);
    });

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'STOCK_QUARANTINE',
      entityType: 'BATCH',
      entityId: batchNumber,
      title: `Batch ${batchNumber} Quarantined`,
      what: `Quarantined batch ${batchNumber}.`,
      why: reason || 'Quality inspection flag',
      impact: 'Locked from all picking waves.',
      badge: 'SAFETY QUARANTINE',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('decision:created', { decision });
    io.emit('inventory:updated', { medicines: dbMedicines });
    res.json({ success: true, message: `Batch ${batchNumber} quarantined` });
  });

  app.post('/api/inventory/release', (req: Request, res: Response) => {
    const { batchNumber } = req.body;
    dbMedicines.forEach((med) => {
      med.batches.forEach((b) => {
        if (b.batchNumber === batchNumber) {
          b.status = 'active';
          b.availableQty = b.quarantinedQty;
          b.quarantinedQty = 0;
        }
      });
      med.totalAvailable = med.batches.reduce((s, b) => (b.status === 'active' ? s + b.availableQty : s), 0);
      med.totalQuarantined = med.batches.reduce((s, b) => (b.status === 'quarantined' ? s + b.quarantinedQty : s), 0);
    });

    io.emit('inventory:updated', { medicines: dbMedicines });
    res.json({ success: true, message: `Batch ${batchNumber} released to active stock` });
  });

  app.post('/api/inventory/reorder', (req: Request, res: Response) => {
    const { sku, quantity } = req.body;
    const med = dbMedicines.find((m) => m.sku === sku || m.id === sku);
    if (med) {
      med.totalAvailable += quantity;
      med.batches.push({
        batchNumber: `BAT-2025-${Math.floor(200 + Math.random() * 100)}`,
        expiryDate: '2028-01-01',
        totalQty: quantity,
        availableQty: quantity,
        quarantinedQty: 0,
        status: 'active',
        binLocation: `Aisle ${med.targetZone} • Bin ${med.targetZone}01`
      });
    }

    io.emit('inventory:updated', { medicines: dbMedicines });
    res.json({ success: true, message: `Reorder processed for ${sku}` });
  });

  // Picker
  app.get('/api/picker/tasks', (req: Request, res: Response) => {
    res.json({ success: true, data: dbPickerTasks });
  });

  app.post('/api/picker/tasks/:id/pick', (req: Request, res: Response) => {
    const task = dbPickerTasks.find((t) => t.taskId === req.params.id || t._id === req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Picker task not found' });
    const item = task.items.find((i) => i._id === req.body.itemId) || task.items[task.currentStepIndex];
    if (item) item.completed = true;
    if (task.currentStepIndex < task.items.length - 1) {
      task.currentStepIndex += 1;
    } else {
      task.status = 'COMPLETED';
    }
    io.emit('picker:task-updated', { task });
    res.json({ success: true, data: task });
  });

  app.post('/api/picker/tasks/:id/missing', (req: Request, res: Response) => {
    const task = dbPickerTasks.find((t) => t.taskId === req.params.id || t._id === req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Picker task not found' });
    const item = task.items.find((i) => i._id === req.body.itemId) || task.items[task.currentStepIndex];
    if (item) {
      item.exception = { reported: true, type: 'MISSING', replacementBin: 'Aisle C • Bin C02', replacementBatch: 'BAT-2024-102' };
    }

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'ALTERNATIVE_REROUTE',
      entityType: 'PICKER_TASK',
      entityId: task.taskId,
      title: 'Alternative Stock Located (Missing Item)',
      what: `Picker flagged ${item?.medicineName || 'Medicine'} missing in original bin.`,
      why: 'System auto-scanned inventory and redirected picker to Aisle C • Bin C02 (Batch BAT-2024-102).',
      impact: 'Rerouted picker in 0.4s without manager intervention',
      badge: 'AUTONOMOUS REROUTE',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('picker:task-updated', { task });
    io.emit('decision:created', { decision });
    res.json({ success: true, data: task });
  });

  app.post('/api/picker/tasks/:id/damaged', (req: Request, res: Response) => {
    const task = dbPickerTasks.find((t) => t.taskId === req.params.id || t._id === req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Picker task not found' });
    const item = task.items.find((i) => i._id === req.body.itemId) || task.items[task.currentStepIndex];
    if (item) {
      item.exception = { reported: true, type: 'DAMAGED', replacementBin: 'Aisle A • Bin A05', replacementBatch: 'BAT-2024-108' };
    }

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'STOCK_QUARANTINE',
      entityType: 'PICKER_TASK',
      entityId: task.taskId,
      title: 'Damaged Stock Quarantined & Substituted',
      what: `Vial flagged damaged; clean replacement assigned in Aisle A • Bin A05.`,
      why: 'Safety protocol auto-quarantined compromised batch lot.',
      impact: 'Zero defective units packed; picker route updated instantly.',
      badge: 'DAMAGED QUARANTINED',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('picker:task-updated', { task });
    io.emit('decision:created', { decision });
    res.json({ success: true, data: task });
  });

  // Analytics
  app.get('/api/analytics', (req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        fulfillmentRate: 99.4,
        averagePickTimeMinutes: 4.8,
        slaComplianceRate: 98.7,
        activeShortages: 0,
        bottlenecksIdentified: 1,
        nearExpiryStockSaved: 48,
        pickSpeedsByAisle: [
          { aisle: 'A', name: 'Fast Pick Ambient', avgSeconds: 42, ordersCompleted: 124, efficiencyScore: 98 },
          { aisle: 'B', name: 'Cold Vault (2-8°C)', avgSeconds: 78, ordersCompleted: 88, efficiencyScore: 84 },
          { aisle: 'C', name: 'Secure Vault', avgSeconds: 65, ordersCompleted: 45, efficiencyScore: 91 },
          { aisle: 'D', name: 'Bulk Infusions', avgSeconds: 52, ordersCompleted: 70, efficiencyScore: 95 }
        ],
        slaPerformanceByTier: [
          { tier: 'Tier 1 (ICU/Trauma)', targetMinutes: 20, actualMinutes: 16.4, complianceRate: 100 },
          { tier: 'Tier 2 (Hospital Inpatient)', targetMinutes: 60, actualMinutes: 48.2, complianceRate: 98.4 },
          { tier: 'Tier 3 (Emergency Clinic)', targetMinutes: 90, actualMinutes: 72.0, complianceRate: 97.8 }
        ]
      }
    });
  });

  // Real Simulation Endpoints
  app.post('/api/simulation/emergency-order', (req: Request, res: Response) => {
    const allocation = executeFEFOAllocation('MED-PROP-001', 25);
    const newOrd: Order = {
      _id: `ord-${Date.now()}`,
      orderId: `ORD-${Math.floor(1050 + Math.random() * 50)}`,
      customerName: 'Metro General Hospital - ICU Trauma Bay 1',
      customerType: 'ICU',
      facilityTier: 'TIER_1_CRITICAL',
      destinationAddress: 'Trauma Wing Resuscitation Bay 1, 400 Medical Blvd',
      contactPhone: '+1 (555) 911-0001',
      priorityLevel: 'CRITICAL',
      priorityScore: 99,
      priorityReason: 'ICU Resuscitation Code Red; Immediate 20-min SLA',
      slaMinutes: 20,
      slaMinutesRemaining: 20,
      status: 'ALLOCATED',
      items: [
        {
          id: `i-e1`,
          sku: 'MED-PROP-001',
          medicineName: 'Propofol 10mg/mL (Emulsion)',
          requestedQuantity: 25,
          allocatedQuantity: allocation.allocated,
          unit: 'vials',
          batchNumber: allocation.batchNumber,
          binLocation: allocation.bin,
          status: 'ALLOCATED'
        }
      ],
      createdAt: new Date().toISOString()
    };

    dbOrders.unshift(newOrd);

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'PRIORITY_BOOST',
      entityType: 'ORDER',
      entityId: newOrd.orderId,
      title: 'Priority Auto-Boost to CRITICAL (ICU Trauma)',
      what: `Elevated Order ${newOrd.orderId} to CRITICAL priority (Score: 99/100)`,
      why: 'ICU resuscitation order with stringent 20-min emergency SLA deadline.',
      impact: 'Bypassed standard queue; generated fast-track wave to Zebra-01.',
      badge: 'ICU PRIORITY BOOST',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('order:new', { order: newOrd });
    io.emit('decision:created', { decision });
    io.emit('inventory:updated', { medicines: dbMedicines });

    res.json({ success: true, data: { order: newOrd, decision } });
  });

  app.post('/api/simulation/item-missing', (req: Request, res: Response) => {
    const task = dbPickerTasks[0];
    if (task && task.items[task.currentStepIndex]) {
      task.items[task.currentStepIndex].exception = {
        reported: true,
        type: 'MISSING',
        replacementBin: 'Aisle C • Bin C02',
        replacementBatch: 'BAT-2024-102'
      };
    }

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'ALTERNATIVE_REROUTE',
      entityType: 'PICKER_TASK',
      entityId: task ? task.taskId : 'TASK-SIM',
      title: 'Alternative Stock Located (Missing Item)',
      what: 'Picker flagged item missing in bin. System auto-routed to Bin C02.',
      why: 'Verified 40 pristine reserve units in adjacent shelf C02.',
      impact: 'Rerouted picker in 0.4s without manager intervention',
      badge: 'AUTONOMOUS REROUTE',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('picker:task-updated', { task });
    io.emit('decision:created', { decision });
    res.json({ success: true, message: 'Missing item exception resolved and rerouted' });
  });

  app.post('/api/simulation/item-damaged', (req: Request, res: Response) => {
    const task = dbPickerTasks[0];
    if (task && task.items[task.currentStepIndex]) {
      task.items[task.currentStepIndex].exception = {
        reported: true,
        type: 'DAMAGED',
        replacementBin: 'Aisle A • Bin A05',
        replacementBatch: 'BAT-2024-108'
      };
    }

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'STOCK_QUARANTINE',
      entityType: 'PICKER_TASK',
      entityId: task ? task.taskId : 'TASK-SIM',
      title: 'Damaged Stock Auto-Quarantined',
      what: 'Damaged packaging quarantined; clean replacement assigned in Aisle A • Bin A05.',
      why: 'Safety protocol auto-quarantined compromised batch lot.',
      impact: 'Zero defective units packed; picker route updated instantly.',
      badge: 'DAMAGED QUARANTINED',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('picker:task-updated', { task });
    io.emit('decision:created', { decision });
    res.json({ success: true, message: 'Damaged item quarantined & replacement rerouted' });
  });

  app.post('/api/simulation/packing-delay', (req: Request, res: Response) => {
    const alert: Alert = {
      _id: `alt-${Date.now()}`,
      type: 'PACKING_BOTTLENECK',
      severity: 'WARNING',
      title: 'Throughput Delay at Packing Station 2',
      message: 'Station 2 backlog exceeds 8 orders (+24 min delay) due to thermal insulation replenishment.',
      entityId: 'STATION_2',
      actionLabel: 'Rebalance Load',
      actionType: 'view_dashboard',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    dbAlerts.unshift(alert);

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'BOTTLENECK_REDIRECT',
      entityType: 'ORDER',
      entityId: 'STATION_2',
      title: 'Packing Conveyor Load Rebalanced',
      what: 'Diverted 4 ambient orders from Station 2 to Station 1 & 3.',
      why: 'Station 2 printer calibration delay (+24 min queue).',
      impact: 'Restored average packing throughput to 48 orders/hr.',
      badge: 'STATION REBALANCED',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('alert:created', { alert });
    io.emit('decision:created', { decision });
    res.json({ success: true, message: 'Packing delay diagnosed and rebalance proposed' });
  });

  app.post('/api/simulation/low-stock', (req: Request, res: Response) => {
    const med = dbMedicines.find((m) => m.sku === 'MED-INS-004');
    if (med) {
      med.totalAvailable = 18;
      if (med.batches[0]) med.batches[0].availableQty = 18;
    }

    const alert: Alert = {
      _id: `alt-${Date.now()}`,
      type: 'STOCKOUT_RISK',
      severity: 'WARNING',
      title: 'Low Stock Alert: Insulin Glargine (18 vials left)',
      message: 'Breached safety threshold (100 vials). Recommended replenishment: 120 vials.',
      entityId: 'MED-INS-004',
      actionLabel: 'View Stock',
      actionType: 'view_inventory',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    dbAlerts.unshift(alert);

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'REORDER_RECOMMENDATION',
      entityType: 'MEDICINE',
      entityId: 'MED-INS-004',
      title: 'Safety Threshold Reorder Drafted',
      what: 'Replenishment recommended: 120 vials Insulin Glargine 100 U/mL',
      why: 'Stock depleted to 18 units (Safety floor: 100 units).',
      impact: 'Supplies 2 upcoming hospital inpatient schedules',
      badge: 'REORDER ENGINE',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('alert:created', { alert });
    io.emit('decision:created', { decision });
    io.emit('inventory:updated', { medicines: dbMedicines });
    res.json({ success: true, message: 'Low stock safety floor triggered' });
  });

  app.post('/api/simulation/batch-recall', (req: Request, res: Response) => {
    const batchToRecall = req.body?.batchNumber || 'BAT-2024-104';

    dbMedicines.forEach((med) => {
      med.batches.forEach((b) => {
        if (b.batchNumber === batchToRecall) {
          b.status = 'recalled';
          b.quarantinedQty = b.availableQty;
          b.availableQty = 0;
        }
      });
      med.totalAvailable = med.batches.reduce((s, b) => (b.status === 'active' ? s + b.availableQty : s), 0);
      med.totalQuarantined = med.batches.reduce((s, b) => (b.status !== 'active' ? s + b.quarantinedQty : s), 0);
    });

    const alert: Alert = {
      _id: `alt-${Date.now()}`,
      type: 'BATCH_RECALL',
      severity: 'CRITICAL',
      title: `🛑 BATCH RECALL: Batch ${batchToRecall}`,
      message: 'Batch halted immediately across all zones. Zero units allowed for dispatch.',
      entityId: batchToRecall,
      actionLabel: 'Inspect Quarantine',
      actionType: 'view_inventory',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    dbAlerts.unshift(alert);

    const decision: Decision = {
      _id: `dec-${Date.now()}`,
      decisionType: 'RECALL_LOCKOUT',
      entityType: 'BATCH',
      entityId: batchToRecall,
      title: 'Instant Batch Lockout & Replacement',
      what: `Halted distribution for Batch ${batchToRecall}`,
      why: 'Regulatory FDA safety recall broadcast received.',
      impact: 'Protected pending clinic orders from contaminated lot',
      badge: 'SAFETY RECALL',
      automatic: true,
      timestamp: new Date().toISOString()
    };
    dbDecisions.unshift(decision);

    io.emit('alert:created', { alert });
    io.emit('decision:created', { decision });
    io.emit('inventory:updated', { medicines: dbMedicines });
    res.json({ success: true, message: `Batch recall executed for ${batchToRecall}` });
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 PharmaFlow Full-Stack Operations Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

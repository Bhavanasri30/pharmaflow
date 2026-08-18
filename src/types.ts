export type PriorityLevel = 'critical' | 'high' | 'normal' | 'low';

export type TabType = 'dashboard' | 'orders' | 'inventory' | 'picker' | 'analytics';

export type SocketStatusType = 'LIVE' | 'RECONNECTING' | 'OFFLINE';

export type OrderStatus =
  | 'pending_review'
  | 'allocated'
  | 'picking'
  | 'packing'
  | 'dispatched'
  | 'exception'
  | 'backordered';

export interface OrderItem {
  id: string;
  medicineId: string;
  medicineName: string;
  genericName: string;
  requestedQty: number;
  allocatedQty: number;
  unit: string;
  allocatedBatchId?: string;
  allocatedBatchNumber?: string;
  allocatedBinId?: string;
  status: 'allocated' | 'partial' | 'shortage' | 'quarantined_substitute';
}

export interface Customer {
  id: string;
  name: string;
  type: 'Hospital ICU' | 'Hospital Trauma' | 'Emergency Clinic' | 'Retail Pharmacy' | 'Regional Health Center';
  tier: 'tier1_emergency' | 'tier2_hospital' | 'tier3_clinic' | 'tier4_pharmacy';
  address: string;
  contactPhone: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: Customer;
  items: OrderItem[];
  priority: PriorityLevel;
  priorityScore: number; // calculated score (0 - 100)
  priorityBreakdown: {
    emergencyLevel: number;
    slaUrgency: number;
    customerTier: number;
    orderAge: number;
    clinicalCriticality: number;
  };
  slaMinutesRemaining: number;
  totalSlaMinutes: number;
  status: OrderStatus;
  createdAt: string;
  allocatedAt?: string;
  dispatchedAt?: string;
  assignedPickerId?: string;
  assignedPickerName?: string;
  recommendation?: {
    action: string;
    reason: string[];
    batchNumber: string;
    binLocation: string;
    confidence: number;
    shortageQuantity?: number;
  };
  notes?: string;
}

export interface Batch {
  id: string;
  batchNumber: string;
  medicineId: string;
  manufacturingDate: string;
  expiryDate: string;
  daysUntilExpiry: number;
  totalQty: number;
  availableQty: number;
  allocatedQty: number;
  quarantinedQty: number;
  binId: string;
  binLocation: string; // e.g. "Aisle B • Bin B04"
  status: 'active' | 'expiring_soon' | 'critical_expiry' | 'quarantined' | 'recalled';
  storageTemp: '2°C - 8°C (Cold Chain)' | '15°C - 25°C (Controlled Ambient)' | '-20°C (Frozen)';
  qcPassed: boolean;
}

export interface Medicine {
  id: string;
  sku: string;
  name: string;
  genericName: string;
  category: 'Critical Care' | 'Antibiotics' | 'Analgesics' | 'Cardiovascular' | 'Emergency' | 'Respiratory';
  dosageForm: string;
  unit: string;
  safetyStock: number;
  totalAvailable: number;
  totalAllocated: number;
  totalQuarantined: number;
  primaryBin: string;
  batches: Batch[];
  scheduleClass: 'Rx Only' | 'Schedule II Controlled' | 'Schedule IV' | 'OTC';
  temperatureRequirement: string;
}

export interface WarehouseBin {
  id: string;
  binCode: string; // e.g., "A01", "B04"
  aisle: 'A' | 'B' | 'C' | 'D';
  rack: number;
  shelf: number;
  medicineId?: string;
  medicineName?: string;
  currentStock: number;
  maxCapacity: number;
  zone: 'Cold Vault' | 'Secure Controlled' | 'Fast Pick Ambient' | 'Bulk Storage';
  status: 'healthy' | 'warning' | 'critical' | 'quarantined';
  activePickCount: number;
}

export interface AisleStatus {
  id: string;
  name: string;
  zone: string;
  status: 'optimal' | 'congested' | 'delayed';
  activePickers: number;
  congestionLevel: number; // 0 - 100%
  description: string;
}

export interface PackingStationStatus {
  id: string;
  name: string;
  operator: string;
  status: 'operational' | 'delayed' | 'standby';
  currentOrderId?: string;
  queueCount: number;
  delayMinutes: number;
  throughputPerHour: number;
  reason?: string;
}

export interface SystemDecision {
  id: string;
  timestamp: string;
  type:
    | 'allocation'
    | 'priority_boost'
    | 'fefo_selection'
    | 'route_optimization'
    | 'stock_quarantine'
    | 'alternative_reroute'
    | 'reorder_triggered'
    | 'recall_lockout';
  title: string;
  what: string;
  why: string;
  relatedOrderId?: string;
  relatedMedicine?: string;
  impact: string;
  badge: string;
  automated: boolean;
}

export interface WarehouseAlert {
  id: string;
  timestamp: string;
  severity: 'critical' | 'warning' | 'info';
  category:
    | 'emergency_order'
    | 'low_stock'
    | 'expiring_soon'
    | 'station_delay'
    | 'recall'
    | 'picker_exception'
    | 'temperature_drift';
  title: string;
  description: string;
  actionLabel: string;
  actionType: 'review_order' | 'view_stock' | 'investigate_delay' | 'quarantine_batch' | 'reroute_picker';
  targetId?: string;
  resolved: boolean;
}

export interface PickTaskItem {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  medicineId: string;
  medicineName: string;
  dosageForm: string;
  batchNumber: string;
  expiryDate: string;
  daysUntilExpiry: number;
  binLocation: string; // e.g. "Aisle B • Bin B04"
  aisle: 'A' | 'B' | 'C' | 'D';
  binCode: string;
  quantity: number;
  unit: string;
  completed: boolean;
  skipped: boolean;
  exceptionStatus?: 'missing' | 'damaged' | 'resolved';
  replacementBin?: string;
  replacementBatch?: string;
}

export interface PickWave {
  id: string;
  waveNumber: string;
  pickerId: string;
  pickerName: string;
  status: 'in_progress' | 'completed' | 'paused';
  currentStepIndex: number;
  items: PickTaskItem[];
  startTime: string;
  estimatedMinutesRemaining: number;
  routeOptimizedBy: string;
}

export interface AnalyticsData {
  fulfillmentRate: number;
  avgPickTimeMin: number;
  slaSuccessRate: number;
  stockoutRate: number;
  hourlyFulfillment: {
    time: string;
    actual: number;
    target: number;
    emergency: number;
  }[];
  pickerEfficiency: {
    picker: string;
    picksPerHour: number;
    accuracy: number;
    status: string;
  }[];
  slaByFacility: {
    facility: string;
    onTimeRate: number;
    ordersCount: number;
  }[];
  stockoutTrend: {
    day: string;
    stockouts: number;
    nearExpirySaved: number;
  }[];
  bottlenecks: {
    id: string;
    location: string;
    issue: string;
    delayImpact: string;
    severity: 'critical' | 'warning';
    recommendation: string;
  }[];
}

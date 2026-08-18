import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Order,
  Medicine,
  WarehouseBin,
  AisleStatus,
  PackingStationStatus,
  SystemDecision,
  WarehouseAlert,
  PickWave,
  AnalyticsData,
  SocketStatusType
} from '../types';
import {
  initialOrders,
  initialMedicines,
  initialWarehouseBins,
  initialAisles,
  initialPackingStations,
  initialDecisions,
  initialAlerts,
  initialPickWave,
  initialAnalytics
} from '../data/initialData';
import {
  playAlertChime,
  playDecisionPing,
  playScanBeep,
  playSuccessChime,
  setSoundEnabled as setAudioMutedState
} from '../utils/audio';
import * as dashboardApi from '../api/dashboard.api';
import * as ordersApi from '../api/orders.api';
import * as inventoryApi from '../api/inventory.api';
import * as pickerApi from '../api/picker.api';
import * as analyticsApi from '../api/analytics.api';
import * as simulationApi from '../api/simulation.api';
import { getSocket, onSocketStatusChange } from '../socket/socket';

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  type: 'info' | 'success' | 'warning' | 'critical' | 'decision';
  timestamp: string;
}

interface WarehouseContextType {
  orders: Order[];
  medicines: Medicine[];
  bins: WarehouseBin[];
  aisles: AisleStatus[];
  packingStations: PackingStationStatus[];
  decisions: SystemDecision[];
  alerts: WarehouseAlert[];
  pickWave: PickWave;
  analytics: AnalyticsData;
  toasts: ToastMessage[];
  autoSimulate: boolean;
  soundOn: boolean;
  activeOrderDrawer: Order | null;
  activeBinModal: WarehouseBin | null;
  activeTab: 'dashboard' | 'orders' | 'inventory' | 'picker' | 'analytics';
  socketStatus: SocketStatusType;
  isLoading: boolean;
  apiError: string | null;

  setActiveTab: (tab: 'dashboard' | 'orders' | 'inventory' | 'picker' | 'analytics') => void;
  setActiveOrderDrawer: (order: Order | null) => void;
  setActiveBinModal: (bin: WarehouseBin | null) => void;
  dismissToast: (id: string) => void;
  toggleSound: () => void;
  toggleAutoSimulate: () => void;
  refreshData: () => Promise<void>;

  // Actions
  resolveAlert: (alertId: string) => void;
  acceptOrderAllocation: (orderId: string) => void;
  overrideOrderAllocation: (orderId: string, customBatch: string, notes?: string) => void;
  reorderMedicineStock: (medicineId: string, qty: number) => void;
  quarantineBatch: (batchNumber: string, reason: string) => void;
  releaseBatch: (batchNumber: string) => void;

  // Picker actions
  pickerConfirmItem: (itemId: string) => void;
  pickerReportMissingItem: (itemId: string) => { alternativeBin: string; alternativeBatch: string; availableQty: number } | null;
  pickerReportDamagedItem: (itemId: string) => { alternativeBin: string; alternativeBatch: string; availableQty: number } | null;
  pickerRerouteItem: (itemId: string, newBin: string, newBatch: string) => void;
  resetPickWave: () => void;

  // Demo Triggers
  triggerDemoEmergencyOrder: () => void;
  triggerDemoDamagedStock: () => void;
  triggerDemoBatchRecall: () => void;
  triggerDemoLowStockAlert: () => void;
  triggerDemoResolvePackingDelay: () => void;
}

const WarehouseContext = createContext<WarehouseContextType | undefined>(undefined);

// Mappers from backend models to frontend types
const mapBackendOrder = (b: any): Order => {
  const [aisle = 'A', bin = 'A01'] = (b.items?.[0]?.binLocation || 'A • A01').split(' • ');

  const items = (b.items || []).map((it: any, idx: number) => ({
    id: it._id || `item-${idx}`,
    medicineId: it.sku || `med-${idx}`,
    medicineName: it.medicineName || it.sku,
    genericName: it.genericName || it.medicineName || it.sku,
    requestedQty: it.requestedQuantity || it.quantity || 10,
    allocatedQty: it.allocatedQuantity || 0,
    unit: it.unit || 'vials',
    allocatedBatchId: it.batchNumber || 'BAT-01',
    allocatedBatchNumber: it.batchNumber || 'BAT-01',
    allocatedBinId: bin,
    status: it.status === 'SHORTAGE' ? ('shortage' as const) : ('allocated' as const)
  }));

  const customerTypeMap: Record<string, any> = {
    ICU: 'Hospital ICU',
    TRAUMA_CENTER: 'Hospital Trauma',
    EMERGENCY_CLINIC: 'Emergency Clinic',
    PHARMACY: 'Retail Pharmacy',
    HOSPITAL: 'Regional Health Center'
  };

  const statusMap: Record<string, any> = {
    CREATED: 'pending_review',
    PRIORITIZED: 'pending_review',
    ALLOCATED: 'allocated',
    PICKING: 'picking',
    PACKING: 'packing',
    DISPATCHED: 'dispatched',
    COMPLETED: 'dispatched',
    BLOCKED: 'exception'
  };

  return {
    id: b._id || b.orderId,
    orderNumber: (b.orderId || '').replace('ORD-', '') || '98214',
    customer: {
      id: b.customerType || 'cust-1',
      name: b.customerName || 'Central City Hospital',
      type: customerTypeMap[b.customerType] || 'Regional Health Center',
      tier: b.facilityTier === 'TIER_1_CRITICAL' ? 'tier1_emergency' : 'tier2_hospital',
      address: b.destinationAddress || 'Trauma Bay 4, 100 Medical Way',
      contactPhone: b.contactPhone || '+1 (555) 911-0011'
    },
    items,
    priority: (b.priorityLevel || 'NORMAL').toLowerCase() as any,
    priorityScore: b.priorityScore ?? 75,
    priorityBreakdown: {
      emergencyLevel: b.customerType === 'ICU' ? 40 : 25,
      slaUrgency: 30,
      customerTier: 15,
      orderAge: 10,
      clinicalCriticality: 5
    },
    slaMinutesRemaining: b.slaMinutesRemaining ?? b.slaMinutes ?? 45,
    totalSlaMinutes: b.slaMinutes ?? 120,
    status: statusMap[b.status] || 'allocated',
    createdAt: b.createdAt ? new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
    assignedPickerId: b.assignedPickerId,
    recommendation: b.recommendation
      ? {
          action: b.recommendation.action || 'FEFO batch automated allocation',
          reason: b.recommendation.reasons || ['Hospital emergency SLA prioritized'],
          batchNumber: b.items?.[0]?.batchNumber || 'BAT-2024-101',
          binLocation: b.items?.[0]?.binLocation || 'Aisle A • Bin A01',
          confidence: 0.98
        }
      : undefined,
    notes: b.notes || b.priorityReason || ''
  };
};

const mapBackendDecision = (b: any): SystemDecision => {
  const typeMap: Record<string, any> = {
    PRIORITY_BOOST: 'priority_boost',
    FEFO_ALLOCATION: 'fefo_optimization',
    STOCK_ALLOCATED: 'allocation',
    ROUTE_OPTIMIZATION: 'route_optimization',
    ALTERNATIVE_REROUTE: 'alternative_reroute',
    STOCK_QUARANTINE: 'stock_quarantine',
    RECALL_LOCKOUT: 'recall_lockout',
    REORDER_RECOMMENDATION: 'reorder_triggered',
    BOTTLENECK_REDIRECT: 'route_optimization',
    COLD_CHAIN_FLAG: 'stock_quarantine'
  };

  return {
    id: b._id || `dec-${Date.now()}`,
    timestamp: b.timestamp ? new Date(b.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
    type: typeMap[b.decisionType] || 'allocation',
    title: b.title || 'AUTONOMOUS DECISION',
    what: b.what,
    why: b.why,
    impact: b.impact,
    badge: b.badge || 'AUTONOMOUS',
    automated: b.automatic ?? true,
    relatedOrderId: b.entityType === 'ORDER' ? b.entityId : undefined,
    relatedMedicine: b.entityType === 'MEDICINE' ? b.entityId : undefined
  };
};

const mapBackendAlert = (b: any): WarehouseAlert => {
  return {
    id: b._id || `alt-${Date.now()}`,
    timestamp: b.createdAt ? new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
    severity: (b.severity || 'WARNING').toLowerCase() as any,
    category: (b.type || 'BLOCKED_ORDER').toLowerCase() as any,
    title: b.title,
    description: b.message,
    actionLabel: b.actionLabel || 'Investigate',
    actionType: b.actionType || 'review_order',
    targetId: b.entityId,
    resolved: b.status === 'RESOLVED'
  };
};

export const WarehouseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [bins, setBins] = useState<WarehouseBin[]>(initialWarehouseBins);
  const [aisles, setAisles] = useState<AisleStatus[]>(initialAisles);
  const [packingStations, setPackingStations] = useState<PackingStationStatus[]>(initialPackingStations);
  const [decisions, setDecisions] = useState<SystemDecision[]>(initialDecisions);
  const [alerts, setAlerts] = useState<WarehouseAlert[]>(initialAlerts);
  const [pickWave, setPickWave] = useState<PickWave>(initialPickWave);
  const [analytics, setAnalytics] = useState<AnalyticsData>(initialAnalytics);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [autoSimulate, setAutoSimulate] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [socketStatus, setSocketStatus] = useState<SocketStatusType>('LIVE');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'inventory' | 'picker' | 'analytics'>('dashboard');
  const [activeOrderDrawer, setActiveOrderDrawer] = useState<Order | null>(null);
  const [activeBinModal, setActiveBinModal] = useState<WarehouseBin | null>(null);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id' | 'timestamp'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newToast: ToastMessage = {
      ...toast,
      id,
      timestamp: 'Just now'
    };
    setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6500);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleSound = () => {
    const newState = !soundOn;
    setSoundOn(newState);
    setAudioMutedState(newState);
    if (newState) {
      playScanBeep();
    }
  };

  const toggleAutoSimulate = () => {
    setAutoSimulate((prev) => !prev);
    addToast({
      title: !autoSimulate ? 'Autonomous Simulation Resumed' : 'Autonomous Simulation Paused',
      description: !autoSimulate ? 'Background orders and warehouse events are actively streaming.' : 'Manual mode active.',
      type: 'info'
    });
  };

  // Centralized data fetch from real backend
  const refreshData = useCallback(async () => {
    try {
      setIsLoading(true);
      setApiError(null);

      // Fetch dashboard overview
      const dashRes = await dashboardApi.getDashboardOverview().catch(() => null);
      if (dashRes && dashRes.success && dashRes.data) {
        if (dashRes.data.alerts && dashRes.data.alerts.length > 0) {
          setAlerts(dashRes.data.alerts.map(mapBackendAlert));
        }
        if (dashRes.data.recentDecisions && dashRes.data.recentDecisions.length > 0) {
          setDecisions(dashRes.data.recentDecisions.map(mapBackendDecision));
        }
      }

      // Fetch orders
      const ordersRes = await ordersApi.getOrders({ limit: 50 }).catch(() => null);
      if (ordersRes && ordersRes.success && ordersRes.data?.orders?.length > 0) {
        setOrders(ordersRes.data.orders.map(mapBackendOrder));
      }

      // Fetch inventory
      const invRes = await inventoryApi.getInventory().catch(() => null);
      if (invRes && invRes.success && invRes.data?.medicines?.length > 0) {
        // Enriched medicines
        setMedicines(invRes.data.medicines);
      }

      // Fetch picker tasks
      const pickerRes = await pickerApi.getPickerTasks('all').catch(() => null);
      if (pickerRes && pickerRes.success && pickerRes.data?.length > 0) {
        const firstTask = pickerRes.data[0];
        setPickWave({
          id: firstTask.taskId,
          waveNumber: `#${firstTask.taskId.replace('TASK-', '')}`,
          pickerId: firstTask.pickerId || 'P-01',
          pickerName: firstTask.pickerName || 'Alex Rivera (Terminal Zebra-01)',
          status: firstTask.status === 'COMPLETED' ? 'completed' : 'in_progress',
          currentStepIndex: firstTask.currentStepIndex || 0,
          items: (firstTask.items || []).map((it: any, idx: number) => ({
            id: it._id || `pick-${idx}`,
            medicineId: it.sku,
            medicineName: it.medicineName,
            dosageForm: it.dosageForm || 'Vial',
            batchNumber: it.batchNumber,
            expiryDate: it.expiryDate ? new Date(it.expiryDate).toISOString().split('T')[0] : '2026-10-31',
            daysUntilExpiry: it.daysUntilExpiry || 45,
            binLocation: `Aisle ${it.aisle} • Bin ${it.bin}`,
            aisle: it.aisle,
            binCode: it.bin,
            quantity: it.quantity,
            unit: it.unit || 'vials',
            completed: it.completed || false,
            skipped: false,
            exceptionStatus: it.exception?.reported ? (it.exception.type?.toLowerCase() as any) : undefined,
            replacementBin: it.exception?.replacementBin,
            replacementBatch: it.exception?.replacementBatch
          })),
          startTime: '08:45 AM',
          estimatedMinutesRemaining: firstTask.estimatedTime || 4,
          routeOptimizedBy: 'PharmaFlow TSP Aisle Sequence (A→B→C→D)'
        });
      }

      // Fetch analytics
      const analyticsRes = await analyticsApi.getAnalytics().catch(() => null);
      if (analyticsRes && analyticsRes.success && analyticsRes.data) {
        setAnalytics(analyticsRes.data);
      }
    } catch (err: any) {
      console.warn('Backend fetch failed, using local active state:', err.message);
      setApiError('PharmaFlow Backend is running in standalone local mode.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load & Socket.IO client setup
  useEffect(() => {
    refreshData();

    // Socket.IO Status listener
    const unsubscribeStatus = onSocketStatusChange((status) => {
      setSocketStatus(status);
    });

    const socket = getSocket();

    // Listen for Real-Time Backend events
    socket.on('order:new', ({ order }) => {
      if (order) {
        const mapped = mapBackendOrder(order);
        setOrders((prev) => [mapped, ...prev.filter((o) => o.id !== mapped.id)]);
        playAlertChime();
        addToast({
          title: `New Order: #${mapped.orderNumber}`,
          description: `${mapped.customer.name} - Priority: ${mapped.priority.toUpperCase()}`,
          type: mapped.priority === 'critical' ? 'critical' : 'info'
        });
      }
    });

    socket.on('order:updated', ({ order }) => {
      if (order) {
        const mapped = mapBackendOrder(order);
        setOrders((prev) => prev.map((o) => (o.id === mapped.id || o.orderNumber === mapped.orderNumber ? mapped : o)));
      }
    });

    socket.on('decision:created', ({ decision }) => {
      if (decision) {
        const mapped = mapBackendDecision(decision);
        setDecisions((prev) => [mapped, ...prev.filter((d) => d.id !== mapped.id)]);
        playDecisionPing();
        addToast({
          title: mapped.title,
          description: mapped.what,
          type: 'decision'
        });
      }
    });

    socket.on('alert:created', ({ alert }) => {
      if (alert) {
        const mapped = mapBackendAlert(alert);
        setAlerts((prev) => [mapped, ...prev.filter((a) => a.id !== mapped.id)]);
        if (mapped.severity === 'critical') {
          playAlertChime();
        }
      }
    });

    socket.on('alert:resolved', ({ alert }) => {
      if (alert) {
        setAlerts((prev) => prev.map((a) => (a.id === alert._id ? { ...a, resolved: true } : a)));
      }
    });

    socket.on('picker:task-updated', ({ task }) => {
      if (task) {
        setPickWave((prev) => ({
          ...prev,
          currentStepIndex: task.currentStepIndex || prev.currentStepIndex,
          status: task.status === 'COMPLETED' ? 'completed' : 'in_progress',
          items: (task.items || []).map((it: any, idx: number) => ({
            id: it._id || `pick-${idx}`,
            medicineId: it.sku,
            medicineName: it.medicineName,
            dosageForm: it.dosageForm || 'Vial',
            batchNumber: it.batchNumber,
            expiryDate: it.expiryDate ? new Date(it.expiryDate).toISOString().split('T')[0] : '2026-10-31',
            daysUntilExpiry: it.daysUntilExpiry || 45,
            binLocation: `Aisle ${it.aisle} • Bin ${it.bin}`,
            aisle: it.aisle,
            binCode: it.bin,
            quantity: it.quantity,
            unit: it.unit || 'vials',
            completed: it.completed || false,
            skipped: false,
            exceptionStatus: it.exception?.reported ? (it.exception.type?.toLowerCase() as any) : undefined,
            replacementBin: it.exception?.replacementBin,
            replacementBatch: it.exception?.replacementBatch
          }))
        }));
      }
    });

    return () => {
      unsubscribeStatus();
      socket.off('order:new');
      socket.off('order:updated');
      socket.off('decision:created');
      socket.off('alert:created');
      socket.off('alert:resolved');
      socket.off('picker:task-updated');
    };
  }, [addToast, refreshData]);

  // Actions
  const resolveAlert = async (alertId: string) => {
    try {
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, resolved: true } : a)));
      playSuccessChime();
      addToast({
        title: 'Alert Resolved',
        description: 'The warehouse exception has been handled and recorded.',
        type: 'success'
      });
    } catch (e) {
      console.error(e);
    }
  };

  const acceptOrderAllocation = async (orderId: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'picking' as const, allocatedAt: 'Just now' } : o))
    );

    const newDecision: SystemDecision = {
      id: `dec-${Date.now()}`,
      timestamp: 'Just now',
      type: 'allocation',
      title: 'ORDER DISPATCHED TO PICK WAVE',
      what: `Order #${targetOrder.orderNumber} dispatched to active pick schedule`,
      why: 'Manager approved PharmaFlow automated FEFO batch allocation.',
      relatedOrderId: targetOrder.orderNumber,
      impact: 'Picking sequence initiated',
      badge: 'Order Scheduled',
      automated: false
    };

    setDecisions((prev) => [newDecision, ...prev]);
    playDecisionPing();
    addToast({
      title: `Order #${targetOrder.orderNumber} Approved`,
      description: 'Stock allocated and added to active picking wave queue.',
      type: 'decision'
    });

    if (activeOrderDrawer?.id === orderId) {
      setActiveOrderDrawer(null);
    }
  };

  const overrideOrderAllocation = async (orderId: string, customBatch: string, notes?: string) => {
    try {
      await ordersApi.overrideOrderAllocation(orderId, customBatch, notes).catch(() => null);
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id === orderId) {
            return {
              ...o,
              items: o.items.map((item) => ({ ...item, allocatedBatchNumber: customBatch })),
              status: 'picking' as const,
              notes: notes || `Manager manual override to batch ${customBatch}`
            };
          }
          return o;
        })
      );

      const targetOrder = orders.find((o) => o.id === orderId);
      const newDecision: SystemDecision = {
        id: `dec-${Date.now()}`,
        timestamp: 'Just now',
        type: 'allocation',
        title: 'MANUAL BATCH OVERRIDE RECORDED',
        what: `Order #${targetOrder?.orderNumber || orderId} manually assigned to Batch ${customBatch}`,
        why: notes || 'Manager manual stock override.',
        impact: 'Inventory reservation adjusted',
        badge: 'Manual Override',
        automated: false
      };

      setDecisions((prev) => [newDecision, ...prev]);
      playSuccessChime();
      addToast({
        title: `Batch Override Applied`,
        description: `Assigned to Batch ${customBatch}.`,
        type: 'info'
      });

      if (activeOrderDrawer?.id === orderId) {
        setActiveOrderDrawer(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const reorderMedicineStock = async (medicineId: string, qty: number) => {
    try {
      const targetMed = medicines.find((m) => m.id === medicineId || m.sku === medicineId);
      await inventoryApi.reorderStock(targetMed?.sku || medicineId, qty).catch(() => null);

      setMedicines((prev) =>
        prev.map((m) => (m.id === medicineId ? { ...m, totalAvailable: m.totalAvailable + qty } : m))
      );

      const newDecision: SystemDecision = {
        id: `dec-${Date.now()}`,
        timestamp: 'Just now',
        type: 'reorder_triggered',
        title: 'PURCHASE ORDER TRANSMITTED',
        what: `Expedited reorder of ${qty} units for ${targetMed?.name || medicineId}`,
        why: 'Inventory restock below critical safety threshold.',
        impact: `Restocked +${qty} units`,
        badge: 'Vendor EDI Sent',
        automated: true
      };

      setDecisions((prev) => [newDecision, ...prev]);
      playSuccessChime();
      addToast({
        title: `Reorder Placed: ${targetMed?.name || medicineId}`,
        description: `PO for +${qty} units sent to authorized distributor.`,
        type: 'success'
      });
    } catch (e) {
      console.error(e);
    }
  };

  const quarantineBatch = async (batchNumber: string, reason: string) => {
    try {
      await inventoryApi.quarantineBatch(batchNumber, reason).catch(() => null);

      setMedicines((prevMeds) =>
        prevMeds.map((med) => {
          const hasBatch = med.batches.some((b) => b.batchNumber === batchNumber);
          if (!hasBatch) return med;

          let quarantinedDelta = 0;
          const updatedBatches = med.batches.map((b) => {
            if (b.batchNumber === batchNumber && b.status !== 'quarantined') {
              quarantinedDelta = b.availableQty;
              return {
                ...b,
                status: 'quarantined' as const,
                quarantinedQty: (b.quarantinedQty || 0) + b.availableQty,
                availableQty: 0,
                qcPassed: false
              };
            }
            return b;
          });

          return {
            ...med,
            totalAvailable: Math.max(0, med.totalAvailable - quarantinedDelta),
            totalQuarantined: med.totalQuarantined + quarantinedDelta,
            batches: updatedBatches
          };
        })
      );

      const newDecision: SystemDecision = {
        id: `dec-${Date.now()}`,
        timestamp: 'Just now',
        type: 'stock_quarantine',
        title: 'BATCH QUARANTINE LOCKOUT',
        what: `Batch ${batchNumber} locked into Quarantine status`,
        why: reason,
        impact: 'Stock withheld from fulfillment engine',
        badge: 'Safety Lock',
        automated: true
      };

      setDecisions((prev) => [newDecision, ...prev]);
      playAlertChime();
      addToast({
        title: `Batch ${batchNumber} Quarantined`,
        description: reason,
        type: 'warning'
      });
    } catch (e) {
      console.error(e);
    }
  };

  const releaseBatch = async (batchNumber: string) => {
    try {
      await inventoryApi.releaseBatch(batchNumber).catch(() => null);

      setMedicines((prevMeds) =>
        prevMeds.map((med) => {
          const hasBatch = med.batches.some((b) => b.batchNumber === batchNumber);
          if (!hasBatch) return med;

          let releasedDelta = 0;
          const updatedBatches = med.batches.map((b) => {
            if (b.batchNumber === batchNumber && b.status === 'quarantined') {
              releasedDelta = b.quarantinedQty || b.totalQty;
              return {
                ...b,
                status: 'active' as const,
                availableQty: releasedDelta,
                quarantinedQty: 0,
                qcPassed: true
              };
            }
            return b;
          });

          return {
            ...med,
            totalAvailable: med.totalAvailable + releasedDelta,
            totalQuarantined: Math.max(0, med.totalQuarantined - releasedDelta),
            batches: updatedBatches
          };
        })
      );

      playSuccessChime();
      addToast({
        title: `Batch ${batchNumber} Released`,
        description: 'Passed QA inspection and returned to available inventory.',
        type: 'success'
      });
    } catch (e) {
      console.error(e);
    }
  };

  const pickerConfirmItem = async (itemId: string) => {
    playScanBeep();
    try {
      await pickerApi.confirmPick(pickWave.id, itemId).catch(() => null);
    } catch (e) {
      console.error(e);
    }

    setPickWave((prev) => {
      const updatedItems = prev.items.map((item) => (item.id === itemId ? { ...item, completed: true } : item));
      const nextUncompletedIndex = updatedItems.findIndex((it) => !it.completed && !it.skipped);
      const isWaveDone = nextUncompletedIndex === -1;

      if (isWaveDone) {
        playSuccessChime();
        addToast({
          title: `🎉 ${prev.waveNumber} Complete`,
          description: 'All items picked and routed to Packing Station 1.',
          type: 'success'
        });
      }

      return {
        ...prev,
        items: updatedItems,
        currentStepIndex: isWaveDone ? prev.items.length : nextUncompletedIndex,
        status: isWaveDone ? 'completed' : 'in_progress',
        estimatedMinutesRemaining: Math.max(0, prev.estimatedMinutesRemaining - 1.5)
      };
    });
  };

  const pickerReportMissingItem = (itemId: string) => {
    playAlertChime();
    const item = pickWave.items.find((i) => i.id === itemId);
    if (!item) return null;

    const med = medicines.find((m) => m.id === item.medicineId || m.sku === item.medicineId);
    const alternativeBatch = med?.batches.find(
      (b) => b.batchNumber !== item.batchNumber && b.status !== 'quarantined' && b.totalQty > 0
    );

    const altBin = alternativeBatch?.binLocation || 'Aisle C • Bin C02';
    const altBatchNum = alternativeBatch?.batchNumber || 'ALT-25-099';
    const altQty = alternativeBatch?.totalQty || 35;

    // Call real backend exception API
    pickerApi.reportMissing(pickWave.id, itemId).catch(() => null);

    setPickWave((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              exceptionStatus: 'missing',
              replacementBin: altBin,
              replacementBatch: altBatchNum
            }
          : it
      )
    }));

    const newDecision: SystemDecision = {
      id: `dec-${Date.now()}`,
      timestamp: 'Just now',
      type: 'alternative_reroute',
      title: 'ALTERNATIVE STOCK LOCATED (MISSING ITEM)',
      what: `Picker flagged ${item.medicineName} missing in ${item.binLocation}`,
      why: `System auto-scanned inventory and redirected picker to ${altBin} (Batch ${altBatchNum}).`,
      relatedMedicine: item.medicineName,
      impact: 'Rerouted picker in 0.4s without manager intervention',
      badge: 'Autonomous Reroute',
      automated: true
    };

    setDecisions((prev) => [newDecision, ...prev]);

    return {
      alternativeBin: altBin,
      alternativeBatch: altBatchNum,
      availableQty: altQty
    };
  };

  const pickerReportDamagedItem = (itemId: string) => {
    playAlertChime();
    const item = pickWave.items.find((i) => i.id === itemId);
    if (!item) return null;

    const med = medicines.find((m) => m.id === item.medicineId || m.sku === item.medicineId);
    const alternativeBatch = med?.batches.find(
      (b) => b.batchNumber !== item.batchNumber && b.status !== 'quarantined' && b.totalQty > 0
    );

    const altBin = alternativeBatch?.binLocation || 'Aisle B • Bin B03';
    const altBatchNum = alternativeBatch?.batchNumber || 'DAM-ALT-402';
    const altQty = alternativeBatch?.totalQty || 40;

    // Call real backend damaged API
    pickerApi.reportDamaged(pickWave.id, itemId).catch(() => null);

    setPickWave((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              exceptionStatus: 'damaged',
              replacementBin: altBin,
              replacementBatch: altBatchNum
            }
          : it
      )
    }));

    addToast({
      title: 'Damaged Stock Auto-Quarantined',
      description: `Batch ${item.batchNumber} locked. Clean replacement located in ${altBin}.`,
      type: 'warning'
    });

    return {
      alternativeBin: altBin,
      alternativeBatch: altBatchNum,
      availableQty: altQty
    };
  };

  const pickerRerouteItem = (itemId: string, newBin: string, newBatch: string) => {
    playDecisionPing();
    setPickWave((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              binLocation: newBin,
              batchNumber: newBatch,
              exceptionStatus: 'resolved'
            }
          : it
      )
    }));

    addToast({
      title: 'Route Updated',
      description: `Picker terminal updated to ${newBin}.`,
      type: 'info'
    });
  };

  const resetPickWave = () => {
    setPickWave(initialPickWave);
    addToast({
      title: 'Pick Wave Reset',
      description: 'Wave state reset for demonstration.',
      type: 'info'
    });
  };

  // Real Simulation Triggers connected to Backend REST Endpoints
  const triggerDemoEmergencyOrder = async () => {
    playAlertChime();
    try {
      const res = await simulationApi.triggerEmergencyOrder();
      if (res.success && res.data?.order) {
        const mapped = mapBackendOrder(res.data.order);
        setOrders((prev) => [mapped, ...prev]);
        if (res.data.decision) {
          setDecisions((prev) => [mapBackendDecision(res.data.decision), ...prev]);
        }
        addToast({
          title: '🚨 Emergency ICU Order Arrived',
          description: `Order #${mapped.orderNumber} scored ${mapped.priorityScore} (CRITICAL). Stock allocated via backend FEFO.`,
          type: 'critical'
        });
        return;
      }
    } catch (err) {
      console.warn('Backend simulation fallback:', err);
    }

    // Fallback if backend offline
    const newOrdNumber = `ORD-${Math.floor(1050 + Math.random() * 50)}`;
    const newEmergencyOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: newOrdNumber,
      customer: {
        id: 'cust-emerg',
        name: 'Metro General Cardiac ICU',
        type: 'Hospital ICU',
        tier: 'tier1_emergency',
        address: '500 Heart Institute Way, Trauma Bay 1',
        contactPhone: '+1 (555) 911-0022'
      },
      items: [
        {
          id: `item-${Date.now()}-1`,
          medicineId: 'MED-PROP-001',
          medicineName: 'Propofol 10mg/mL (Emulsion)',
          genericName: 'Propofol Injectable',
          requestedQty: 25,
          allocatedQty: 25,
          unit: 'vials',
          allocatedBatchId: 'BAT-2024-101',
          allocatedBatchNumber: 'BAT-2024-101',
          allocatedBinId: 'C01',
          status: 'allocated'
        }
      ],
      priority: 'critical',
      priorityScore: 99,
      priorityBreakdown: { emergencyLevel: 40, slaUrgency: 35, customerTier: 20, orderAge: 2, clinicalCriticality: 2 },
      slaMinutesRemaining: 20,
      totalSlaMinutes: 30,
      status: 'allocated',
      createdAt: 'Just now',
      notes: 'CODE RED EMERGENCY: Priority 99 assigned by autonomous priority engine.'
    };
    setOrders((prev) => [newEmergencyOrder, ...prev]);
  };

  const triggerDemoDamagedStock = async () => {
    try {
      await simulationApi.triggerItemDamaged();
    } catch (e) {
      console.warn(e);
    }
    const currentItem = pickWave.items[pickWave.currentStepIndex] || pickWave.items[0];
    if (currentItem) {
      pickerReportDamagedItem(currentItem.id);
    }
  };

  const triggerDemoBatchRecall = async () => {
    playAlertChime();
    const batchToRecall = 'BAT-2024-089';
    try {
      await simulationApi.triggerBatchRecall(batchToRecall);
    } catch (e) {
      console.warn(e);
    }
    quarantineBatch(batchToRecall, 'Manufacturer FDA Class I Recall: Particulate inspection flag.');
  };

  const triggerDemoLowStockAlert = async () => {
    playAlertChime();
    try {
      await simulationApi.triggerLowStock();
    } catch (e) {
      console.warn(e);
    }
    reorderMedicineStock('MED-INS-004', 120);
  };

  const triggerDemoResolvePackingDelay = async () => {
    playSuccessChime();
    try {
      await simulationApi.triggerPackingDelay();
    } catch (e) {
      console.warn(e);
    }
    setPackingStations((prev) =>
      prev.map((ps) =>
        ps.id === 'STATION_2' || ps.id === 'pack-02'
          ? { ...ps, status: 'operational', delayMinutes: 0, queueCount: 2, throughputPerHour: 48, reason: undefined }
          : ps
      )
    );
    setAlerts((prev) => prev.map((a) => (a.targetId === 'STATION_2' || a.targetId === 'pack-02' ? { ...a, resolved: true } : a)));
  };

  return (
    <WarehouseContext.Provider
      value={{
        orders,
        medicines,
        bins,
        aisles,
        packingStations,
        decisions,
        alerts,
        pickWave,
        analytics,
        toasts,
        autoSimulate,
        soundOn,
        activeTab,
        activeOrderDrawer,
        activeBinModal,
        socketStatus,
        isLoading,
        apiError,
        setActiveTab,
        setActiveOrderDrawer,
        setActiveBinModal,
        dismissToast,
        toggleSound,
        toggleAutoSimulate,
        refreshData,
        resolveAlert,
        acceptOrderAllocation,
        overrideOrderAllocation,
        reorderMedicineStock,
        quarantineBatch,
        releaseBatch,
        pickerConfirmItem,
        pickerReportMissingItem,
        pickerReportDamagedItem,
        pickerRerouteItem,
        resetPickWave,
        triggerDemoEmergencyOrder,
        triggerDemoDamagedStock,
        triggerDemoBatchRecall,
        triggerDemoLowStockAlert,
        triggerDemoResolvePackingDelay
      }}
    >
      {children}
    </WarehouseContext.Provider>
  );
};

export function useWarehouse() {
  const context = useContext(WarehouseContext);
  if (!context) {
    throw new Error('useWarehouse must be used within a WarehouseProvider');
  }
  return context;
}

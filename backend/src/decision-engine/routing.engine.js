/**
 * PharmaFlow Picker Routing Decision Engine
 * Optimizes the warehouse traversal path (Traveling Salesperson heuristic) across aisles and bin coordinates.
 */

// Aisle coordinates reference
const AISLE_COORDINATES = {
  A: { x: 10, y: 10, name: 'Fast Pick Ambient' },
  B: { x: 30, y: 10, name: 'Cold Vault (2-8°C)' },
  C: { x: 50, y: 10, name: 'Secure Controlled' },
  D: { x: 70, y: 10, name: 'Bulk Infusions' }
};

const PACKING_STATION_COORDS = {
  STATION_1: { x: 40, y: 90 },
  STATION_2: { x: 50, y: 90 },
  STATION_3: { x: 60, y: 90 }
};

const optimizePickerRoute = (items, destinationStation = 'STATION_1') => {
  if (!items || items.length === 0) {
    return {
      route: [],
      estimatedDistance: 0,
      estimatedTime: 0
    };
  }

  // Sort items logically by Aisle sequence (A -> B -> C -> D) then Bin number
  const sortedItems = [...items].sort((a, b) => {
    const aisleOrder = { A: 1, B: 2, C: 3, D: 4 };
    const aisleA = aisleOrder[a.aisle] || 1;
    const aisleB = aisleOrder[b.aisle] || 1;

    if (aisleA !== aisleB) {
      return aisleA - aisleB;
    }
    return (a.bin || '').localeCompare(b.bin || '');
  });

  const route = [];
  let currentPos = { x: 0, y: 0 }; // Picker depot start
  let totalDistance = 0;

  sortedItems.forEach((item, index) => {
    const aisleCoord = AISLE_COORDINATES[item.aisle] || { x: 20, y: 20 };
    // Estimate bin coordinate based on bin number (e.g. A01 -> y: 10, A06 -> y: 60)
    const binNum = parseInt(item.bin?.replace(/\D/g, '') || '1', 10);
    const binCoord = {
      x: aisleCoord.x,
      y: Math.min(80, Math.max(10, binNum * 12))
    };

    // Calculate Manhattan distance
    const dist = Math.abs(binCoord.x - currentPos.x) + Math.abs(binCoord.y - currentPos.y);
    totalDistance += dist;
    currentPos = binCoord;

    route.push({
      step: index + 1,
      bin: item.bin,
      aisle: item.aisle,
      sku: item.sku,
      medicineName: item.medicineName,
      quantity: item.quantity,
      batchNumber: item.batchNumber,
      action: 'PICK'
    });
  });

  // Final stretch: From last bin to packing station
  const stationCoord = PACKING_STATION_COORDS[destinationStation] || { x: 50, y: 90 };
  totalDistance += Math.abs(stationCoord.x - currentPos.x) + Math.abs(stationCoord.y - currentPos.y);

  // Normal human warehouse walk speed is ~1.2 m/s (~70 meters/min) + 30s per pick stop
  const walkTimeMin = totalDistance / 50;
  const pickTimeMin = items.length * 0.5;
  const estimatedTime = Math.max(1, Math.round((walkTimeMin + pickTimeMin) * 10) / 10);

  return {
    route,
    estimatedDistance: Math.round(totalDistance),
    estimatedTime
  };
};

module.exports = {
  optimizePickerRoute
};

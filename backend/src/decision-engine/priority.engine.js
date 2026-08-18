/**
 * PharmaFlow Priority Decision Engine
 * Calculates priority score (0-100) and triage tier automatically based on multi-factor weighted algorithm.
 */

const calculateOrderPriority = (orderData) => {
  const { customerType, facilityTier, slaMinutes = 120, items = [], createdAt = new Date() } = orderData;

  // 1. Emergency Factor (Weight: 40%)
  let emergencyScore = 40;
  if (customerType === 'ICU' || customerType === 'TRAUMA_CENTER') {
    emergencyScore = 100;
  } else if (customerType === 'EMERGENCY_CLINIC') {
    emergencyScore = 80;
  } else if (customerType === 'HOSPITAL') {
    emergencyScore = 60;
  } else if (customerType === 'PHARMACY') {
    emergencyScore = 30;
  }

  // Check if any items are high-urgency rescue medicines (Insulin, Epinephrine, Propofol)
  const isRescueMedicine = items.some((item) => {
    const name = (item.medicineName || item.sku || '').toUpperCase();
    return name.includes('INSULIN') || name.includes('EPINEPHRINE') || name.includes('PROPOFOL') || name.includes('ATROPINE');
  });
  if (isRescueMedicine) {
    emergencyScore = Math.min(100, emergencyScore + 15);
  }

  // 2. SLA Urgency Factor (Weight: 30%)
  let slaScore = 50;
  if (slaMinutes <= 30) {
    slaScore = 100; // <30 min = urgent critical dispatch window
  } else if (slaMinutes <= 60) {
    slaScore = 80;
  } else if (slaMinutes <= 120) {
    slaScore = 50;
  } else {
    slaScore = 25;
  }

  // 3. Customer Tier Factor (Weight: 15%)
  let tierScore = 50;
  if (facilityTier === 'TIER_1_CRITICAL' || customerType === 'ICU' || customerType === 'TRAUMA_CENTER') {
    tierScore = 100;
  } else if (facilityTier === 'TIER_2_URGENT' || customerType === 'HOSPITAL') {
    tierScore = 70;
  } else {
    tierScore = 40;
  }

  // 4. Order Age Factor (Weight: 10%)
  const now = new Date();
  const ageMinutes = Math.max(0, (now - new Date(createdAt)) / (1000 * 60));
  const ageScore = Math.min(100, (ageMinutes / 60) * 50);

  // 5. Order Volume / Quantity Factor (Weight: 5%)
  const totalQuantity = items.reduce((sum, item) => sum + (item.requestedQuantity || 0), 0);
  const volumeScore = Math.min(100, (totalQuantity / 100) * 50);

  // Calculate Weighted Score
  const rawScore =
    emergencyScore * 0.4 +
    slaScore * 0.3 +
    tierScore * 0.15 +
    ageScore * 0.1 +
    volumeScore * 0.05;

  const finalScore = Math.round(Math.min(100, Math.max(1, rawScore)));

  // Determine Priority Level Category
  let priorityLevel = 'NORMAL';
  let priorityReason = 'Standard priority fulfillment routine';

  if (finalScore >= 90) {
    priorityLevel = 'CRITICAL';
    priorityReason = 'Critical Emergency: Immediate ICU triage & expedited picking wave required';
  } else if (finalScore >= 70) {
    priorityLevel = 'HIGH';
    priorityReason = 'High Priority: Urgent hospital replenishment with fast-track routing';
  } else if (finalScore >= 40) {
    priorityLevel = 'NORMAL';
    priorityReason = 'Normal Priority: Standard hospital & clinic order';
  } else {
    priorityLevel = 'LOW';
    priorityReason = 'Low Priority: Scheduled standard clinic stock replenishment';
  }

  return {
    priorityScore: finalScore,
    priorityLevel,
    priorityReason,
    breakdown: {
      emergencyScore,
      slaScore,
      tierScore,
      ageScore,
      volumeScore
    }
  };
};

module.exports = {
  calculateOrderPriority
};

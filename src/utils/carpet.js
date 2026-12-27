export const CARPET_STATUSES = ["requested", "picked_up", "ready", "completed", "cancelled"];

export const STATUS_LABELS = {
  requested: "Requested",
  picked_up: "Picked Up",
  ready: "Ready for Collection",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function previewCleaningFee(settings, areaSqm) {
  const area = Number(areaSqm || 0);
  if (area <= 0) return 0;
  return Math.round(area * Number(settings?.feePerSqm || 0) * 100) / 100;
}

export function previewPickupFee(settings, lat, lng) {
  if (!settings?.washLat || !settings?.washLng || !lat || !lng) return null;
  const distanceKm = Math.round(haversineKm(settings.washLat, settings.washLng, lat, lng) * 100) / 100;
  const billedKm = Math.ceil(distanceKm);
  const pickupFee = Math.max(
    Number(settings.minFee || 0),
    Math.round((Number(settings.baseFee || 0) + billedKm * Number(settings.feePerKm || 0)) * 100) / 100
  );
  return { distanceKm, pickupFee, exceeded: distanceKm > Number(settings.maxRadiusKm || 100) };
}

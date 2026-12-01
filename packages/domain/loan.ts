import type { Device, DeviceLoanStatus, Loan } from './types';

export function canShip(device: Device, activeLoans: Loan[]): boolean {
  if (device.status !== 'in_stock') return false;
  return !activeLoans.some((l) => l.deviceId === device.id && l.active);
}

export function canReturn(loan: Loan): boolean {
  return loan.active && !!loan.shippedAt && !loan.returnedAt;
}

export function statusAfterShip(): DeviceLoanStatus {
  return 'on_loan';
}

/** After return: unavailable until inspect/wipe confirmed (ADM-03). */
export function statusAfterReturn(): DeviceLoanStatus {
  return 'unavailable';
}

export function statusAfterInspectComplete(): DeviceLoanStatus {
  return 'in_stock';
}


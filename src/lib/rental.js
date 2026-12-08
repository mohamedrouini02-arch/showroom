import { at, diffDays, todayISO, addDays, toISODate } from './format';

export const DEFAULT_SETTINGS = {
    daily_rate: 8000,
    km_per_day: 300,
    extra_km_price: 15,
    fuel_bar_price: 250,
    late_grace_hours: 2,
};

export const FUEL_BARS = 8;

export const rentDays = (r) => Math.max(1, diffDays(r.start_date, r.end_date || r.start_date));
export const pickupAt = (r) => at(r.start_date, r.pickup_time);
export const dueAt = (r) => at(r.end_date || r.start_date, r.pickup_time);

const HOUR = 3600000;

// Hours past the agreed return time (negative = still early).
export const hoursLate = (r, now = new Date()) => {
    const end = r.status === 'Returned' && r.returned_at ? new Date(r.returned_at) : now;
    return (end - dueAt(r)) / HOUR;
};

// More than `grace` hours late counts as a full day, every 24 h.
export const lateDays = (hours, grace) => {
    if (hours <= grace) return 0;
    const full = Math.floor(hours / 24);
    return full + (hours - full * 24 > grace ? 1 : 0);
};

export const isOverdue = (r, s, now = new Date()) =>
    r.status === 'Active' && hoursLate(r, now) > (s?.late_grace_hours ?? 2);

export const isDueSoon = (r, now = new Date()) => {
    if (r.status !== 'Active') return false;
    const h = hoursLate(r, now);
    return h > -24 && h <= 0;
};

export const allowedKm = (r, s) => rentDays(r) * (s.km_per_day || 0);

export const drivenKm = (r) =>
    r.mileage_in != null && r.mileage_out != null ? Math.max(0, r.mileage_in - r.mileage_out) : null;

// What the return screen suggests, from km, fuel and time.
export const suggestFees = (r, s, { mileageIn, fuelIn, returnedAt }) => {
    const draft = { ...r, mileage_in: mileageIn, returned_at: returnedAt, status: 'Returned' };
    const driven = drivenKm(draft);
    const extraKm = driven == null ? 0 : Math.max(0, driven - allowedKm(r, s));
    const missingBars = r.fuel_out != null && fuelIn != null ? Math.max(0, r.fuel_out - fuelIn) : 0;
    const late = lateDays(hoursLate(draft), s.late_grace_hours);
    return {
        driven,
        allowed: allowedKm(r, s),
        extraKm,
        extraKmFee: extraKm * s.extra_km_price,
        missingBars,
        fuelFee: missingBars * s.fuel_bar_price,
        lateHours: Math.max(0, hoursLate(draft)),
        lateDays: late,
        lateFee: late * Number(r.daily_rate || 0),
    };
};

export const n0 = (v) => Number(v) || 0;

export const feesTotal = (r) => n0(r.extra_km_fee) + n0(r.late_fee) + n0(r.fuel_fee) + n0(r.other_fee);
export const grandTotal = (r) => n0(r.total_cost) + feesTotal(r) - n0(r.discount);
export const paid = (r) => (r.paid_amount == null ? n0(r.total_cost) : n0(r.paid_amount));
export const owed = (r) => (r.status === 'Cancelled' ? 0 : Math.max(0, grandTotal(r) - paid(r)));

// Day-by-day dates a rental occupies (for calendars).
export const occupiedDays = (r) => {
    const days = [];
    const n = Math.max(0, diffDays(r.start_date, r.end_date || r.start_date));
    for (let i = 0; i <= n; i++) days.push(addDays(r.start_date, i));
    return days;
};

// Rentals that block a car: active ones, and future ones not cancelled.
export const blocksCar = (r) => r.status === 'Active' || (r.status !== 'Cancelled' && r.status !== 'Returned' && r.start_date >= todayISO());

export const rangesOverlap = (aStart, aEnd, bStart, bEnd) => aStart <= bEnd && bStart <= aEnd;

// Another rental of the same car in the same days? Touching days (return 10th, next out 10th) are allowed.
const effEnd = (start, end) => (!end || end <= start ? addDays(start, 1) : end);
export const findClash = (rentals, carId, start, end, ignoreId) =>
    rentals.find((r) => r.car_id === carId && r.id !== ignoreId && r.status === 'Active' &&
        start < effEnd(r.start_date, r.end_date) && r.start_date < effEnd(start, end)) || null;

export const bookingClash = (bookings, carId, start, end, ignoreId) =>
    bookings.find((b) => b.car_id === carId && b.id !== ignoreId && b.status === 'Scheduled' &&
        start < effEnd(b.appointment_date, b.end_date) && b.appointment_date < effEnd(start, end)) || null;

export const carState = (car, rentals, s, now = new Date()) => {
    const active = rentals.find((r) => r.car_id === car.id && r.status === 'Active');
    if (active) return { state: isOverdue(active, s, now) ? 'late' : 'out', rental: active };
    if (car.status === 'Sold') return { state: 'gone', rental: null };
    return { state: 'in', rental: null };
};

export const carName = (c) => (c ? [c.make, c.model].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() : '');
export const carShort = (c) => (c ? (c.model || c.make || '').trim() : '');

export const nowISO = () => new Date().toISOString();
export const isoToLocalInput = (ts) => {
    const d = ts ? new Date(ts) : new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${toISODate(d)}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

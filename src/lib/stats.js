import { addDays, daysInMonth, monthKey, toISODate, shiftMonth, todayISO } from './format';
import { rentDays, n0 } from './rental';

// Every rental becomes day entries: the rent is spread over the days the car was out,
// so a long rental counts in every month it ran. Fees (km, late, fuel) count on the return day.
export const buildLedger = (rentals) => {
    const days = [];
    for (const r of rentals) {
        if (r.status === 'Cancelled' || !r.car_id || !r.start_date) continue;
        const n = rentDays(r);
        const per = n0(r.total_cost) / n;
        for (let i = 0; i < n; i++) days.push({ car: r.car_id, day: addDays(r.start_date, i), amount: per, rented: 1 });
        const extras = n0(r.extra_km_fee) + n0(r.late_fee) + n0(r.fuel_fee) + n0(r.other_fee) - n0(r.discount);
        if (extras) {
            const back = r.returned_at ? toISODate(new Date(r.returned_at)) : r.end_date || r.start_date;
            days.push({ car: r.car_id, day: back, amount: extras, rented: 0 });
        }
    }
    return days;
};

const carSince = (car, ledger) => {
    const created = car.created_at ? toISODate(new Date(car.created_at)) : null;
    const first = ledger.filter((d) => d.car === car.id).reduce((m, d) => (!m || d.day < m ? d.day : m), null);
    return [created, first].filter(Boolean).sort()[0] || todayISO();
};

// Days in the month the car was in the fleet (not before it was added, not after today).
const fleetDays = (since, key) => {
    const total = daysInMonth(key);
    const start = `${key}-01`;
    const end = `${key}-${String(total).padStart(2, '0')}`;
    const from = since > start ? since : start;
    const today = todayISO();
    const to = today < end ? today : end;
    if (from > to) return 0;
    return Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
};

export const monthStats = (key, cars, ledger, expenses) => {
    const perCar = cars.map((car) => {
        const entries = ledger.filter((d) => d.car === car.id && monthKey(d.day) === key);
        const earned = entries.reduce((s, d) => s + d.amount, 0);
        const days = entries.reduce((s, d) => s + d.rented, 0);
        const spent = expenses.filter((e) => e.car_id === car.id && monthKey(e.spent_on) === key).reduce((s, e) => s + n0(e.amount), 0);
        const avail = fleetDays(carSince(car, ledger), key);
        return { car, earned, spent, profit: earned - spent, days, avail, busy: avail ? Math.min(1, days / avail) : 0, perDay: days ? earned / days : 0 };
    });
    const sum = (k) => perCar.reduce((s, c) => s + c[k], 0);
    const days = sum('days');
    const avail = sum('avail');
    return {
        key,
        earned: sum('earned'),
        spent: sum('spent'),
        profit: sum('profit'),
        days,
        busy: avail ? days / avail : 0,
        perDay: days ? sum('earned') / days : 0,
        perCar,
    };
};

export const monthSeries = (endKey, count, cars, ledger, expenses) => {
    const keys = [];
    for (let i = count - 1; i >= 0; i--) keys.push(shiftMonth(endKey, -i));
    return keys.map((k) => {
        const earned = ledger.filter((d) => monthKey(d.day) === k).reduce((s, d) => s + d.amount, 0);
        const spent = expenses.filter((e) => monthKey(e.spent_on) === k).reduce((s, e) => s + n0(e.amount), 0);
        return { key: k, earned, spent, profit: earned - spent };
    });
};

// Lifetime numbers for one car: totals and the average per month since it joined.
export const carLifetime = (car, ledger, expenses) => {
    const since = carSince(car, ledger);
    const earned = ledger.filter((d) => d.car === car.id).reduce((s, d) => s + d.amount, 0);
    const spent = expenses.filter((e) => e.car_id === car.id).reduce((s, e) => s + n0(e.amount), 0);
    const days = ledger.filter((d) => d.car === car.id).reduce((s, d) => s + d.rented, 0);
    const now = todayISO();
    const months = Math.max(1, (Number(now.slice(0, 4)) - Number(since.slice(0, 4))) * 12 + Number(now.slice(5, 7)) - Number(since.slice(5, 7)) + 1);
    return { since, earned, spent, profit: earned - spent, days, months, avgEarned: earned / months, avgProfit: (earned - spent) / months };
};

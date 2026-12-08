import { supabase } from './supabase';
import { logEvent, must } from './store';
import { rentDays, n0, grandTotal, paid } from './rental';

// The car is "Rented" while it has an active contract. Sold cars are left alone.
export const syncCarStatus = async (carId) => {
    if (!carId) return;
    const car = await must(supabase.from('cars').select('id,status').eq('id', carId).maybeSingle());
    if (!car || car.status === 'Sold') return;
    const active = await must(supabase.from('rentals').select('id').eq('car_id', carId).eq('status', 'Active'));
    const status = active.length ? 'Rented' : 'Available';
    if (status !== car.status) await must(supabase.from('cars').update({ status }).eq('id', carId));
};

export const saveCustomer = async (customerId, fields) => {
    const clean = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    if (customerId) {
        await must(supabase.from('customers').update(clean).eq('id', customerId));
        return customerId;
    }
    const row = await must(supabase.from('customers').insert([clean]).select().single());
    return row.id;
};

export const createRental = async (rental, { bookingId } = {}) => {
    const row = await must(supabase.from('rentals').insert([{ ...rental, status: 'Active' }]).select().single());
    await logEvent(row.id, 'created', { paid: n0(rental.paid_amount), total: n0(rental.total_cost) });
    if (bookingId) await must(supabase.from('rental_appointments').update({ status: 'Completed' }).eq('id', bookingId));
    await syncCarStatus(row.car_id);
    return row;
};

const diff = (before, after) => {
    const changes = {};
    for (const k of Object.keys(after)) {
        if (k === 'updated_at') continue;
        const a = before[k] ?? null;
        const b = after[k] ?? null;
        if (JSON.stringify(a) !== JSON.stringify(b)) changes[k] = [a, b];
    }
    return changes;
};

export const updateRental = async (before, patch, kind = 'edited') => {
    await must(supabase.from('rentals').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', before.id));
    const changes = diff(before, patch);
    if (Object.keys(changes).length) await logEvent(before.id, kind, { changes });
    if (patch.car_id && patch.car_id !== before.car_id) await syncCarStatus(before.car_id);
    await syncCarStatus(patch.car_id || before.car_id);
};

export const returnRental = async (r, car, data) => {
    const patch = {
        status: 'Returned',
        returned_at: data.returned_at,
        mileage_in: data.mileage_in,
        fuel_in: data.fuel_in,
        damages_in: data.damages_in,
        extra_km_fee: n0(data.extra_km_fee),
        late_fee: n0(data.late_fee),
        fuel_fee: n0(data.fuel_fee),
        other_fee: n0(data.other_fee),
        other_fee_note: data.other_fee_note || null,
        discount: n0(data.discount),
        paid_amount: n0(data.paid_amount),
        updated_at: new Date().toISOString(),
    };
    await must(supabase.from('rentals').update(patch).eq('id', r.id));
    const carPatch = {};
    const prevMileage = car?.mileage ?? null;
    if (data.mileage_in != null && n0(data.mileage_in) > n0(car?.mileage)) carPatch.mileage = n0(data.mileage_in);
    if (data.damages_in?.length && car) {
        const existing = Array.isArray(car.damages) ? car.damages : [];
        carPatch.damages = [...existing, ...data.damages_in];
    }
    if (car && Object.keys(carPatch).length) await must(supabase.from('cars').update(carPatch).eq('id', car.id));
    await logEvent(r.id, r.status === 'Returned' ? 'return_edited' : 'returned', {
        mileage_in: data.mileage_in, fuel_in: data.fuel_in, total: grandTotal({ ...r, ...patch }), paid: n0(data.paid_amount),
        prev_mileage: prevMileage, added_damages: data.damages_in?.length || 0,
    });
    await syncCarStatus(r.car_id);
};

// Put a returned contract back to "out", e.g. when Return was pressed by mistake.
// The return details stay on the record so the next return starts pre-filled.
export const undoReturn = async (r, car, events) => {
    await must(supabase.from('rentals').update({ status: 'Active', returned_at: null, updated_at: new Date().toISOString() }).eq('id', r.id));
    const lastReturn = events.find((e) => e.kind === 'returned');
    const prev = lastReturn?.detail?.prev_mileage;
    if (car && prev != null && n0(car.mileage) === n0(r.mileage_in)) {
        await must(supabase.from('cars').update({ mileage: Math.max(n0(prev), n0(r.mileage_out)) }).eq('id', car.id));
    }
    await logEvent(r.id, 'return_undone', {});
    await syncCarStatus(r.car_id);
};

export const cancelRental = async (r) => {
    await must(supabase.from('rentals').update({ status: 'Cancelled', cancelled_at: new Date().toISOString() }).eq('id', r.id));
    await logEvent(r.id, 'cancelled', {});
    await syncCarStatus(r.car_id);
};

export const restoreRental = async (r) => {
    const status = r.returned_at ? 'Returned' : 'Active';
    await must(supabase.from('rentals').update({ status, cancelled_at: null }).eq('id', r.id));
    await logEvent(r.id, 'restored', { status });
    await syncCarStatus(r.car_id);
};

export const extendRental = async (r, newEnd) => {
    const next = { ...r, end_date: newEnd };
    const total = rentDays(next) * n0(r.daily_rate);
    await must(supabase.from('rentals').update({ end_date: newEnd, total_cost: total, updated_at: new Date().toISOString() }).eq('id', r.id));
    await logEvent(r.id, 'extended', { from: r.end_date, to: newEnd, total });
};

export const addPayment = async (r, amount) => {
    const now = paid(r) + n0(amount);
    await must(supabase.from('rentals').update({ paid_amount: now }).eq('id', r.id));
    await logEvent(r.id, 'payment', { amount: n0(amount), paid: now });
};

export const deleteRentalForever = async (r) => {
    await must(supabase.from('rentals').delete().eq('id', r.id));
    await syncCarStatus(r.car_id);
};

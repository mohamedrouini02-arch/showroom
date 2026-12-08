import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import { DEFAULT_SETTINGS } from './rental';
import { buildLedger } from './stats';

const StoreContext = createContext(null);

const load = async (table, order) => {
    let q = supabase.from(table).select('*');
    if (order) q = q.order(order, { ascending: false });
    const { data, error } = await q;
    if (error) { console.warn(`[store] ${table}:`, error.message); return null; }
    return data || [];
};

export const StoreProvider = ({ children }) => {
    const [state, setState] = useState({ loading: true, error: null, cars: [], customers: [], rentals: [], bookings: [], expenses: [], settings: DEFAULT_SETTINGS });

    const refresh = useCallback(async () => {
        const [cars, customers, rentals, bookings, expenses, settings] = await Promise.all([
            load('cars', 'created_at'),
            load('customers', 'created_at'),
            load('rentals', 'created_at'),
            load('rental_appointments', 'appointment_date'),
            load('car_expenses', 'spent_on'),
            supabase.from('app_settings').select('*').eq('key', 'rental').maybeSingle(),
        ]);
        if (!cars || !rentals || !customers) {
            setState((s) => ({ ...s, loading: false, error: 'load' }));
            return;
        }
        setState({
            loading: false,
            error: null,
            cars,
            customers,
            rentals,
            bookings: bookings || [],
            expenses: expenses || [],
            settings: { ...DEFAULT_SETTINGS, ...(settings?.data?.value || {}) },
        });
    }, []);

    useEffect(() => {
        refresh();
        const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [refresh]);

    const value = useMemo(() => {
        const carById = Object.fromEntries(state.cars.map((c) => [c.id, c]));
        const customerById = Object.fromEntries(state.customers.map((c) => [c.id, c]));
        return { ...state, carById, customerById, ledger: buildLedger(state.rentals), refresh };
    }, [state, refresh]);

    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export const useStore = () => useContext(StoreContext);

// History line for a contract. Never blocks the action it describes.
export const logEvent = async (rentalId, kind, detail = {}) => {
    const { error } = await supabase.from('rental_events').insert([{ rental_id: rentalId, kind, detail }]);
    if (error) console.warn('[events]', error.message);
};

export const fetchEvents = async (rentalId) => {
    const { data, error } = await supabase.from('rental_events').select('*').eq('rental_id', rentalId).order('created_at', { ascending: false });
    return error ? [] : data || [];
};

// Throw on Supabase errors so callers can show one message.
export const must = async (promise) => {
    const { data, error } = await promise;
    if (error) throw error;
    return data;
};

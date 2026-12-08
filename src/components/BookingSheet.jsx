import { useEffect, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, must } from '../lib/store';
import { supabase } from '../lib/supabase';
import { addDays, hhmm, todayISO, fmtDay } from '../lib/format';
import { carName, bookingClash, findClash } from '../lib/rental';
import { saveCustomer } from '../lib/actions';
import { Button, Field, Input, Select, Sheet, TextArea } from './ui';
import { CustomerPicker, emptyCustomer } from './CustomerPicker';
import { useToast } from './Layout';

// A reservation for later: no contract yet, the car is not out.
export const BookingSheet = ({ booking, open, onClose }) => {
    const { t, lang } = useI18n();
    const { cars, rentals, bookings, customerById, refresh } = useStore();
    const toast = useToast();
    const [cust, setCust] = useState(emptyCustomer);
    const [carId, setCarId] = useState('');
    const [from, setFrom] = useState(todayISO());
    const [to, setTo] = useState(addDays(todayISO(), 1));
    const [time, setTime] = useState('10:00');
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        if (booking) {
            const c = customerById[booking.customer_id];
            setCust(c ? { id: c.id, name: c.name || '', phone: c.phone || '', national_id: c.national_id || '', address: c.address || '' } : emptyCustomer);
            setCarId(booking.car_id || '');
            setFrom(booking.appointment_date);
            setTo(booking.end_date || booking.appointment_date);
            setTime(hhmm(booking.appointment_time) || '10:00');
            setNotes(booking.notes || '');
        } else {
            setCust(emptyCustomer); setCarId(''); setFrom(todayISO()); setTo(addDays(todayISO(), 1)); setTime('10:00'); setNotes('');
        }
    }, [open, booking, customerById]);

    const rClash = carId ? findClash(rentals, carId, from, to) : null;
    const bClash = carId ? bookingClash(bookings, carId, from, to, booking?.id) : null;

    const save = async () => {
        setBusy(true);
        try {
            const customerId = await saveCustomer(cust.id, { name: cust.name, phone: cust.phone });
            const body = { customer_id: customerId, car_id: carId || null, appointment_date: from, end_date: to, appointment_time: time || null, notes: notes.trim() || null };
            if (booking) await must(supabase.from('rental_appointments').update(body).eq('id', booking.id));
            else await must(supabase.from('rental_appointments').insert([{ ...body, status: 'Scheduled' }]));
            await refresh();
            toast(t('toast.saved'));
            onClose();
        } catch (e) {
            console.error(e);
            toast(t('toast.error'), 'error');
        } finally { setBusy(false); }
    };

    return (
        <Sheet open={open} onClose={onClose} title={booking ? t('book.edit') : t('book.new')}
            footer={<><Button onClick={onClose}>{t('act.cancel')}</Button><Button variant="primary" onClick={save} disabled={busy || !cust.name.trim() || to < from}>{t('act.save')}</Button></>}>
            <CustomerPicker value={cust} onChange={setCust} full={false} />
            <Field label={t('form.car')}>
                <Select value={carId} onChange={(e) => setCarId(e.target.value)} options={[{ value: '', label: t('book.anyCar') }, ...cars.filter((c) => c.status !== 'Sold').map((c) => ({ value: c.id, label: `${carName(c)}${c.color ? ' · ' + c.color : ''}` }))]} />
            </Field>
            <div className="two">
                <Field label={t('form.from')}><Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value); }} /></Field>
                <Field label={t('form.to')}><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
            </div>
            <Field label={t('book.time')}><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
            {rClash && <p className="warn">{t('book.carOut', { date: fmtDay(rClash.end_date, lang) })}</p>}
            {bClash && <p className="warn">{t('book.otherBooking', { who: customerById[bClash.customer_id]?.name || '' })}</p>}
            <Field label={t('form.notes')}><TextArea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        </Sheet>
    );
};

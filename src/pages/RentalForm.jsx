import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, must } from '../lib/store';
import { useRouter } from '../lib/router';
import { supabase } from '../lib/supabase';
import { Page, useToast } from '../components/Layout';
import { Button, Chip, Field, FuelGauge, Input, Segmented, TextArea, Empty } from '../components/ui';
import { CustomerPicker, emptyCustomer } from '../components/CustomerPicker';
import { DamageEditor } from '../components/DamageEditor';
import { MonthCalendar } from '../components/MonthCalendar';
import { addDays, fmtDay, money, nowHHMM, num, todayISO, hhmm, diffDays } from '../lib/format';
import { carName, carShort, findClash, bookingClash, n0, occupiedDays, paid as paidOf } from '../lib/rental';
import { normalizeDamages } from '../lib/panels';
import { createRental, saveCustomer, updateRental } from '../lib/actions';

export default function RentalForm({ id }) {
    const { t, lang } = useI18n();
    const store = useStore();
    const { rentals, cars, bookings, settings, customerById, carById, refresh } = store;
    const { navigate, query } = useRouter();
    const toast = useToast();
    const editing = id ? rentals.find((r) => r.id === id) : null;
    const bookingId = query.get('booking');
    const booking = bookingId ? bookings.find((b) => b.id === bookingId) : null;

    const [carId, setCarId] = useState('');
    const [cust, setCust] = useState(emptyCustomer);
    const [start, setStart] = useState(todayISO());
    const [end, setEnd] = useState(addDays(todayISO(), 1));
    const [time, setTime] = useState(nowHHMM());
    const [timeTouched, setTimeTouched] = useState(false);
    const [rate, setRate] = useState(String(settings.daily_rate));
    const [kmOut, setKmOut] = useState('');
    const [fuelOut, setFuelOut] = useState(null);
    const [damages, setDamages] = useState([]);
    const [payMode, setPayMode] = useState('now');
    const [partial, setPartial] = useState('');
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const [ready, setReady] = useState(false);

    // Fill the form once the data is there.
    useEffect(() => {
        if (ready || store.loading) return;
        if (id && !editing) return;
        if (editing) {
            const c = customerById[editing.customer_id];
            setCarId(editing.car_id || '');
            setCust(c ? { id: c.id, name: c.name || '', phone: c.phone || '', national_id: c.national_id || '', address: c.address || '', blacklisted: c.blacklisted } : emptyCustomer);
            setStart(editing.start_date);
            setEnd(editing.end_date || editing.start_date);
            setTime(hhmm(editing.pickup_time) || '10:00');
            setTimeTouched(true);
            setRate(String(editing.daily_rate ?? settings.daily_rate));
            setKmOut(editing.mileage_out ?? '');
            setFuelOut(editing.fuel_out ?? null);
            setDamages(normalizeDamages(editing.damages_out ?? carById[editing.car_id]?.damages));
            const p = paidOf(editing);
            setPayMode(p >= n0(editing.total_cost) ? 'now' : p === 0 ? 'later' : 'part');
            setPartial(String(p));
            setNotes(editing.notes || '');
        } else {
            setRate(String(settings.daily_rate));
            if (booking) {
                const c = customerById[booking.customer_id];
                if (c) setCust({ id: c.id, name: c.name || '', phone: c.phone || '', national_id: c.national_id || '', address: c.address || '', blacklisted: c.blacklisted });
                setStart(booking.appointment_date < todayISO() ? todayISO() : booking.appointment_date);
                setEnd(booking.end_date && booking.end_date > booking.appointment_date ? booking.end_date : addDays(booking.appointment_date, 1));
                if (booking.car_id) chooseCar(booking.car_id);
                if (booking.notes) setNotes(booking.notes);
            }
            if (query.get('car')) chooseCar(query.get('car'));
        }
        setReady(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [store.loading, editing, booking]);

    function chooseCar(cid) {
        const car = carById[cid];
        setCarId(cid);
        if (!car) return;
        if (!editing) {
            setKmOut(car.mileage ?? '');
            setDamages(normalizeDamages(car.damages));
        }
    }

    const days = Math.max(1, diffDays(start, end || start));
    const total = days * n0(rate);
    const clash = carId ? findClash(rentals, carId, start, end, editing?.id) : null;
    const bClash = carId ? bookingClash(bookings, carId, start, end, bookingId) : null;

    const busyMap = useMemo(() => {
        const m = {};
        if (!carId) return m;
        for (const r of rentals) if (r.car_id === carId && r.status === 'Active' && r.id !== editing?.id) for (const d of occupiedDays(r)) m[d] = 'rented';
        for (const b of bookings) if (b.car_id === carId && b.status === 'Scheduled' && b.id !== bookingId) for (const d of occupiedDays({ start_date: b.appointment_date, end_date: b.end_date || b.appointment_date })) m[d] = m[d] || 'booked';
        return m;
    }, [carId, rentals, bookings, editing, bookingId]);

    const carChoices = useMemo(() => cars.filter((c) => c.status !== 'Sold').map((c) => ({
        car: c,
        clash: findClash(rentals, c.id, start, end, editing?.id),
    })).sort((a, b) => ((a.clash ? 1 : 0) - (b.clash ? 1 : 0)) || carName(a.car).localeCompare(carName(b.car))), [cars, rentals, start, end, editing]);

    const paidAmount = payMode === 'now' ? total : payMode === 'later' ? 0 : Math.min(n0(partial), total);
    const canSave = carId && cust.name.trim() && start && end >= start && !clash && n0(rate) > 0 && !busy;

    const save = async () => {
        if (!canSave) return;
        setBusy(true);
        try {
            const customerId = await saveCustomer(cust.id, { name: cust.name, phone: cust.phone, national_id: cust.national_id, address: cust.address });
            const car = carById[carId];
            const body = {
                car_id: carId,
                customer_id: customerId,
                start_date: start,
                end_date: end,
                pickup_time: editing || timeTouched ? time : nowHHMM(),
                daily_rate: n0(rate),
                total_cost: total,
                mileage_out: kmOut === '' ? null : Number(kmOut),
                fuel_out: fuelOut,
                damages_out: damages,
                paid_amount: editing ? (payMode === 'now' ? Math.max(paidOf(editing), total) : paidAmount) : paidAmount,
                notes: notes.trim() || null,
            };
            // Keep the car's own damage list up to date with what was noted at check-out.
            if (car && JSON.stringify(normalizeDamages(car.damages)) !== JSON.stringify(damages)) {
                await must(supabase.from('cars').update({ damages }).eq('id', car.id));
            }
            if (car && body.mileage_out != null && body.mileage_out > n0(car.mileage)) {
                await must(supabase.from('cars').update({ mileage: body.mileage_out }).eq('id', car.id));
            }
            if (editing) {
                await updateRental(editing, body);
                await refresh();
                toast(t('toast.saved'));
                navigate(`/rentals/${editing.id}`, { replace: true });
            } else {
                const row = await createRental(body, { bookingId });
                await refresh();
                toast(t('toast.created', { n: row.contract_no ?? '' }));
                navigate(`/contract/${row.id}?new=1`, { replace: true });
            }
        } catch (e) {
            console.error(e);
            toast(t('toast.error'), 'error');
        } finally {
            setBusy(false);
        }
    };

    if (id && !editing && !store.loading) return <Page back="/rentals" title={t('rent.notFound')}><Empty>{t('rent.notFound')}</Empty></Page>;

    const car = carById[carId];
    return (
        <Page back="/rentals" title={editing ? t('form.editTitle', { n: editing.contract_no ?? '' }) : t('form.newTitle')}
            subtitle={booking ? t('form.fromBooking') : t('form.checkout')}>
            <div className="form-grid">
                <section className="form-col">
                    <div className="sec"><h2>{t('form.car')}</h2>{car && <span className="muted small">{num(car.mileage, lang)} {t('unit.km')}</span>}</div>
                    <div className="keys keys-pick">
                        {carChoices.map(({ car: c, clash: cl }) => (
                            <button type="button" key={c.id} className={`tag ${carId === c.id ? 'tag-sel' : cl ? 'tag-late' : 'tag-in'}`}
                                onClick={() => chooseCar(c.id)} aria-pressed={carId === c.id}>
                                <i />
                                <b>{carShort(c)}</b>
                                <small>{cl ? t('form.busyUntil', { date: fmtDay(cl.end_date, lang, { weekday: false }) }) : c.color || ''}</small>
                            </button>
                        ))}
                    </div>

                    <div className="sec"><h2>{t('form.customer')}</h2></div>
                    <CustomerPicker value={cust} onChange={setCust} />
                    {cust.blacklisted && <p className="warn">{t('cust.blacklistWarn')}</p>}

                    <div className="sec"><h2>{t('form.dates')}</h2><span className="muted small">{t('form.daysN', { n: days })}</span></div>
                    <MonthCalendar start={start} end={end} busy={busyMap} onChange={(s, e) => { setStart(s); setEnd(e); }} />
                    <div className="cal-legend"><span className="lg rented" />{t('cal.rented')}<span className="lg booked" />{t('cal.booked')}</div>
                    <div className="two">
                        <Field label={t('form.from')}><Input type="date" value={start} onChange={(e) => { setStart(e.target.value); if (e.target.value > end) setEnd(e.target.value); }} /></Field>
                        <Field label={t('form.to')}><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></Field>
                    </div>
                    {clash && <p className="warn bad">{t('form.clash', { car: carName(car), date: fmtDay(clash.end_date, lang), who: customerById[clash.customer_id]?.name || '' })}</p>}
                    {!clash && bClash && <p className="warn">{t('form.bookingClash', { who: customerById[bClash.customer_id]?.name || '', date: fmtDay(bClash.appointment_date, lang) })}</p>}
                    <div className="two">
                        <Field label={t('form.pickupTime')} hint={!editing && !timeTouched ? t('form.pickupAuto') : null}>
                            <Input type="time" value={time} onChange={(e) => { setTime(e.target.value); setTimeTouched(true); }} />
                        </Field>
                        <Field label={t('form.rate')} hint={n0(rate) === settings.daily_rate ? t('form.rateDefault') : null}>
                            <Input type="number" inputMode="numeric" value={rate} onChange={(e) => setRate(e.target.value)} />
                        </Field>
                    </div>
                </section>

                <section className="form-col">
                    <div className="sec"><h2>{t('form.carOut')}</h2></div>
                    <div className="two">
                        <Field label={t('form.kmOut')}><Input type="number" inputMode="numeric" value={kmOut} onChange={(e) => setKmOut(e.target.value)} /></Field>
                        <Field label={t('form.allowed')} hint={t('form.perDay', { n: settings.km_per_day })}>
                            <Input readOnly value={`${num(days * settings.km_per_day, lang)} ${t('unit.km')}`} />
                        </Field>
                    </div>
                    <FuelGauge label={t('form.fuelOut')} value={fuelOut} onChange={setFuelOut} />
                    <DamageEditor label={t('form.body')} value={damages} onChange={setDamages} />

                    <div className="sec"><h2>{t('form.payment')}</h2></div>
                    <div className="total"><span>{t('form.totalLine', { n: days, rate: num(rate, lang) })}</span><b>{money(total, lang)}</b></div>
                    <Segmented value={payMode} onChange={setPayMode} options={[
                        { value: 'now', label: t('pay.now') }, { value: 'part', label: t('pay.part') }, { value: 'later', label: t('pay.later') },
                    ]} />
                    {payMode === 'part' && <Field label={t('pay.amount')}><Input type="number" inputMode="numeric" value={partial} onChange={(e) => setPartial(e.target.value)} /></Field>}
                    <Field label={t('form.notes')}><TextArea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>

                    <div className="form-actions">
                        {!cust.name.trim() && carId && <Chip tone="amber">{t('form.needName')}</Chip>}
                        <Button variant="primary" className="wide" onClick={save} disabled={!canSave}>
                            {editing ? t('act.save') : t('form.create')}
                        </Button>
                    </div>
                </section>
            </div>
        </Page>
    );
}

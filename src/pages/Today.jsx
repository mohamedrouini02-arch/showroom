import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { useRouter, Link } from '../lib/router';
import { Page } from '../components/Layout';
import { RentalCard } from '../components/RentalCard';
import { ReturnSheet } from '../components/ReturnSheet';
import { Chip, ContactButtons, Empty, Icon } from '../components/ui';
import { addDays, diffDays, fmtDay, hhmm, num, todayISO } from '../lib/format';
import { carShort, carState, isOverdue, owed, carName } from '../lib/rental';
import { waBooking } from '../lib/messages';

export const carAlerts = (cars, t, lang) => {
    const today = todayISO();
    const out = [];
    for (const c of cars) {
        if (c.status === 'Sold') continue;
        for (const [field, key] of [['insurance_until', 'alert.insurance'], ['inspection_until', 'alert.inspection']]) {
            if (!c[field]) continue;
            const d = diffDays(today, c[field]);
            if (d <= 15) out.push({ car: c, text: d < 0 ? t(`${key}Expired`, { date: fmtDay(c[field], lang) }) : t(key, { n: d }), bad: d < 0 });
        }
        if (c.next_oil_km && c.mileage && c.mileage >= c.next_oil_km - 500) {
            out.push({ car: c, text: c.mileage >= c.next_oil_km ? t('alert.oilOver', { km: num(c.mileage - c.next_oil_km, lang) }) : t('alert.oilSoon', { km: num(c.next_oil_km - c.mileage, lang) }), bad: c.mileage >= c.next_oil_km });
        }
    }
    return out;
};

export default function Today() {
    const { t, lang } = useI18n();
    const { rentals, cars, bookings, settings, carById, customerById } = useStore();
    const { navigate } = useRouter();
    const [returning, setReturning] = useState(null);
    const today = todayISO();

    const data = useMemo(() => {
        const active = rentals.filter((r) => r.status === 'Active');
        const late = active.filter((r) => isOverdue(r, settings)).sort((a, b) => a.end_date.localeCompare(b.end_date));
        const dueSoon = active.filter((r) => !isOverdue(r, settings) && r.end_date <= addDays(today, 1)).sort((a, b) => (a.end_date + a.pickup_time).localeCompare(b.end_date + b.pickup_time));
        const pickedToday = rentals.filter((r) => r.status !== 'Cancelled' && r.start_date === today);
        const soonBookings = bookings.filter((b) => b.status === 'Scheduled' && b.appointment_date >= today && b.appointment_date <= addDays(today, 3))
            .sort((a, b) => (a.appointment_date + (a.appointment_time || '')).localeCompare(b.appointment_date + (b.appointment_time || '')));
        const missedBookings = bookings.filter((b) => b.status === 'Scheduled' && b.appointment_date < today);
        const owing = rentals.filter((r) => r.status === 'Returned' && owed(r) > 0);
        const order = { late: 0, out: 1, in: 2 };
        const fleet = cars.filter((c) => c.status !== 'Sold').map((c) => ({ car: c, ...carState(c, rentals, settings) }))
            .sort((a, b) => (order[a.state] - order[b.state]) || carName(a.car).localeCompare(carName(b.car)));
        return { active, late, dueSoon, pickedToday, soonBookings, missedBookings, owing, fleet };
    }, [rentals, bookings, cars, settings, today]);

    const alerts = carAlerts(cars, t, lang);
    const inYard = data.fleet.filter((f) => f.state === 'in').length;

    return (
        <Page brand title={t('app.name')} subtitle={fmtDay(today, lang)}>
            <div className="counts">
                <Link to="/rentals" className="count"><b>{data.active.length}</b><span>{t('count.out')}</span></Link>
                <Link to="/cars" className="count"><b>{inYard}</b><span>{t('count.in')}</span></Link>
                <a href="#late" className={`count ${data.late.length ? 'count-late' : ''}`}><b>{data.late.length}</b><span>{t('count.late')}</span></a>
            </div>

            {data.late.length > 0 && (
                <section id="late">
                    <div className="sec"><h2>{t('sec.late')}</h2></div>
                    {data.late.map((r) => <RentalCard key={r.id} r={r} mode="late" onReturn={setReturning} />)}
                </section>
            )}

            {data.dueSoon.length > 0 && (
                <section>
                    <div className="sec"><h2>{t('sec.dueSoon')}</h2></div>
                    {data.dueSoon.map((r) => <RentalCard key={r.id} r={r} mode="due" onReturn={setReturning} />)}
                </section>
            )}

            {data.pickedToday.length > 0 && (
                <section>
                    <div className="sec"><h2>{t('sec.pickedToday')}</h2></div>
                    {data.pickedToday.map((r) => {
                        const cust = customerById[r.customer_id];
                        return (
                            <div key={r.id} className="card row-card">
                                <button type="button" className="card-hit row" onClick={() => navigate(`/rentals/${r.id}`)}>
                                    <span className="time">{hhmm(r.pickup_time)}</span>
                                    <span className="grow">
                                        <b>{carName(carById[r.car_id])}</b>
                                        <small>{cust?.name} · {t('due.backShort', { date: fmtDay(r.end_date, lang), time: hhmm(r.pickup_time) })}</small>
                                    </span>
                                </button>
                                <ContactButtons compact phone={cust?.phone} />
                            </div>
                        );
                    })}
                </section>
            )}

            {(data.soonBookings.length > 0 || data.missedBookings.length > 0) && (
                <section>
                    <div className="sec"><h2>{t('sec.bookings')}</h2><Link to="/rentals?tab=bookings">{t('act.seeAll')}</Link></div>
                    {data.missedBookings.length > 0 && <p className="warn">{t('book.missed', { n: data.missedBookings.length })}</p>}
                    {data.soonBookings.map((b) => {
                        const cust = customerById[b.customer_id];
                        const car = carById[b.car_id];
                        return (
                            <div key={b.id} className="card">
                                <div className="rc-top">
                                    <div className="rc-car">{cust?.name || t('cust.unknown')}</div>
                                    <Chip tone={b.appointment_date === today ? 'green' : 'grey'}>{b.appointment_date === today ? t('day.today') : fmtDay(b.appointment_date, lang).split(' ')[0]}{b.appointment_time ? ` ${hhmm(b.appointment_time)}` : ''}</Chip>
                                </div>
                                <div className="rc-who">{car ? carName(car) : t('book.anyCar')}</div>
                                <div className="rc-due muted">{fmtDay(b.appointment_date, lang)} → {fmtDay(b.end_date || b.appointment_date, lang)}</div>
                                <div className="acts">
                                    <button type="button" className="btn btn-primary" onClick={() => navigate(`/rentals/new?booking=${b.id}`)}><Icon name="key" size={18} />{t('act.startContract')}</button>
                                    <ContactButtons compact phone={cust?.phone} waText={waBooking(b, car, cust)} />
                                </div>
                            </div>
                        );
                    })}
                </section>
            )}

            {data.owing.length > 0 && (
                <section>
                    <div className="sec"><h2>{t('sec.owed')}</h2></div>
                    {data.owing.map((r) => <RentalCard key={r.id} r={r} mode="owed" />)}
                </section>
            )}

            {alerts.length > 0 && (
                <section>
                    <div className="sec"><h2>{t('sec.alerts')}</h2></div>
                    {alerts.map((a, i) => (
                        <button type="button" key={i} className={`card alert-row ${a.bad ? 'bad' : ''}`} onClick={() => navigate(`/cars/${a.car.id}`)}>
                            <Icon name="alert" size={18} /><b>{carName(a.car)}</b><span>{a.text}</span>
                        </button>
                    ))}
                </section>
            )}

            <section>
                <div className="sec"><h2>{t('sec.keys')}</h2></div>
                <div className="keys">
                    {data.fleet.map(({ car, state, rental }) => (
                        <button type="button" key={car.id} className={`tag tag-${state}`}
                            onClick={() => navigate(rental ? `/rentals/${rental.id}` : `/rentals/new?car=${car.id}`)}>
                            <i />
                            <b>{carShort(car)}</b>
                            <small>{state === 'in' ? `${num(car.mileage, lang)} ${t('unit.km')}`
                                : state === 'late' ? t('tag.late')
                                    : t('tag.back', { date: fmtDay(rental.end_date, lang).split(' ')[0] })}</small>
                        </button>
                    ))}
                </div>
                {!data.fleet.length && <Empty>{t('cars.empty')}</Empty>}
            </section>

            <button type="button" className="fab" onClick={() => navigate('/rentals/new')}>
                <Icon name="plus" size={22} />{t('act.newContract')}
            </button>
            <ReturnSheet rental={returning} open={!!returning} onClose={() => setReturning(null)} />
        </Page>
    );
}

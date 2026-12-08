import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, must } from '../lib/store';
import { useRouter } from '../lib/router';
import { supabase } from '../lib/supabase';
import { Page, useToast } from '../components/Layout';
import { RentalCard, statusOf } from '../components/RentalCard';
import { BookingSheet } from '../components/BookingSheet';
import { Button, Chip, ContactButtons, Empty, Icon, Segmented } from '../components/ui';
import { customerMatches } from '../components/CustomerPicker';
import { fmtDay, hhmm, todayISO, fmtMonth, monthKey } from '../lib/format';
import { carName, isOverdue } from '../lib/rental';
import { waBooking } from '../lib/messages';

const BOOK_TONE = { Scheduled: 'green', Completed: 'grey', Cancelled: 'grey', 'No Show': 'amber' };

export default function Rentals() {
    const { t, lang } = useI18n();
    const { rentals, bookings, carById, customerById, settings, refresh } = useStore();
    const { navigate, query } = useRouter();
    const toast = useToast();
    const [tab, setTab] = useState(query.get('tab') || 'active');
    const [q, setQ] = useState('');
    const [filter, setFilter] = useState('all');
    const [editBooking, setEditBooking] = useState(null);
    const [newBooking, setNewBooking] = useState(false);
    const [showPastBookings, setShowPastBookings] = useState(false);

    const matches = (r) => {
        if (!q.trim()) return true;
        const s = q.trim().toLowerCase();
        const cust = customerById[r.customer_id];
        return (cust && customerMatches(cust, q)) || carName(carById[r.car_id]).toLowerCase().includes(s) || String(r.contract_no ?? '') === s.replace('#', '');
    };

    const active = useMemo(() => rentals.filter((r) => r.status === 'Active').filter(matches)
        .sort((a, b) => (isOverdue(b, settings) - isOverdue(a, settings)) || a.end_date.localeCompare(b.end_date)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rentals, q, settings]);

    const history = useMemo(() => rentals.filter((r) => r.status !== 'Active').filter(matches)
        .filter((r) => filter === 'all' || statusOf(r, settings) === filter)
        .sort((a, b) => b.start_date.localeCompare(a.start_date)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rentals, q, filter, settings]);

    const today = todayISO();
    const booked = bookings.filter((b) => (showPastBookings ? true : b.status === 'Scheduled'))
        .filter((b) => !q.trim() || (customerById[b.customer_id] && customerMatches(customerById[b.customer_id], q)))
        .sort((a, b) => (showPastBookings ? b.appointment_date.localeCompare(a.appointment_date) : a.appointment_date.localeCompare(b.appointment_date)));

    const setBookingStatus = async (b, status) => {
        try {
            await must(supabase.from('rental_appointments').update({ status }).eq('id', b.id));
            await refresh();
            toast(t('toast.saved'));
        } catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
    };

    // Group history by month for easier scanning.
    const groups = [];
    for (const r of history.slice(0, 300)) {
        const k = monthKey(r.start_date);
        if (!groups.length || groups[groups.length - 1].k !== k) groups.push({ k, items: [] });
        groups[groups.length - 1].items.push(r);
    }

    return (
        <Page title={t('nav.rentals')} actions={<Button variant="primary" small icon="plus" onClick={() => navigate('/rentals/new')}>{t('act.newContract')}</Button>}>
            <Segmented value={tab} onChange={setTab} options={[
                { value: 'active', label: t('tab.out'), count: rentals.filter((r) => r.status === 'Active').length },
                { value: 'bookings', label: t('tab.bookings'), count: bookings.filter((b) => b.status === 'Scheduled').length },
                { value: 'history', label: t('tab.history') },
            ]} />
            <div className="search">
                <Icon name="search" size={18} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('rent.search')} />
            </div>

            {tab === 'active' && (
                <>
                    {active.map((r) => <RentalCard key={r.id} r={r} mode="due" onReturn={() => navigate(`/rentals/${r.id}`)} />)}
                    {!active.length && <Empty>{t('rent.noneOut')}</Empty>}
                </>
            )}

            {tab === 'bookings' && (
                <>
                    <div className="row-between">
                        <Button small icon="plus" onClick={() => setNewBooking(true)}>{t('book.new')}</Button>
                        <button type="button" className="link" onClick={() => setShowPastBookings(!showPastBookings)}>{showPastBookings ? t('book.onlyOpen') : t('book.showAll')}</button>
                    </div>
                    {booked.map((b) => {
                        const cust = customerById[b.customer_id];
                        const car = carById[b.car_id];
                        const missed = b.status === 'Scheduled' && b.appointment_date < today;
                        return (
                            <div key={b.id} className={`card ${missed ? 'is-late' : ''}`}>
                                <div className="rc-top">
                                    <div className="rc-car">{cust?.name || t('cust.unknown')}</div>
                                    <Chip tone={missed ? 'amber' : BOOK_TONE[b.status]}>{missed ? t('book.missedOne') : t(`bstatus.${b.status}`)}</Chip>
                                </div>
                                <div className="rc-who">{car ? carName(car) : t('book.anyCar')}</div>
                                <div className="rc-due">{fmtDay(b.appointment_date, lang)}{b.appointment_time ? `, ${hhmm(b.appointment_time)}` : ''} → {fmtDay(b.end_date || b.appointment_date, lang)}</div>
                                {b.notes && <div className="muted small">{b.notes}</div>}
                                <div className="acts wrap">
                                    <ContactButtons phone={cust?.phone} waText={waBooking(b, car, cust)} />
                                    {b.status === 'Scheduled' && <Button variant="primary" icon="key" onClick={() => navigate(`/rentals/new?booking=${b.id}`)}>{t('act.startContract')}</Button>}
                                    {b.status === 'Scheduled' && <Button icon="edit" onClick={() => setEditBooking(b)}>{t('act.edit')}</Button>}
                                    {b.status === 'Scheduled' && <Button onClick={() => setBookingStatus(b, 'No Show')}>{t('bstatus.No Show')}</Button>}
                                    {b.status === 'Scheduled' && <Button variant="ghost-danger" onClick={() => setBookingStatus(b, 'Cancelled')}>{t('act.cancel')}</Button>}
                                    {b.status !== 'Scheduled' && <Button icon="undo" onClick={() => setBookingStatus(b, 'Scheduled')}>{t('act.reopen')}</Button>}
                                </div>
                            </div>
                        );
                    })}
                    {!booked.length && <Empty>{t('book.none')}</Empty>}
                </>
            )}

            {tab === 'history' && (
                <>
                    <div className="filters">
                        {['all', 'owed', 'returned', 'cancelled'].map((f) => (
                            <button type="button" key={f} className={`chip ${filter === f ? 'chip-green' : 'chip-grey'}`} onClick={() => setFilter(f)}>{t(`filter.${f}`)}</button>
                        ))}
                    </div>
                    {groups.map((g) => (
                        <div key={g.k}>
                            <div className="sec"><h2>{fmtMonth(g.k, lang)}</h2><span className="muted small">{g.items.length}</span></div>
                            {g.items.map((r) => <RentalCard key={r.id} r={r} />)}
                        </div>
                    ))}
                    {!history.length && <Empty>{t('rent.noneHistory')}</Empty>}
                </>
            )}

            <BookingSheet open={newBooking || !!editBooking} booking={editBooking} onClose={() => { setNewBooking(false); setEditBooking(null); }} />
        </Page>
    );
}

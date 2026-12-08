import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, fetchEvents } from '../lib/store';
import { useRouter, Link } from '../lib/router';
import { Page, useToast } from '../components/Layout';
import { Button, Confirm, ContactButtons, Empty, Field, Input, Sheet, DamageList, CarDiagram } from '../components/ui';
import { StatusChip, lateText } from '../components/RentalCard';
import { ReturnSheet } from '../components/ReturnSheet';
import { addDays, fmtDateTime, fmtDay, fmtPhone, hhmm, money, num } from '../lib/format';
import { carName, dueAt, grandTotal, isOverdue, n0, owed, paid, rentDays, allowedKm, drivenKm } from '../lib/rental';
import { normalizeDamages } from '../lib/panels';
import { addPayment, cancelRental, extendRental, restoreRental, undoReturn, deleteRentalForever } from '../lib/actions';
import { waOwed, waReminder } from '../lib/messages';

export default function RentalDetail({ id }) {
    const { t, lang } = useI18n();
    const { rentals, carById, customerById, settings, refresh, loading } = useStore();
    const { navigate } = useRouter();
    const toast = useToast();
    const r = rentals.find((x) => x.id === id);
    const car = r ? carById[r.car_id] : null;
    const cust = r ? customerById[r.customer_id] : null;

    const [events, setEvents] = useState([]);
    const [sheet, setSheet] = useState(null); // 'return' | 'extend' | 'pay' | 'cancel' | 'undo' | 'delete'
    const [extendTo, setExtendTo] = useState('');
    const [payAmount, setPayAmount] = useState('');
    const [busy, setBusy] = useState(false);

    const loadEvents = useCallback(() => { if (id) fetchEvents(id).then(setEvents); }, [id]);
    useEffect(loadEvents, [loadEvents, r?.status, r?.paid_amount, r?.end_date]);

    if (!r) return <Page back="/rentals" title={loading ? '…' : t('rent.notFound')}>{!loading && <Empty>{t('rent.notFound')}</Empty>}</Page>;

    const run = async (fn, msg) => {
        setBusy(true);
        try { await fn(); await refresh(); loadEvents(); toast(msg); setSheet(null); }
        catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); }
    };

    const late = isOverdue(r, settings);
    const dmgOut = normalizeDamages(r.damages_out ?? []);
    const dmgIn = normalizeDamages(r.damages_in ?? []);
    const driven = drivenKm(r);

    return (
        <Page back="/rentals" title={t('rent.contractN', { n: r.contract_no ?? '—' })} subtitle={carName(car)}
            actions={<StatusChip r={r} />}>
            <div className="detail-grid">
                <section>
                    <div className="card">
                        <Link to={cust ? `/customers/${cust.id}` : '/customers'} className="who-line">
                            <b>{cust?.name || t('cust.unknown')}</b>
                            <small>{fmtPhone(cust?.phone)}{cust?.national_id ? ` · ${cust.national_id}` : ''}</small>
                        </Link>
                        <div className="acts">
                            <ContactButtons phone={cust?.phone} waText={owed(r) > 0 && r.status === 'Returned' ? waOwed(r, car, cust) : r.status === 'Active' ? waReminder(r, car, cust, late) : undefined} />
                        </div>
                    </div>

                    <div className="timeline">
                        <div className="tl-item">
                            <b>{t('tl.out')} · {fmtDay(r.start_date, lang)}, {hhmm(r.pickup_time)}</b>
                            <small>{r.mileage_out != null ? `${num(r.mileage_out, lang)} ${t('unit.km')}` : t('tl.noKm')} · {t('tl.fuel')} {r.fuel_out != null ? `${r.fuel_out}/8` : '—'}</small>
                        </div>
                        {r.status !== 'Returned' && (
                            <div className={`tl-item ${late ? 'late' : 'due'}`}>
                                <b>{t('tl.due')} · {fmtDay(r.end_date, lang)}, {hhmm(r.pickup_time)}</b>
                                <small>{late ? lateText(r, t) : t('tl.daysN', { n: rentDays(r), km: num(allowedKm(r, settings), lang) })}</small>
                            </div>
                        )}
                        {r.status === 'Returned' && (
                            <div className="tl-item back">
                                <b>{t('tl.back')} · {fmtDateTime(r.returned_at, lang)}</b>
                                <small>
                                    {r.mileage_in != null ? `${num(r.mileage_in, lang)} ${t('unit.km')}` : t('tl.noKm')}
                                    {driven != null ? ` (${t('tl.driven', { n: num(driven, lang) })})` : ''} · {t('tl.fuel')} {r.fuel_in != null ? `${r.fuel_in}/8` : '—'}
                                    {r.returned_at && new Date(r.returned_at) > dueAt(r) ? ` · ${t('tl.lateBy', { h: Math.floor((new Date(r.returned_at) - dueAt(r)) / 3600000) })}` : ''}
                                </small>
                            </div>
                        )}
                    </div>

                    {(dmgOut.length > 0 || dmgIn.length > 0) && (
                        <div className="card dmg-card">
                            <CarDiagram damages={dmgOut} highlight={dmgIn.map((d) => d.panel)} size={64} />
                            <div>
                                {dmgOut.length > 0 && <><span className="field-label">{t('dmg.atOut')}</span><DamageList damages={dmgOut} lang={lang} /></>}
                                {dmgIn.length > 0 && <><span className="field-label">{t('dmg.new')}</span><DamageList damages={dmgIn} lang={lang} tone="amber" /></>}
                            </div>
                        </div>
                    )}
                    {r.notes && <p className="note">{r.notes}</p>}
                </section>

                <section>
                    <div className="sec"><h2>{t('money.charges')}</h2>{r.status === 'Returned' && <button type="button" className="link" onClick={() => setSheet('return')}>{t('act.edit')}</button>}</div>
                    <div className="line"><span>{t('ret.base', { n: rentDays(r), rate: num(r.daily_rate, lang) })}</span><span>{money(r.total_cost, lang)}</span></div>
                    {n0(r.extra_km_fee) > 0 && <div className="line"><span>{t('ret.extraKm')}</span><span>{money(r.extra_km_fee, lang)}</span></div>}
                    {n0(r.late_fee) > 0 && <div className="line"><span>{t('ret.lateFee')}</span><span>{money(r.late_fee, lang)}</span></div>}
                    {n0(r.fuel_fee) > 0 && <div className="line"><span>{t('ret.fuelFee')}</span><span>{money(r.fuel_fee, lang)}</span></div>}
                    {n0(r.other_fee) > 0 && <div className="line"><span>{r.other_fee_note || t('ret.otherFee')}</span><span>{money(r.other_fee, lang)}</span></div>}
                    {n0(r.discount) > 0 && <div className="line"><span>{t('ret.discount')}</span><span>− {money(r.discount, lang)}</span></div>}
                    <div className="total"><span>{t('money.total')}</span><b>{money(grandTotal(r), lang)}</b></div>
                    <div className="line"><span>{t('money.paid')}</span><span>{money(paid(r), lang)}</span></div>
                    {owed(r) > 0 && <div className="line owed"><span>{t('money.owed')}</span><span>{money(owed(r), lang)}</span></div>}

                    <div className="acts wrap">
                        {r.status === 'Active' && <Button variant="primary" icon="key" onClick={() => setSheet('return')}>{t('act.return')}</Button>}
                        {owed(r) > 0 && <Button variant="amber" icon="cash" onClick={() => { setPayAmount(String(owed(r))); setSheet('pay'); }}>{t('act.addPayment')}</Button>}
                        <Button icon="print" onClick={() => navigate(`/contract/${r.id}`)}>{t('act.print')}</Button>
                        {r.status === 'Active' && <Button icon="calendar" onClick={() => { setExtendTo(addDays(r.end_date, 1)); setSheet('extend'); }}>{t('act.extend')}</Button>}
                        {r.status !== 'Cancelled' && <Button icon="edit" onClick={() => navigate(`/rentals/${r.id}/edit`)}>{t('act.edit')}</Button>}
                        {r.status === 'Returned' && <Button icon="undo" onClick={() => setSheet('undo')}>{t('act.undoReturn')}</Button>}
                        {r.status === 'Active' && <Button variant="ghost-danger" onClick={() => setSheet('cancel')}>{t('act.cancelContract')}</Button>}
                        {r.status === 'Cancelled' && <Button icon="undo" onClick={() => run(() => restoreRental(r), t('toast.restored'))}>{t('act.restore')}</Button>}
                        {r.status === 'Cancelled' && <Button variant="ghost-danger" icon="trash" onClick={() => setSheet('delete')}>{t('act.deleteForever')}</Button>}
                    </div>

                    <div className="sec"><h2>{t('hist.title')}</h2></div>
                    <div className="history">
                        {events.map((e) => <div key={e.id}><b>{fmtDateTime(e.created_at, lang)}</b> · {eventText(e, t, lang)}</div>)}
                        {!events.length && <div><b>{fmtDateTime(r.created_at, lang)}</b> · {t('hist.created')}</div>}
                    </div>
                </section>
            </div>

            <ReturnSheet rental={r} open={sheet === 'return'} onClose={() => setSheet(null)} onDone={loadEvents} />

            <Sheet open={sheet === 'extend'} title={t('ext.title')} onClose={() => setSheet(null)}
                footer={<><Button onClick={() => setSheet(null)}>{t('act.cancel')}</Button><Button variant="primary" disabled={busy || !extendTo || extendTo <= r.start_date} onClick={() => run(() => extendRental(r, extendTo), t('toast.extended'))}>{t('act.save')}</Button></>}>
                <div className="quick">
                    {[1, 2, 3, 7].map((n) => <button type="button" key={n} className={`chip ${extendTo === addDays(r.end_date, n) ? 'chip-green' : 'chip-grey'}`} onClick={() => setExtendTo(addDays(r.end_date, n))}>+{n} {t('unit.days')}</button>)}
                </div>
                <Field label={t('ext.newEnd')}><Input type="date" value={extendTo} min={r.start_date} onChange={(e) => setExtendTo(e.target.value)} /></Field>
                {extendTo && <p className="muted">{t('ext.newTotal', { n: rentDays({ ...r, end_date: extendTo }), v: money(rentDays({ ...r, end_date: extendTo }) * n0(r.daily_rate), lang) })}</p>}
            </Sheet>

            <Sheet open={sheet === 'pay'} title={t('pay.title')} onClose={() => setSheet(null)}
                footer={<><Button onClick={() => setSheet(null)}>{t('act.cancel')}</Button><Button variant="primary" disabled={busy || !n0(payAmount)} onClick={() => run(() => addPayment(r, payAmount), t('toast.paid'))}>{t('act.save')}</Button></>}>
                <Field label={t('pay.amount')} hint={t('pay.owedNow', { v: money(owed(r), lang) })}><Input type="number" inputMode="numeric" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></Field>
            </Sheet>

            <Confirm open={sheet === 'undo'} title={t('undo.title')} text={t('undo.text')} confirmLabel={t('act.undoReturn')} tone="primary"
                busy={busy} onClose={() => setSheet(null)} onConfirm={() => run(() => undoReturn(r, car, events), t('toast.undone'))} />
            <Confirm open={sheet === 'cancel'} title={t('cancel.title')} text={t('cancel.text')} confirmLabel={t('act.cancelContract')}
                busy={busy} onClose={() => setSheet(null)} onConfirm={() => run(() => cancelRental(r), t('toast.cancelled'))} />
            <Confirm open={sheet === 'delete'} title={t('delete.title')} text={t('delete.text')} confirmLabel={t('act.deleteForever')}
                busy={busy} onClose={() => setSheet(null)} onConfirm={async () => { setBusy(true); try { await deleteRentalForever(r); await refresh(); navigate('/rentals', { replace: true }); } catch (e) { console.error(e); toast(t('toast.error'), 'error'); } finally { setBusy(false); } }} />
        </Page>
    );
}

const FIELD_NAMES = ['end_date', 'start_date', 'daily_rate', 'car_id', 'mileage_out', 'paid_amount', 'pickup_time', 'fuel_out'];

const eventText = (e, t, lang) => {
    const d = e.detail || {};
    switch (e.kind) {
        case 'created': return t('hist.created') + (d.paid != null ? ` · ${t('hist.paidN', { v: money(d.paid, lang) })}` : '');
        case 'returned': return t('hist.returned') + (d.mileage_in != null ? ` · ${num(d.mileage_in, lang)} ${t('unit.km')}` : '');
        case 'return_edited': return t('hist.returnEdited');
        case 'return_undone': return t('hist.returnUndone');
        case 'cancelled': return t('hist.cancelled');
        case 'restored': return t('hist.restored');
        case 'extended': return t('hist.extended', { date: fmtDay(d.to, lang) });
        case 'payment': return t('hist.payment', { v: money(d.amount, lang) });
        case 'edited': {
            const keys = Object.keys(d.changes || {}).filter((k) => FIELD_NAMES.includes(k) || k === 'total_cost' || k === 'notes' || k === 'damages_out');
            return t('hist.edited') + (keys.length ? ` · ${keys.map((k) => t(`fld.${k}`)).join(', ')}` : '');
        }
        default: return e.kind;
    }
};

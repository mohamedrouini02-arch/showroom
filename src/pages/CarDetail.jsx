import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, must } from '../lib/store';
import { useRouter } from '../lib/router';
import { supabase } from '../lib/supabase';
import { Page, useToast } from '../components/Layout';
import { Button, Confirm, Empty, Field, Input, Select, Sheet, TextArea } from '../components/ui';
import { DamageEditor } from '../components/DamageEditor';
import { PhotoUpload } from '../components/PhotoUpload';
import { RentalCard } from '../components/RentalCard';
import { fmtDay, money, monthKey, num, todayISO, fmtMonth } from '../lib/format';
import { carName, n0 } from '../lib/rental';
import { normalizeDamages } from '../lib/panels';
import { carLifetime, monthStats } from '../lib/stats';

export const EXPENSE_CATS = ['oil', 'repair', 'tyres', 'insurance', 'inspection', 'wash', 'parts', 'other'];

const EMPTY = { make: '', model: '', year: new Date().getFullYear(), color: '', plate: '', vin: '', transmission: 'Automatic', fuel: 'Petrol', mileage: '', buying_price: '', insurance_until: '', inspection_until: '', next_oil_km: '', notes: '', photos: [], damages: [] };

export default function CarDetail({ id }) {
    const { t, lang } = useI18n();
    const { cars, rentals, expenses, ledger, refresh, loading } = useStore();
    const { navigate } = useRouter();
    const toast = useToast();
    const isNew = id === 'new';
    const car = isNew ? null : cars.find((c) => c.id === id);
    const [f, setF] = useState(EMPTY);
    const [dirty, setDirty] = useState(false);
    const [busy, setBusy] = useState(false);
    const [exp, setExp] = useState(null);
    const [delExp, setDelExp] = useState(null);
    const [confirm, setConfirm] = useState(null);
    const [showAll, setShowAll] = useState(false);

    useEffect(() => {
        if (car && !dirty) {
            setF({ ...EMPTY, ...Object.fromEntries(Object.entries(car).map(([k, v]) => [k, v ?? ''])), damages: normalizeDamages(car.damages), photos: car.photos || [] });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [car]);

    const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setDirty(true); };
    const myRentals = useMemo(() => rentals.filter((r) => r.car_id === id).sort((a, b) => b.start_date.localeCompare(a.start_date)), [rentals, id]);
    const myExpenses = useMemo(() => expenses.filter((e) => e.car_id === id).sort((a, b) => b.spent_on.localeCompare(a.spent_on)), [expenses, id]);
    const life = car ? carLifetime(car, ledger, expenses) : null;
    const month = monthKey(todayISO());
    const thisMonth = car ? monthStats(month, [car], ledger, expenses).perCar[0] : null;

    if (!isNew && !car) return <Page back="/cars" title={loading ? '…' : t('car.notFound')}>{!loading && <Empty>{t('car.notFound')}</Empty>}</Page>;

    const save = async () => {
        setBusy(true);
        try {
            const nOrNull = (v) => (v === '' || v == null ? null : Number(v));
            const body = {
                make: f.make.trim(), model: f.model.trim(), year: nOrNull(f.year), color: f.color.trim() || null, plate: f.plate.trim() || null,
                vin: f.vin.trim() || null, transmission: f.transmission, fuel: f.fuel, mileage: nOrNull(f.mileage) ?? 0,
                buying_price: nOrNull(f.buying_price), insurance_until: f.insurance_until || null, inspection_until: f.inspection_until || null,
                next_oil_km: nOrNull(f.next_oil_km), notes: f.notes.trim() || null, photos: f.photos, damages: f.damages,
            };
            if (isNew) {
                const row = await must(supabase.from('cars').insert([{ ...body, status: 'Available', type: 'Hatchback' }]).select().single());
                await refresh();
                toast(t('toast.saved'));
                navigate(`/cars/${row.id}`, { replace: true });
            } else {
                await must(supabase.from('cars').update(body).eq('id', car.id));
                await refresh();
                setDirty(false);
                toast(t('toast.saved'));
            }
        } catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); }
    };

    const saveExpense = async () => {
        setBusy(true);
        try {
            const body = { car_id: car.id, spent_on: exp.spent_on, category: exp.category, amount: n0(exp.amount), km: exp.km === '' ? null : Number(exp.km), note: exp.note.trim() || null };
            if (exp.id) await must(supabase.from('car_expenses').update(body).eq('id', exp.id));
            else await must(supabase.from('car_expenses').insert([body]));
            if (exp.category === 'oil' && exp.next_oil_km) await must(supabase.from('cars').update({ next_oil_km: Number(exp.next_oil_km) }).eq('id', car.id));
            await refresh();
            setExp(null);
            toast(t('toast.saved'));
        } catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); }
    };

    const setStatus = async (status) => {
        setBusy(true);
        try { await must(supabase.from('cars').update({ status }).eq('id', car.id)); await refresh(); setConfirm(null); toast(t('toast.saved')); }
        catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); }
    };

    const deleteCar = async () => {
        setBusy(true);
        try { await must(supabase.from('cars').delete().eq('id', car.id)); await refresh(); navigate('/cars', { replace: true }); }
        catch (e) { console.error(e); toast(t('toast.error'), 'error'); setBusy(false); }
    };

    return (
        <Page back="/cars" title={isNew ? t('car.add') : `${carName(car)} ${car.year || ''}`} subtitle={car ? [car.color, car.plate].filter(Boolean).join(' · ') : null}
            actions={!isNew && car.status !== 'Sold' ? <Button small variant="primary" icon="key" onClick={() => navigate(`/rentals/new?car=${car.id}`)}>{t('act.newContract')}</Button> : null}>
            <div className="detail-grid">
                {!isNew && (
                    <section>
                        {life && (
                        <div className="stat-cards">
                            <div className="stat"><small>{fmtMonth(month, lang)}</small><b>{money(thisMonth.earned, lang)}</b><span>{t('car.daysBusy', { d: thisMonth.days, p: Math.round(thisMonth.busy * 100) })}</span></div>
                            <div className="stat"><small>{t('car.avgMonth')}</small><b>{money(life.avgEarned, lang)}</b><span>{t('car.avgProfit', { v: money(life.avgProfit, lang) })}</span></div>
                            <div className="stat"><small>{t('car.sinceStart', { date: fmtDay(life.since, lang, { weekday: false, year: true }) })}</small><b>{money(life.profit, lang)}</b><span>{t('car.earnedSpent', { e: money(life.earned, lang), s: money(life.spent, lang) })}</span></div>
                        </div>
                    )}

                        <div className="sec"><h2>{t('exp.title')}</h2><button type="button" className="link" onClick={() => setExp({ spent_on: todayISO(), category: 'oil', amount: '', km: car.mileage ?? '', note: '', next_oil_km: car.mileage ? String(Number(car.mileage) + 10000) : '' })}>+ {t('exp.add')}</button></div>
                        {myExpenses.map((e) => (
                            <button type="button" key={e.id} className="line line-btn" onClick={() => setExp({ ...e, km: e.km ?? '', note: e.note || '', amount: String(e.amount) })}>
                                <span><b>{t(`exp.${e.category}`)}</b>{e.note ? ` · ${e.note}` : ''}<small className="block muted">{fmtDay(e.spent_on, lang, { year: true })}{e.km ? ` · ${num(e.km, lang)} ${t('unit.km')}` : ''}</small></span>
                                <span>{money(e.amount, lang)}</span>
                            </button>
                        ))}
                        {!myExpenses.length && <p className="muted small">{t('exp.none')}</p>}

                        <div className="sec"><h2>{t('car.history')}</h2><span className="muted small">{myRentals.length}</span></div>
                        {myRentals.slice(0, showAll ? 500 : 6).map((r) => <RentalCard key={r.id} r={r} />)}
                        {myRentals.length > 6 && !showAll && <button type="button" className="link center" onClick={() => setShowAll(true)}>{t('act.seeAll')} ({myRentals.length})</button>}

                    </section>
                )}

                <section>
                    <div className="sec"><h2>{t('car.info')}</h2></div>
                    <div className="two">
                        <Field label={t('car.make')}><Input value={f.make} onChange={set('make')} placeholder="Kia" /></Field>
                        <Field label={t('car.model')}><Input value={f.model} onChange={set('model')} placeholder="Morning" /></Field>
                    </div>
                    <div className="three">
                        <Field label={t('car.year')}><Input type="number" value={f.year} onChange={set('year')} /></Field>
                        <Field label={t('car.color')}><Input value={f.color} onChange={set('color')} /></Field>
                        <Field label={t('car.plate')}><Input value={f.plate} onChange={set('plate')} /></Field>
                    </div>
                    <div className="three">
                        <Field label={t('car.mileage')}><Input type="number" inputMode="numeric" value={f.mileage} onChange={set('mileage')} /></Field>
                        <Field label={t('car.gearbox')}><Select value={f.transmission} onChange={set('transmission')} options={[{ value: 'Automatic', label: t('car.auto') }, { value: 'Manual', label: t('car.manual') }]} /></Field>
                        <Field label={t('car.fuel')}><Select value={f.fuel} onChange={set('fuel')} options={['Petrol', 'Diesel', 'Hybrid', 'LPG'].map((v) => ({ value: v, label: t(`fuelType.${v}`) }))} /></Field>
                    </div>
                    <div className="two">
                        <Field label={t('car.vin')}><Input value={f.vin} onChange={set('vin')} /></Field>
                        <Field label={t('car.bought')} hint={t('car.boughtHint')}><Input type="number" inputMode="numeric" value={f.buying_price} onChange={set('buying_price')} /></Field>
                    </div>

                    <div className="sec"><h2>{t('car.papers')}</h2></div>
                    <div className="three">
                        <Field label={t('car.insurance')}><Input type="date" value={f.insurance_until} onChange={set('insurance_until')} /></Field>
                        <Field label={t('car.inspection')}><Input type="date" value={f.inspection_until} onChange={set('inspection_until')} /></Field>
                        <Field label={t('car.nextOil')}><Input type="number" inputMode="numeric" value={f.next_oil_km} onChange={set('next_oil_km')} /></Field>
                    </div>

                    <div className="sec"><h2>{t('car.body')}</h2></div>
                    <DamageEditor value={f.damages} onChange={(d) => { setF((x) => ({ ...x, damages: d })); setDirty(true); }} />

                    <div className="sec"><h2>{t('car.photos')}</h2></div>
                    <PhotoUpload folder={car?.id || 'new'} value={f.photos} onChange={(p) => { setF((x) => ({ ...x, photos: p })); setDirty(true); }} />

                    <Field label={t('form.notes')}><TextArea value={f.notes} onChange={set('notes')} /></Field>
                    <div className="form-actions">
                        <Button variant="primary" className="wide" disabled={busy || !f.model.trim() || (!dirty && !isNew)} onClick={save}>{isNew ? t('car.add') : t('act.save')}</Button>
                    </div>
                    <div className="danger-zone">
                        {!isNew && (car.status === 'Sold'
                            ? <Button onClick={() => setStatus('Available')}>{t('car.bringBack')}</Button>
                            : <Button variant="ghost-danger" onClick={() => setConfirm('retire')}>{t('car.retire')}</Button>)}
                        {!isNew && !myRentals.length && <Button variant="ghost-danger" icon="trash" onClick={() => setConfirm('delete')}>{t('act.delete')}</Button>}
                    </div>
                </section>
            </div>

            <Sheet open={!!exp} title={exp?.id ? t('exp.edit') : t('exp.add')} onClose={() => setExp(null)}
                footer={<>
                    {exp?.id && <Button variant="ghost-danger" icon="trash" onClick={() => { setDelExp(exp); setExp(null); }} />}
                    <Button onClick={() => setExp(null)}>{t('act.cancel')}</Button>
                    <Button variant="primary" disabled={busy || !n0(exp?.amount)} onClick={saveExpense}>{t('act.save')}</Button>
                </>}>
                {exp && (
                    <>
                        <div className="filters">
                            {EXPENSE_CATS.map((c) => <button type="button" key={c} className={`chip ${exp.category === c ? 'chip-green' : 'chip-grey'}`} onClick={() => setExp({ ...exp, category: c })}>{t(`exp.${c}`)}</button>)}
                        </div>
                        <div className="two">
                            <Field label={t('exp.amount')}><Input type="number" inputMode="numeric" autoFocus value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} /></Field>
                            <Field label={t('exp.date')}><Input type="date" value={exp.spent_on} onChange={(e) => setExp({ ...exp, spent_on: e.target.value })} /></Field>
                        </div>
                        <div className="two">
                            <Field label={t('exp.km')}><Input type="number" inputMode="numeric" value={exp.km} onChange={(e) => setExp({ ...exp, km: e.target.value })} /></Field>
                            {exp.category === 'oil' && !exp.id && <Field label={t('car.nextOil')}><Input type="number" inputMode="numeric" value={exp.next_oil_km} onChange={(e) => setExp({ ...exp, next_oil_km: e.target.value })} /></Field>}
                        </div>
                        <Field label={t('exp.note')}><Input value={exp.note} onChange={(e) => setExp({ ...exp, note: e.target.value })} /></Field>
                    </>
                )}
            </Sheet>

            <Confirm open={!!delExp} title={t('exp.deleteTitle')} text={delExp ? `${t(`exp.${delExp.category}`)} · ${money(delExp.amount, lang)}` : ''} confirmLabel={t('act.delete')}
                busy={busy} onClose={() => setDelExp(null)} onConfirm={async () => { setBusy(true); try { await must(supabase.from('car_expenses').delete().eq('id', delExp.id)); await refresh(); setDelExp(null); } catch (e) { console.error(e); toast(t('toast.error'), 'error'); } finally { setBusy(false); } }} />
            <Confirm open={confirm === 'retire'} title={t('car.retire')} text={t('car.retireText')} confirmLabel={t('car.retire')} busy={busy} onClose={() => setConfirm(null)} onConfirm={() => setStatus('Sold')} />
            <Confirm open={confirm === 'delete'} title={t('act.delete')} text={t('car.deleteText')} confirmLabel={t('act.delete')} busy={busy} onClose={() => setConfirm(null)} onConfirm={deleteCar} />
        </Page>
    );
}

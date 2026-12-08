import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { money, num } from '../lib/format';
import { suggestFees, rentDays, n0, isoToLocalInput, paid as paidOf } from '../lib/rental';
import { normalizeDamages } from '../lib/panels';
import { returnRental } from '../lib/actions';
import { Button, Field, FuelGauge, Input, Sheet } from './ui';
import { DamageEditor } from './DamageEditor';
import { useToast } from './Layout';

const toISO = (local) => new Date(local).toISOString();

export const ReturnSheet = ({ rental: r, open, onClose, onDone }) => {
    const { t, lang } = useI18n();
    const { settings, carById, refresh } = useStore();
    const toast = useToast();
    const car = r ? carById[r.car_id] : null;
    const editing = r?.status === 'Returned';

    const [when, setWhen] = useState('');
    const [km, setKm] = useState('');
    const [fuel, setFuel] = useState(null);
    const [dmg, setDmg] = useState([]);
    const [fees, setFees] = useState({ extra_km_fee: 0, late_fee: 0, fuel_fee: 0, other_fee: 0, other_fee_note: '', discount: 0 });
    const [touched, setTouched] = useState({});
    const [payNow, setPayNow] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open || !r) return;
        setWhen(isoToLocalInput(editing ? r.returned_at : null));
        setKm(r.mileage_in ?? '');
        setFuel(r.fuel_in ?? r.fuel_out ?? null);
        setDmg(normalizeDamages(r.damages_in));
        setFees({
            extra_km_fee: n0(r.extra_km_fee), late_fee: n0(r.late_fee), fuel_fee: n0(r.fuel_fee),
            other_fee: n0(r.other_fee), other_fee_note: r.other_fee_note || '', discount: n0(r.discount),
        });
        setTouched(editing ? { extra_km_fee: 1, late_fee: 1, fuel_fee: 1 } : {});
        setPayNow('');
    }, [open, r, editing]);

    const s = useMemo(() => (r && when ? suggestFees(r, settings, {
        mileageIn: km === '' ? null : Number(km), fuelIn: fuel, returnedAt: toISO(when),
    }) : null), [r, settings, km, fuel, when]);

    // Follow the suggestions until the user types their own amount.
    useEffect(() => {
        if (!s) return;
        setFees((f) => ({
            ...f,
            extra_km_fee: touched.extra_km_fee ? f.extra_km_fee : s.extraKmFee,
            late_fee: touched.late_fee ? f.late_fee : s.lateFee,
            fuel_fee: touched.fuel_fee ? f.fuel_fee : s.fuelFee,
        }));
    }, [s, touched]);

    if (!r) return null;

    const setFee = (k) => (e) => { setTouched((x) => ({ ...x, [k]: 1 })); setFees((f) => ({ ...f, [k]: e.target.value })); };
    const total = n0(r.total_cost) + n0(fees.extra_km_fee) + n0(fees.late_fee) + n0(fees.fuel_fee) + n0(fees.other_fee) - n0(fees.discount);
    const alreadyPaid = paidOf(r);
    const due = Math.max(0, total - alreadyPaid);
    const payValue = payNow === '' ? due : n0(payNow);
    const kmLow = km !== '' && r.mileage_out != null && Number(km) < r.mileage_out;

    const save = async () => {
        setBusy(true);
        try {
            await returnRental(r, car, {
                returned_at: toISO(when),
                mileage_in: km === '' ? null : Number(km),
                fuel_in: fuel,
                damages_in: dmg,
                ...fees,
                paid_amount: alreadyPaid + payValue,
            });
            await refresh();
            toast(editing ? t('toast.saved') : t('toast.returned'));
            onDone?.();
            onClose();
        } catch (e) {
            console.error(e);
            toast(t('toast.error'), 'error');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet open={open} onClose={onClose} title={editing ? t('ret.editTitle') : t('ret.title')}
            footer={<><Button onClick={onClose}>{t('act.cancel')}</Button><Button variant="primary" onClick={save} disabled={busy || kmLow}>{editing ? t('act.save') : t('ret.confirm')}</Button></>}>
            <div className="two">
                <Field label={t('ret.when')}><Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
                <Field label={t('ret.kmIn')} hint={r.mileage_out != null ? t('ret.kmOutWas', { km: num(r.mileage_out, lang) }) : null}>
                    <Input type="number" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} />
                </Field>
            </div>
            {kmLow && <p className="warn">{t('ret.kmLow')}</p>}
            <FuelGauge label={t('ret.fuelIn', { out: r.fuel_out ?? '?' })} value={fuel} onChange={setFuel} />
            <DamageEditor label={t('ret.newDamage')} value={dmg} onChange={setDmg} base={normalizeDamages(r.damages_out ?? car?.damages)} size={78} fresh />

            {s && (
                <div className="calc">
                    <div className="line"><span>{t('ret.base', { n: rentDays(r), rate: num(r.daily_rate, lang) })}</span><b>{money(r.total_cost, lang)}</b></div>
                    <div className="line minor"><span>{s.driven == null ? t('ret.noKm') : t('ret.kmLine', { driven: num(s.driven, lang), allowed: num(s.allowed, lang) })}</span><span>{s.extraKm ? `${num(s.extraKm, lang)} × ${settings.extra_km_price}` : ''}</span></div>
                    <FeeRow label={t('ret.extraKm')} value={fees.extra_km_fee} onChange={setFee('extra_km_fee')} />
                    <div className="line minor"><span>{s.lateHours > 0 ? t('ret.lateLine', { h: Math.floor(s.lateHours), m: Math.round((s.lateHours % 1) * 60), grace: settings.late_grace_hours }) : t('ret.onTime')}</span><span>{s.lateDays ? t('ret.lateDays', { n: s.lateDays }) : ''}</span></div>
                    <FeeRow label={t('ret.lateFee')} value={fees.late_fee} onChange={setFee('late_fee')} />
                    <div className="line minor"><span>{s.missingBars ? t('ret.fuelLine', { n: s.missingBars, price: num(settings.fuel_bar_price, lang) }) : t('ret.fuelOk')}</span><span /></div>
                    <FeeRow label={t('ret.fuelFee')} value={fees.fuel_fee} onChange={setFee('fuel_fee')} />
                    <FeeRow label={t('ret.otherFee')} value={fees.other_fee} onChange={setFee('other_fee')} />
                    {n0(fees.other_fee) > 0 && <Input value={fees.other_fee_note} onChange={(e) => setFees((f) => ({ ...f, other_fee_note: e.target.value }))} placeholder={t('ret.otherNote')} />}
                    <FeeRow label={t('ret.discount')} value={fees.discount} onChange={setFee('discount')} />
                    <div className="total"><span>{t('money.total')}</span><b>{money(total, lang)}</b></div>
                    <div className="line"><span>{t('money.paidSoFar')}</span><span>{money(alreadyPaid, lang)}</span></div>
                    <Field label={t('ret.payNow')} hint={due > payValue ? t('ret.stillOwed', { v: money(due - payValue, lang) }) : null}>
                        <Input type="number" inputMode="numeric" value={payNow === '' ? String(due) : payNow} onChange={(e) => setPayNow(e.target.value)} />
                    </Field>
                </div>
            )}
        </Sheet>
    );
};

const FeeRow = ({ label, value, onChange }) => (
    <label className="fee-row">
        <span>{label}</span>
        <input className="input input-num" type="number" inputMode="numeric" value={value} onChange={onChange} />
    </label>
);

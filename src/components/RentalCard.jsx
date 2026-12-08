import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { useRouter } from '../lib/router';
import { fmtDay, hhmm, money } from '../lib/format';
import { carName, hoursLate, isOverdue, owed, grandTotal, paid } from '../lib/rental';
import { waReminder, waOwed } from '../lib/messages';
import { Chip, ContactButtons, Icon } from './ui';

export const statusOf = (r, settings) => {
    if (r.status === 'Cancelled') return 'cancelled';
    if (r.status === 'Returned') return owed(r) > 0 ? 'owed' : 'returned';
    return isOverdue(r, settings) ? 'late' : 'out';
};

const TONE = { out: 'green', late: 'red', returned: 'grey', owed: 'amber', cancelled: 'grey' };

export const StatusChip = ({ r }) => {
    const { t } = useI18n();
    const { settings } = useStore();
    const s = statusOf(r, settings);
    return <Chip tone={TONE[s]}>{t(`rstatus.${s}`)}</Chip>;
};

export const lateText = (r, t) => {
    const h = hoursLate(r);
    if (h < 24) return t('late.hours', { n: Math.max(1, Math.floor(h)) });
    return t('late.days', { n: Math.floor(h / 24) });
};

// One contract as a card. `mode`: 'late' | 'due' | 'owed' | 'list'
export const RentalCard = ({ r, mode = 'list', onReturn }) => {
    const { t, lang } = useI18n();
    const { carById, customerById, settings } = useStore();
    const { navigate } = useRouter();
    const car = carById[r.car_id];
    const cust = customerById[r.customer_id];
    const late = isOverdue(r, settings);
    const open = () => navigate(`/rentals/${r.id}`);
    const waText = mode === 'owed' ? waOwed(r, car, cust) : r.status === 'Active' ? waReminder(r, car, cust, late) : undefined;

    return (
        <div className={`card rental-card ${late ? 'is-late' : ''}`}>
            <button type="button" className="card-hit" onClick={open}>
                <div className="rc-top">
                    <div className="rc-car">{carName(car) || t('car.unknown')}{car?.color ? <span className="muted"> · {car.color}</span> : null}</div>
                    {mode === 'list' && <StatusChip r={r} />}
                    {r.contract_no != null && mode !== 'list' && <span className="muted small">#{r.contract_no}</span>}
                </div>
                <div className="rc-who">{cust?.name || t('cust.unknown')}</div>
                {r.status === 'Active' && (late
                    ? <div className="rc-due late">{t('late.wasDue', { date: fmtDay(r.end_date, lang), time: hhmm(r.pickup_time) })} · {lateText(r, t)}</div>
                    : <div className="rc-due">{t('due.back', { date: fmtDay(r.end_date, lang), time: hhmm(r.pickup_time) })}</div>)}
                {r.status !== 'Active' && (
                    <div className="rc-due muted">{fmtDay(r.start_date, lang)} → {fmtDay(r.end_date, lang)}</div>
                )}
                <div className="rc-money">
                    {money(grandTotal(r), lang)}
                    {owed(r) > 0 ? <span className="owed"> · {t('money.owed')} {money(owed(r), lang)}</span>
                        : r.status !== 'Cancelled' && paid(r) > 0 ? <span> · {t('money.paid')}</span> : null}
                </div>
            </button>
            {mode !== 'list' && (
                <div className="acts">
                    <ContactButtons phone={cust?.phone} waText={waText} />
                    {onReturn && r.status === 'Active' && (
                        <button type="button" className="btn btn-default" onClick={() => onReturn(r)}><Icon name="key" size={18} />{t('act.return')}</button>
                    )}
                </div>
            )}
        </div>
    );
};

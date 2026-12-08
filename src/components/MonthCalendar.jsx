import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { names, fmtMonth, monthKey, shiftMonth, daysInMonth, parseISODate, todayISO } from '../lib/format';
import { Icon } from './ui';

// Month grid: tap a first day (pickup) then a second day (return).
// busy: { 'YYYY-MM-DD': 'rented' | 'booked' }
export const MonthCalendar = ({ start, end, onChange, busy = {} }) => {
    const { lang } = useI18n();
    const [month, setMonth] = useState(monthKey(start || todayISO()));
    const [picking, setPicking] = useState('start');
    const today = todayISO();

    const cells = useMemo(() => {
        const first = parseISODate(`${month}-01`);
        const lead = first.getDay();
        const out = Array.from({ length: lead }, () => null);
        for (let d = 1; d <= daysInMonth(month); d++) out.push(`${month}-${String(d).padStart(2, '0')}`);
        return out;
    }, [month]);

    const tap = (iso) => {
        if (picking === 'start' || !start || iso < start) {
            onChange(iso, iso > end || !end ? iso : end);
            setPicking('end');
        } else {
            onChange(start, iso);
            setPicking('start');
        }
    };

    const dn = names(lang).dshort;
    return (
        <div className="cal">
            <div className="cal-head">
                <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="previous"><Icon name={lang === 'ar' ? 'next' : 'back'} /></button>
                <b>{fmtMonth(month, lang)}</b>
                <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="next"><Icon name={lang === 'ar' ? 'back' : 'next'} /></button>
            </div>
            <div className="cal-grid">
                {dn.map((d) => <span key={d} className="cal-dn">{lang === 'ar' ? d.slice(0, 3) : d.slice(0, 2)}</span>)}
                {cells.map((iso, i) => {
                    if (!iso) return <span key={`e${i}`} />;
                    const inRange = start && end && iso >= start && iso <= end;
                    const edge = iso === start || iso === end;
                    const cls = [busy[iso] || '', inRange ? 'range' : '', edge ? 'edge' : '', iso === today ? 'today' : '', iso < today ? 'past' : ''].join(' ');
                    return <button type="button" key={iso} className={`cal-day ${cls}`} onClick={() => tap(iso)}>{Number(iso.slice(8))}</button>;
                })}
            </div>
        </div>
    );
};

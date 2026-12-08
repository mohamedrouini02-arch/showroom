import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { useRouter } from '../lib/router';
import { Page } from '../components/Layout';
import { Chip, Icon, Segmented } from '../components/ui';
import { fmtMonth, money, monthKey, names, num, shiftMonth, todayISO } from '../lib/format';
import { carName } from '../lib/rental';
import { carLifetime, monthSeries, monthStats } from '../lib/stats';

export default function Stats() {
    const { t, lang } = useI18n();
    const { cars, ledger, expenses } = useStore();
    const { navigate } = useRouter();
    const current = monthKey(todayISO());
    const [month, setMonth] = useState(current);
    const [view, setView] = useState('month');
    const [sort, setSort] = useState('earned');

    const fleet = useMemo(() => cars.filter((c) => c.status !== 'Sold' || ledger.some((d) => d.car === c.id && d.day.startsWith(month))), [cars, ledger, month]);
    const m = useMemo(() => monthStats(month, fleet, ledger, expenses), [month, fleet, ledger, expenses]);
    const prev = useMemo(() => monthStats(shiftMonth(month, -1), fleet, ledger, expenses), [month, fleet, ledger, expenses]);
    const series = useMemo(() => monthSeries(month, 6, cars, ledger, expenses), [month, cars, ledger, expenses]);
    const lifetime = useMemo(() => cars.map((c) => ({ car: c, ...carLifetime(c, ledger, expenses) })).sort((a, b) => b.avgProfit - a.avgProfit), [cars, ledger, expenses]);
    const max = Math.max(1, ...series.map((s) => s.earned));
    const change = prev.earned ? (m.earned - prev.earned) / prev.earned : null;
    const perCar = [...m.perCar].sort((a, b) => b[sort] - a[sort]);
    const hasCosts = expenses.length > 0;

    return (
        <Page title={t('nav.stats')}
            actions={view === 'month' && (
                <div className="month-switch">
                    <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="previous"><Icon name={lang === 'ar' ? 'next' : 'back'} /></button>
                    <b>{fmtMonth(month, lang)}</b>
                    <button type="button" className="icon-btn" disabled={month >= current} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="next"><Icon name={lang === 'ar' ? 'back' : 'next'} /></button>
                </div>
            )}>
            <Segmented value={view} onChange={setView} options={[{ value: 'month', label: t('stats.byMonth') }, { value: 'cars', label: t('stats.perCarAll') }]} />

            {view === 'month' && (
                <>
                    <div className="hero-num">
                        <small>{t('stats.earnedIn', { m: fmtMonth(month, lang) })}{month === current ? ` · ${t('stats.soFar')}` : ''}</small>
                        <div className="row-between">
                            <b>{money(m.earned, lang)}</b>
                            {change != null && month !== current && <Chip tone={change >= 0 ? 'green' : 'red'}>{change >= 0 ? '+' : '−'}{Math.abs(Math.round(change * 100))}% {t('stats.vsPrev')}</Chip>}
                        </div>
                    </div>
                    <div className="counts">
                        <div className="count"><b>{money(m.profit, lang).replace(/ (DA|دج)$/, '')}</b><span>{t('stats.profit')}{!hasCosts ? ` · ${t('stats.noCosts')}` : ''}</span></div>
                        <div className="count"><b>{m.days}</b><span>{t('stats.daysRented')}</span></div>
                        <div className="count"><b>{Math.round(m.busy * 100)}%</b><span>{t('stats.fleetBusy')}</span></div>
                    </div>
                    <div className="muted small">{t('stats.perDay', { v: money(m.perDay, lang) })} · {t('stats.spent', { v: money(m.spent, lang) })}</div>

                    <div className="bars" role="img" aria-label={t('stats.chart')}>
                        {series.map((s) => (
                            <button type="button" key={s.key} className={`bar ${s.key === month ? 'cur' : ''}`} onClick={() => setMonth(s.key)}>
                                <em>{num(Math.round(s.earned / 1000), lang)}k</em>
                                <span className="bar-col">
                                    <i style={{ height: `${(s.earned / max) * 100}%` }} />
                                    {s.spent > 0 && <i className="spent" style={{ height: `${(Math.min(s.spent, s.earned) / max) * 100}%` }} />}
                                </span>
                                <small>{names(lang).short[Number(s.key.slice(5)) - 1].slice(0, lang === 'ar' ? 6 : 3)}</small>
                            </button>
                        ))}
                    </div>
                    {hasCosts && <div className="cal-legend"><span className="lg earned" />{t('stats.earned')}<span className="lg spent" />{t('stats.spentLegend')}</div>}

                    <div className="sec">
                        <h2>{t('stats.byCar')}</h2>
                        <div className="filters inline">
                            {['earned', 'profit', 'days'].map((k) => <button type="button" key={k} className={`chip ${sort === k ? 'chip-green' : 'chip-grey'}`} onClick={() => setSort(k)}>{t(`stats.sort.${k}`)}</button>)}
                        </div>
                    </div>
                    {perCar.map((p) => (
                        <button type="button" key={p.car.id} className="crow" onClick={() => navigate(`/cars/${p.car.id}`)}>
                            <div className="row-between"><b>{carName(p.car)}{p.car.color ? <span className="muted"> · {p.car.color}</span> : null}</b><b>{money(p.earned, lang)}</b></div>
                            <div className="meter"><i className={p.busy < 0.2 ? 'low' : ''} style={{ width: `${Math.round(p.busy * 100)}%` }} /></div>
                            <small className="muted">
                                {t('stats.carLine', { d: p.days, a: p.avail, p: Math.round(p.busy * 100) })}
                                {p.days ? ` · ${t('stats.perDayShort', { v: num(p.perDay, lang) })}` : ''}
                                {p.spent ? ` · ${t('stats.spentShort', { v: num(p.spent, lang) })} · ${t('stats.profitShort', { v: num(p.profit, lang) })}` : ''}
                            </small>
                        </button>
                    ))}
                </>
            )}

            {view === 'cars' && (
                <>
                    <p className="muted small">{t('stats.lifetimeHint')}</p>
                    {lifetime.filter((l) => l.car.status !== 'Sold' || l.earned).map((l) => (
                        <button type="button" key={l.car.id} className="card life" onClick={() => navigate(`/cars/${l.car.id}`)}>
                            <div className="row-between"><b>{carName(l.car)} {l.car.year || ''}</b><span className="muted small">{t('stats.monthsN', { n: l.months })}</span></div>
                            <div className="life-grid">
                                <div><small>{t('stats.avgEarned')}</small><b>{money(l.avgEarned, lang)}</b></div>
                                <div><small>{t('stats.avgProfit')}</small><b>{money(l.avgProfit, lang)}</b></div>
                                <div><small>{t('stats.totalEarned')}</small><b>{money(l.earned, lang)}</b></div>
                                <div><small>{t('stats.totalSpent')}</small><b>{money(l.spent, lang)}</b></div>
                            </div>
                            <small className="muted">{t('stats.daysTotal', { n: l.days })}</small>
                        </button>
                    ))}
                </>
            )}
        </Page>
    );
}

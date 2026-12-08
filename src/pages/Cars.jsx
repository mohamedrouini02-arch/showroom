import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { useRouter } from '../lib/router';
import { Page } from '../components/Layout';
import { Button, Chip, Empty } from '../components/ui';
import { fmtDay, money, num, todayISO, monthKey } from '../lib/format';
import { carName, carState } from '../lib/rental';
import { monthStats } from '../lib/stats';

const TONE = { in: 'green', out: 'amber', late: 'red', gone: 'grey' };

export default function Cars() {
    const { t, lang } = useI18n();
    const { cars, rentals, settings, ledger, expenses, customerById } = useStore();
    const { navigate } = useRouter();
    const [showGone, setShowGone] = useState(false);
    const month = monthKey(todayISO());

    const rows = useMemo(() => {
        const ms = monthStats(month, cars, ledger, expenses);
        return cars.map((c) => ({ car: c, ...carState(c, rentals, settings), m: ms.perCar.find((p) => p.car.id === c.id) }))
            .filter((x) => showGone || x.state !== 'gone')
            .sort((a, b) => (b.m?.earned || 0) - (a.m?.earned || 0));
    }, [cars, rentals, settings, ledger, expenses, month, showGone]);

    return (
        <Page title={t('nav.cars')} actions={<Button variant="primary" small icon="plus" onClick={() => navigate('/cars/new')}>{t('car.add')}</Button>}>
            <div className="car-list">
                {rows.map(({ car, state, rental, m }) => (
                    <button type="button" key={car.id} className="card car-row" onClick={() => navigate(`/cars/${car.id}`)}>
                        <div className="car-thumb">{car.photos?.[0] ? <img src={car.photos[0]} alt="" loading="lazy" /> : <span>{(car.model || car.make || '?').slice(0, 1)}</span>}</div>
                        <div className="grow">
                            <div className="rc-top">
                                <b>{carName(car)} {car.year || ''}</b>
                                <Chip tone={TONE[state]}>{t(`cstate.${state}`)}</Chip>
                            </div>
                            <small className="muted">{[car.color, car.plate, `${num(car.mileage, lang)} ${t('unit.km')}`].filter(Boolean).join(' · ')}</small>
                            {rental && <small className="muted block">{customerById[rental.customer_id]?.name} · {t('due.backShort', { date: fmtDay(rental.end_date, lang), time: '' }).trim()}</small>}
                            <div className="meter"><i style={{ width: `${Math.round((m?.busy || 0) * 100)}%` }} /></div>
                            <small className="muted">{t('car.thisMonth', { v: money(m?.earned || 0, lang), d: m?.days || 0, p: Math.round((m?.busy || 0) * 100) })}</small>
                        </div>
                    </button>
                ))}
            </div>
            {!rows.length && <Empty>{t('cars.empty')}</Empty>}
            {cars.some((c) => c.status === 'Sold') && (
                <button type="button" className="link center" onClick={() => setShowGone(!showGone)}>{showGone ? t('car.hideGone') : t('car.showGone')}</button>
            )}
        </Page>
    );
}

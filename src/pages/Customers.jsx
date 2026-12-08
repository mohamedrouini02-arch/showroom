import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { useRouter } from '../lib/router';
import { Page } from '../components/Layout';
import { Button, Chip, ContactButtons, Empty, Icon } from '../components/ui';
import { customerMatches } from '../components/CustomerPicker';
import { fmtDay, fmtPhone, money } from '../lib/format';
import { grandTotal, owed } from '../lib/rental';

const nameKey = (n) => (n || '').toLowerCase().replace(/[^a-z؀-ۿ ]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
const phoneKey = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 && !/^(\d)\1+$/.test(d.slice(-9)) ? d.slice(-9) : null; };

// Same phone, or the same words in the name in another order ("Walid Bounani" / "BOUNANI WALID").
export const findDuplicates = (customers) => {
    const groups = new Map();
    for (const c of customers) {
        for (const k of [phoneKey(c.phone) && `p:${phoneKey(c.phone)}`, nameKey(c.name) && `n:${nameKey(c.name)}`].filter(Boolean)) {
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(c);
        }
    }
    const seen = new Set();
    const out = [];
    for (const list of groups.values()) {
        if (list.length < 2) continue;
        const sig = list.map((c) => c.id).sort().join();
        if (seen.has(sig)) continue;
        seen.add(sig);
        out.push(list);
    }
    return out;
};

export default function Customers() {
    const { t, lang } = useI18n();
    const { customers, rentals } = useStore();
    const { navigate } = useRouter();
    const [q, setQ] = useState('');
    const [sort, setSort] = useState('recent');

    const info = useMemo(() => {
        const m = {};
        for (const r of rentals) {
            if (r.status === 'Cancelled') continue;
            const x = m[r.customer_id] || (m[r.customer_id] = { n: 0, spent: 0, owed: 0, last: '' });
            x.n += 1; x.spent += grandTotal(r); x.owed += owed(r);
            if (r.start_date > x.last) x.last = r.start_date;
        }
        return m;
    }, [rentals]);

    const dups = useMemo(() => findDuplicates(customers), [customers]);
    const list = customers.filter((c) => customerMatches(c, q)).sort((a, b) => {
        const A = info[a.id] || {}; const B = info[b.id] || {};
        if (sort === 'best') return (B.spent || 0) - (A.spent || 0);
        if (sort === 'owed') return (B.owed || 0) - (A.owed || 0);
        return (B.last || b.created_at || '').localeCompare(A.last || a.created_at || '');
    });

    return (
        <Page title={t('nav.customers')} subtitle={t('cust.count', { n: customers.length })}
            actions={<Button variant="primary" small icon="plus" onClick={() => navigate('/customers/new')}>{t('cust.add')}</Button>}>
            <div className="search">
                <Icon name="search" size={18} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cust.searchHint')} />
            </div>
            <div className="filters">
                {['recent', 'best', 'owed'].map((s) => <button type="button" key={s} className={`chip ${sort === s ? 'chip-green' : 'chip-grey'}`} onClick={() => setSort(s)}>{t(`cust.sort.${s}`)}</button>)}
            </div>
            {dups.length > 0 && !q && (
                <button type="button" className="card alert-row" onClick={() => navigate(`/customers/${dups[0][0].id}?merge=1`)}>
                    <Icon name="merge" size={18} /><b>{t('cust.dupTitle', { n: dups.length })}</b><span>{dups[0].map((c) => c.name).join(' / ')}</span>
                </button>
            )}
            {list.slice(0, 200).map((c) => {
                const x = info[c.id] || {};
                return (
                    <div key={c.id} className="card row-card">
                        <button type="button" className="card-hit row" onClick={() => navigate(`/customers/${c.id}`)}>
                            <span className="avatar">{(c.name || '?').trim().slice(0, 1).toUpperCase()}</span>
                            <span className="grow">
                                <b>{c.name || t('cust.unknown')} {c.blacklisted && <Chip tone="red">{t('cust.blacklisted')}</Chip>}</b>
                                <small>{fmtPhone(c.phone) || t('cust.noPhone')} · {t('cust.rentalsN', { n: x.n || 0 })}{x.last ? ` · ${fmtDay(x.last, lang, { weekday: false })}` : ''}</small>
                                {x.owed > 0 && <small className="owed">{t('money.owed')} {money(x.owed, lang)}</small>}
                            </span>
                        </button>
                        <ContactButtons compact phone={c.phone} />
                    </div>
                );
            })}
            {!list.length && <Empty>{t('cust.none')}</Empty>}
        </Page>
    );
}

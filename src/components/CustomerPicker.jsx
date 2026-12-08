import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { fmtPhone } from '../lib/format';
import { Chip, Field, Icon, Input } from './ui';

export const customerMatches = (c, q) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    const digits = s.replace(/\D/g, '');
    return (c.name || '').toLowerCase().includes(s)
        || (digits.length >= 3 && String(c.phone || '').replace(/\D/g, '').includes(digits))
        || (c.national_id || '').toLowerCase().includes(s);
};

// Pick an existing customer or type a new one. Value: { id|null, name, phone, national_id, address }
export const CustomerPicker = ({ value, onChange, full = true }) => {
    const { t } = useI18n();
    const { customers, rentals } = useStore();
    const [q, setQ] = useState('');
    const [searching, setSearching] = useState(!value.id && !value.name);
    // A customer filled in from outside (booking, edit) shows the form, not the search.
    useEffect(() => { if (value.id) setSearching(false); }, [value.id]);

    const counts = useMemo(() => {
        const m = {};
        for (const r of rentals) if (r.status !== 'Cancelled') m[r.customer_id] = (m[r.customer_id] || 0) + 1;
        return m;
    }, [rentals]);

    const results = useMemo(() => (q.trim().length < 2 ? [] : customers.filter((c) => customerMatches(c, q)).slice(0, 6)), [customers, q]);
    const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
    const pick = (c) => {
        onChange({ id: c.id, name: c.name || '', phone: c.phone || '', national_id: c.national_id || '', address: c.address || '', blacklisted: c.blacklisted });
        setSearching(false);
        setQ('');
    };

    if (searching) {
        return (
            <div className="picker">
                <div className="search">
                    <Icon name="search" size={18} />
                    <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cust.searchHint')} />
                </div>
                {results.map((c) => (
                    <button type="button" key={c.id} className="pick-row" onClick={() => pick(c)}>
                        <span><b>{c.name}</b><small>{fmtPhone(c.phone)}{c.national_id ? ` · ${c.national_id}` : ''}</small></span>
                        {c.blacklisted ? <Chip tone="red">{t('cust.blacklisted')}</Chip> : counts[c.id] ? <Chip tone="green">{t('cust.rentalsN', { n: counts[c.id] })}</Chip> : null}
                    </button>
                ))}
                <button type="button" className="pick-row new" onClick={() => {
                    const digits = q.replace(/\D/g, '');
                    onChange({ id: null, name: digits.length >= 6 ? '' : q.trim(), phone: digits.length >= 6 ? q.trim() : '', national_id: '', address: '' });
                    setSearching(false);
                }}>
                    <Icon name="plus" size={18} /><span><b>{t('cust.new')}</b>{q.trim() && <small>“{q.trim()}”</small>}</span>
                </button>
            </div>
        );
    }

    return (
        <div className="picker">
            <div className="picker-head">
                {value.id ? <Chip tone="green">{t('cust.existing')}{counts[value.id] ? ` · ${t('cust.rentalsN', { n: counts[value.id] })}` : ''}</Chip> : <Chip tone="grey">{t('cust.newOne')}</Chip>}
                {value.blacklisted && <Chip tone="red">{t('cust.blacklisted')}</Chip>}
                <button type="button" className="link" onClick={() => setSearching(true)}>{t('act.change')}</button>
            </div>
            <div className="two">
                <Field label={t('cust.name')}><Input value={value.name} onChange={set('name')} required /></Field>
                <Field label={t('cust.phone')}><Input type="tel" inputMode="tel" value={value.phone} onChange={set('phone')} placeholder="0550 00 00 00" /></Field>
            </div>
            {full && (
                <div className="two">
                    <Field label={t('cust.idNo')}><Input value={value.national_id} onChange={set('national_id')} /></Field>
                    <Field label={t('cust.address')}><Input value={value.address} onChange={set('address')} /></Field>
                </div>
            )}
        </div>
    );
};

export const emptyCustomer = { id: null, name: '', phone: '', national_id: '', address: '' };

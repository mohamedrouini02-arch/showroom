import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, must } from '../lib/store';
import { useRouter } from '../lib/router';
import { supabase } from '../lib/supabase';
import { Page, useToast } from '../components/Layout';
import { Button, Confirm, ContactButtons, Empty, Field, Input, Sheet, TextArea, Chip } from '../components/ui';
import { RentalCard } from '../components/RentalCard';
import { openIdPhoto, uploadIdPhoto } from '../components/PhotoUpload';
import { fmtPhone, money } from '../lib/format';
import { grandTotal, owed } from '../lib/rental';
import { findDuplicates } from './Customers';

const EMPTY = { name: '', phone: '', email: '', address: '', national_id: '', id_photo_url: '', notes: '', blacklisted: false };

export default function CustomerDetail({ id }) {
    const { t, lang } = useI18n();
    const { customers, rentals, bookings, refresh, loading } = useStore();
    const { navigate, query } = useRouter();
    const toast = useToast();
    const isNew = id === 'new';
    const c = isNew ? null : customers.find((x) => x.id === id);
    const [f, setF] = useState(EMPTY);
    const [dirty, setDirty] = useState(false);
    const [busy, setBusy] = useState(false);
    const [idUrl, setIdUrl] = useState(null);
    const [mergeOpen, setMergeOpen] = useState(query.get('merge') === '1');
    const [mergeTarget, setMergeTarget] = useState(null);
    const [mq, setMq] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(false);

    useEffect(() => {
        if (c && !dirty) setF({ ...EMPTY, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v ?? ''])), blacklisted: !!c.blacklisted });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [c]);

    const mine = useMemo(() => rentals.filter((r) => r.customer_id === id).sort((a, b) => b.start_date.localeCompare(a.start_date)), [rentals, id]);
    const spent = mine.filter((r) => r.status !== 'Cancelled').reduce((s, r) => s + grandTotal(r), 0);
    const due = mine.reduce((s, r) => s + owed(r), 0);
    const dupGroup = useMemo(() => (c ? findDuplicates(customers).find((g) => g.some((x) => x.id === c.id)) : null), [customers, c]);

    if (!isNew && !c) return <Page back="/customers" title={loading ? '…' : t('cust.notFound')}>{!loading && <Empty>{t('cust.notFound')}</Empty>}</Page>;

    const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setDirty(true); };

    const save = async () => {
        setBusy(true);
        try {
            const body = { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() || null, address: f.address.trim() || null, national_id: f.national_id.trim() || null, id_photo_url: f.id_photo_url || null, notes: f.notes.trim() || null, blacklisted: !!f.blacklisted };
            if (isNew) {
                const row = await must(supabase.from('customers').insert([body]).select().single());
                await refresh();
                navigate(`/customers/${row.id}`, { replace: true });
            } else {
                await must(supabase.from('customers').update(body).eq('id', c.id));
                await refresh();
                setDirty(false);
            }
            toast(t('toast.saved'));
        } catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); }
    };

    const onIdFile = async (file) => {
        if (!file) return;
        setBusy(true);
        try {
            const path = await uploadIdPhoto(c?.id, file);
            setF((x) => ({ ...x, id_photo_url: path }));
            setDirty(true);
            toast(t('cust.idUploaded'));
        } catch (e) { console.error(e); toast(t('toast.uploadError'), 'error'); }
        finally { setBusy(false); }
    };

    const showId = async () => {
        try { setIdUrl(await openIdPhoto(f.id_photo_url)); }
        catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
    };

    // Move every rental and booking of this customer to `target`, then remove this duplicate.
    const merge = async () => {
        setBusy(true);
        try {
            await must(supabase.from('rentals').update({ customer_id: mergeTarget.id }).eq('customer_id', c.id));
            await must(supabase.from('rental_appointments').update({ customer_id: mergeTarget.id }).eq('customer_id', c.id));
            const fill = {};
            for (const k of ['phone', 'national_id', 'address', 'email', 'id_photo_url']) if (!mergeTarget[k] && c[k]) fill[k] = c[k];
            if (c.notes) fill.notes = [mergeTarget.notes, c.notes].filter(Boolean).join('\n');
            if (Object.keys(fill).length) await must(supabase.from('customers').update(fill).eq('id', mergeTarget.id));
            await must(supabase.from('customers').delete().eq('id', c.id));
            await refresh();
            toast(t('cust.merged'));
            navigate(`/customers/${mergeTarget.id}`, { replace: true });
        } catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); setMergeTarget(null); }
    };

    const candidates = customers.filter((x) => x.id !== id && (mq.trim().length >= 2
        ? (x.name || '').toLowerCase().includes(mq.toLowerCase()) || String(x.phone || '').includes(mq.replace(/\D/g, '') || '¤')
        : dupGroup?.some((d) => d.id === x.id))).slice(0, 8);

    return (
        <Page back="/customers" title={isNew ? t('cust.add') : c.name || t('cust.unknown')} subtitle={c ? fmtPhone(c.phone) : null}
            actions={!isNew ? <Button small variant="primary" icon="key" onClick={() => navigate('/rentals/new')}>{t('act.newContract')}</Button> : null}>
            <div className="detail-grid">
                <section>
                    {!isNew && (
                        <>
                            <div className="acts"><ContactButtons phone={c.phone} /></div>
                            <div className="stat-cards">
                                <div className="stat"><small>{t('cust.rentals')}</small><b>{mine.filter((r) => r.status !== 'Cancelled').length}</b></div>
                                <div className="stat"><small>{t('cust.spent')}</small><b>{money(spent, lang)}</b></div>
                                <div className="stat"><small>{t('money.owed')}</small><b className={due ? 'owed' : ''}>{money(due, lang)}</b></div>
                            </div>
                            {dupGroup && <p className="warn">{t('cust.maybeDup', { names: dupGroup.filter((x) => x.id !== c.id).map((x) => x.name).join(', ') })} <button type="button" className="link" onClick={() => setMergeOpen(true)}>{t('act.merge')}</button></p>}
                        </>
                    )}
                    <div className="two">
                        <Field label={t('cust.name')}><Input value={f.name} onChange={set('name')} /></Field>
                        <Field label={t('cust.phone')}><Input type="tel" value={f.phone} onChange={set('phone')} /></Field>
                    </div>
                    <div className="two">
                        <Field label={t('cust.idNo')}><Input value={f.national_id} onChange={set('national_id')} /></Field>
                        <Field label={t('cust.address')}><Input value={f.address} onChange={set('address')} /></Field>
                    </div>
                    <Field label={t('cust.idPhoto')}>
                        <div className="acts">
                            {f.id_photo_url && <Button icon="id" onClick={showId}>{t('cust.seeId')}</Button>}
                            <label className="btn btn-default"><input type="file" accept="image/*" hidden onChange={(e) => onIdFile(e.target.files?.[0])} />{f.id_photo_url ? t('cust.replaceId') : t('cust.uploadId')}</label>
                        </div>
                    </Field>
                    <Field label={t('form.notes')}><TextArea value={f.notes} onChange={set('notes')} /></Field>
                    <label className="check">
                        <input type="checkbox" checked={!!f.blacklisted} onChange={(e) => { setF((x) => ({ ...x, blacklisted: e.target.checked })); setDirty(true); }} />
                        <span>{t('cust.blacklistLabel')}</span>
                    </label>
                    <div className="form-actions">
                        <Button variant="primary" className="wide" disabled={busy || !f.name.trim() || (!dirty && !isNew)} onClick={save}>{isNew ? t('cust.add') : t('act.save')}</Button>
                    </div>
                </section>
                {!isNew && (
                    <section>
                        <div className="sec"><h2>{t('cust.history')}</h2></div>
                        {mine.map((r) => <RentalCard key={r.id} r={r} />)}
                        {!mine.length && <p className="muted small">{t('cust.noRentals')}</p>}
                        {bookings.some((b) => b.customer_id === id && b.status === 'Scheduled') && <Chip tone="green">{t('cust.hasBooking')}</Chip>}
                        <div className="danger-zone">
                            <Button icon="merge" onClick={() => setMergeOpen(true)}>{t('act.merge')}</Button>
                            {!mine.length && <Button variant="ghost-danger" icon="trash" onClick={() => setConfirmDelete(true)}>{t('act.delete')}</Button>}
                        </div>
                    </section>
                )}
            </div>

            <Sheet open={!!idUrl} title={t('cust.idPhoto')} onClose={() => setIdUrl(null)}>
                {idUrl && <img src={idUrl} alt="" className="id-img" />}
            </Sheet>

            <Sheet open={mergeOpen && !mergeTarget} title={t('merge.title')} onClose={() => setMergeOpen(false)}>
                <p className="muted">{t('merge.text', { name: c?.name || '' })}</p>
                <Input value={mq} onChange={(e) => setMq(e.target.value)} placeholder={t('cust.searchHint')} />
                {candidates.map((x) => (
                    <button type="button" key={x.id} className="pick-row" onClick={() => setMergeTarget(x)}>
                        <span><b>{x.name}</b><small>{fmtPhone(x.phone)}</small></span>
                        <Chip tone="green">{t('cust.rentalsN', { n: rentals.filter((r) => r.customer_id === x.id).length })}</Chip>
                    </button>
                ))}
            </Sheet>
            <Confirm open={!!mergeTarget} title={t('merge.title')} tone="primary"
                text={mergeTarget ? t('merge.confirm', { from: c?.name || '', to: mergeTarget.name, n: mine.length }) : ''}
                confirmLabel={t('act.merge')} busy={busy} onClose={() => setMergeTarget(null)} onConfirm={merge} />
            <Confirm open={confirmDelete} title={t('act.delete')} text={t('cust.deleteText')} confirmLabel={t('act.delete')} busy={busy}
                onClose={() => setConfirmDelete(false)} onConfirm={async () => { setBusy(true); try { await must(supabase.from('customers').delete().eq('id', c.id)); await refresh(); navigate('/customers', { replace: true }); } catch (e) { console.error(e); toast(t('toast.error'), 'error'); setBusy(false); } }} />
        </Page>
    );
}

import { useEffect, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore, must } from '../lib/store';
import { supabase } from '../lib/supabase';
import { Page, useToast } from '../components/Layout';
import { Button, Field, Input } from '../components/ui';
import { DEFAULT_SETTINGS } from '../lib/rental';
import { money } from '../lib/format';

const KEYS = ['daily_rate', 'km_per_day', 'extra_km_price', 'fuel_bar_price', 'late_grace_hours'];

export default function Settings() {
    const { t, lang, setLang } = useI18n();
    const { settings, refresh } = useStore();
    const toast = useToast();
    const [f, setF] = useState(settings);
    const [busy, setBusy] = useState(false);
    useEffect(() => setF(settings), [settings]);

    const save = async () => {
        setBusy(true);
        try {
            const value = Object.fromEntries(KEYS.map((k) => [k, Number(f[k]) || DEFAULT_SETTINGS[k]]));
            await must(supabase.from('app_settings').upsert([{ key: 'rental', value, updated_at: new Date().toISOString() }]));
            await refresh();
            toast(t('toast.saved'));
        } catch (e) { console.error(e); toast(t('toast.error'), 'error'); }
        finally { setBusy(false); }
    };

    const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
    return (
        <Page back="/" title={t('nav.settings')}>
            <div className="narrow">
                <div className="sec"><h2>{t('set.language')}</h2></div>
                <div className="acts">
                    <Button variant={lang === 'en' ? 'primary' : 'default'} onClick={() => setLang('en')}>English</Button>
                    <Button variant={lang === 'ar' ? 'primary' : 'default'} onClick={() => setLang('ar')} className="ar-font">العربية</Button>
                </div>

                <div className="sec"><h2>{t('set.rules')}</h2></div>
                <div className="two">
                    <Field label={t('set.dailyRate')} hint={t('set.dailyRateHint')}><Input type="number" inputMode="numeric" value={f.daily_rate} onChange={set('daily_rate')} /></Field>
                    <Field label={t('set.kmPerDay')}><Input type="number" inputMode="numeric" value={f.km_per_day} onChange={set('km_per_day')} /></Field>
                </div>
                <div className="two">
                    <Field label={t('set.extraKm')}><Input type="number" inputMode="numeric" value={f.extra_km_price} onChange={set('extra_km_price')} /></Field>
                    <Field label={t('set.fuelBar')} hint={t('set.fuelBarHint', { v: money((Number(f.fuel_bar_price) || 0) * 8, lang) })}><Input type="number" inputMode="numeric" value={f.fuel_bar_price} onChange={set('fuel_bar_price')} /></Field>
                </div>
                <Field label={t('set.grace')} hint={t('set.graceHint')}><Input type="number" inputMode="numeric" value={f.late_grace_hours} onChange={set('late_grace_hours')} /></Field>
                <p className="muted small">{t('set.contractNote')}</p>
                <div className="form-actions"><Button variant="primary" className="wide" disabled={busy} onClick={save}>{t('act.save')}</Button></div>
            </div>
        </Page>
    );
}

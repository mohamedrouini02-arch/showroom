import { useState } from 'react';
import { useI18n } from '../lib/i18n';
import { OTHER, panelLabel } from '../lib/panels';
import { Button, CarDiagram, DamageList, Field, Input, Sheet } from './ui';

// Tap a panel → write what is wrong → it is added to the list.
// `base` = damages already on the car (shown red, not editable here); `value` = the list being edited.
export const DamageEditor = ({ value, onChange, base = [], label, size = 92, fresh = false }) => {
    const { t, lang } = useI18n();
    const [panel, setPanel] = useState(null);
    const [note, setNote] = useState('');

    const add = () => {
        onChange([...value, { panel, note: note.trim() }]);
        setPanel(null);
        setNote('');
    };

    return (
        <div className="dmg-editor">
            <CarDiagram damages={fresh ? base : [...base, ...value]} highlight={fresh ? value.map((d) => d.panel) : []} onPanel={(k) => setPanel(k)} size={size} />
            <div className="dmg-side">
                {label && <span className="field-label">{label}</span>}
                <DamageList damages={base} lang={lang} />
                <DamageList damages={value} lang={lang} tone={fresh ? 'amber' : 'red'} onRemove={(i) => onChange(value.filter((_, j) => j !== i))} />
                {!base.length && !value.length && <p className="muted small">{t('dmg.none')}</p>}
                <div className="dmg-other">
                    {OTHER.map((o) => (
                        <button type="button" key={o.key} className="chip chip-grey" onClick={() => setPanel(o.key)}>+ {o[lang] || o.en}</button>
                    ))}
                </div>
                <p className="field-hint">{t('dmg.tap')}</p>
            </div>
            <Sheet open={!!panel} title={panel ? panelLabel(panel, lang) : ''} onClose={() => setPanel(null)}
                footer={<><Button onClick={() => setPanel(null)}>{t('act.cancel')}</Button><Button variant="primary" onClick={add}>{t('act.add')}</Button></>}>
                <Field label={t('dmg.what')}>
                    <Input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('dmg.placeholder')}
                        onKeyDown={(e) => e.key === 'Enter' && add()} />
                </Field>
            </Sheet>
        </div>
    );
};

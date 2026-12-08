import { useEffect } from 'react';
import { useI18n } from '../lib/i18n';
import { telLink, waLink } from '../lib/format';
import { PANELS, panelLabel } from '../lib/panels';
import { FUEL_BARS } from '../lib/rental';

const PATHS = {
    today: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    rentals: '<path d="M7 3h10a1 1 0 0 1 1 1v17l-6-3-6 3V4a1 1 0 0 1 1-1z"/>',
    cars: '<path d="M5 17h14M6 17l1.5-6h9L18 17M8 11l1-3h6l1 3"/><circle cx="8" cy="17.5" r="1.6"/><circle cx="16" cy="17.5" r="1.6"/>',
    customers: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    stats: '<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7" rx="1"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L20 3M17 6l3 3M14.5 8.5l2 2"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    alert: '<path d="M12 3l9.5 17h-19L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    merge: '<path d="M6 3v6a6 6 0 0 0 6 6h6M15 12l3 3-3 3M6 21v-6"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L4 12l8-8 2.7 2.3z"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h3"/>',
};

export const Icon = ({ name, size = 20, className = '', strokeWidth = 1.8 }) => (
    <svg className={`ic ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: PATHS[name] || '' }} />
);

export const WhatsAppIcon = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 13.8c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.1.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 .9c.3.1.4.2.5.3.1.2.1.6-.1 1.2Z" />
    </svg>
);

// W monogram whose circle becomes a key head: the rental brand.
export const LogoMark = ({ size = 40, ink = 'var(--ink)', accent = 'var(--green)' }) => (
    <svg width={size} height={size * 0.706} viewBox="0 0 170 120" aria-label="Wahid Auto Rent">
        <circle cx="60" cy="60" r="52" fill="none" stroke={ink} strokeWidth="6" />
        <polyline points="32,40 45,80 60,52" fill="none" stroke={ink} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="60,52 75,80 88,40" fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M112 60 H162" stroke={ink} strokeWidth="9" strokeLinecap="round" />
        <path d="M140 60 V80 M155 60 V74" stroke={accent} strokeWidth="9" strokeLinecap="round" />
    </svg>
);

export const Button = ({ variant = 'default', icon, children, className = '', small, ...rest }) => (
    <button type="button" className={`btn btn-${variant} ${small ? 'btn-sm' : ''} ${className}`} {...rest}>
        {icon && <Icon name={icon} size={small ? 16 : 18} />}
        {children}
    </button>
);

export const Chip = ({ tone = 'grey', children }) => <span className={`chip chip-${tone}`}>{children}</span>;

export const Field = ({ label, hint, children, className = '' }) => (
    <label className={`field ${className}`}>
        <span className="field-label">{label}</span>
        {children}
        {hint && <span className="field-hint">{hint}</span>}
    </label>
);

export const Input = (props) => <input className="input" {...props} />;
export const TextArea = (props) => <textarea className="input textarea" rows={3} {...props} />;
export const Select = ({ options, ...rest }) => (
    <select className="input" {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
);

export const Segmented = ({ value, onChange, options }) => (
    <div className="seg" role="tablist">
        {options.map((o) => (
            <button type="button" key={o.value} role="tab" aria-selected={value === o.value}
                className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
                {o.label}{o.count != null && <span className="seg-n">{o.count}</span>}
            </button>
        ))}
    </div>
);

export const Sheet = ({ open, title, onClose, children, footer }) => {
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && onClose?.();
        document.addEventListener('keydown', onKey);
        document.body.classList.add('locked');
        return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('locked'); };
    }, [open, onClose]);
    if (!open) return null;
    return (
        <div className="sheet-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
            <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
                <div className="sheet-head">
                    <h3>{title}</h3>
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="close"><Icon name="close" /></button>
                </div>
                <div className="sheet-body">{children}</div>
                {footer && <div className="sheet-foot">{footer}</div>}
            </div>
        </div>
    );
};

// In-page confirmation (browser confirm() is unreliable in installed apps).
export const Confirm = ({ open, title, text, confirmLabel, tone = 'danger', onConfirm, onClose, busy }) => {
    const { t } = useI18n();
    return (
        <Sheet open={open} title={title} onClose={onClose}
            footer={<>
                <Button onClick={onClose}>{t('act.cancel')}</Button>
                <Button variant={tone} onClick={onConfirm} disabled={busy}>{confirmLabel}</Button>
            </>}>
            <p className="muted lead">{text}</p>
        </Sheet>
    );
};

export const ContactButtons = ({ phone, waText, compact }) => {
    const { t } = useI18n();
    const tel = telLink(phone);
    const wa = waLink(phone, waText);
    if (!tel) return <span className="chip chip-amber">{t('cust.noPhone')}</span>;
    if (compact) {
        return (
            <div className="contact-compact">
                <a className="icon-btn" href={tel} aria-label={t('act.call')}><Icon name="phone" size={18} /></a>
                <a className="icon-btn wa" href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp"><WhatsAppIcon /></a>
            </div>
        );
    }
    return (
        <>
            <a className="btn btn-default" href={tel}><Icon name="phone" size={18} />{t('act.call')}</a>
            <a className="btn btn-wa" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon />{t('act.whatsapp')}</a>
        </>
    );
};

export const FuelGauge = ({ value, onChange, readOnly, label }) => {
    const { t } = useI18n();
    const v = value == null ? null : Number(value);
    return (
        <div className="fuel">
            {label && <span className="field-label">{label}</span>}
            <div className="fuel-bars" dir="ltr" role={readOnly ? undefined : 'radiogroup'}>
                {Array.from({ length: FUEL_BARS }, (_, i) => (
                    <button type="button" key={i} disabled={readOnly} aria-label={`${i + 1}/${FUEL_BARS}`}
                        className={v != null && i < v ? 'f' : ''}
                        onClick={() => onChange?.(v === i + 1 ? i : i + 1)} />
                ))}
            </div>
            <div className="fuel-scale" dir="ltr"><span>E</span><b>{v == null ? t('fuel.unset') : `${v}/${FUEL_BARS}`}</b><span>F</span></div>
        </div>
    );
};

// Top view of the car; damaged panels are red. onPanel(key) when editable.
export const CarDiagram = ({ damages = [], onPanel, size = 120, highlight = [], paper }) => {
    const marked = new Set(damages.map((d) => d.panel));
    const fresh = new Set(highlight);
    return (
        <svg className={`car-diagram ${paper ? 'on-paper' : ''} ${onPanel ? 'editable' : ''}`} width={size} viewBox="0 0 520 1000">
            {PANELS.map((p) => {
                const cls = fresh.has(p.key) ? 'new' : marked.has(p.key) ? 'dmg' : '';
                return (
                    <rect key={p.key} className={`panel ${cls}`} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r}
                        onClick={onPanel ? () => onPanel(p.key) : undefined}>
                        <title>{p.en}</title>
                    </rect>
                );
            })}
            {paper && damages.map((d, i) => {
                const p = PANELS.find((x) => x.key === d.panel);
                if (!p) return null;
                return <text key={i} className="dmg-no" x={p.x + p.w / 2} y={p.y + p.h / 2 + 16} textAnchor="middle">{i + 1}</text>;
            })}
        </svg>
    );
};

export const DamageList = ({ damages, lang, onRemove, tone = 'red' }) => {
    if (!damages.length) return null;
    return (
        <div className="dmg-list">
            {damages.map((d, i) => (
                <span key={i} className={`chip chip-${tone}`}>
                    {panelLabel(d.panel, lang)}{d.note ? ` · ${d.note}` : ''}
                    {onRemove && <button type="button" onClick={() => onRemove(i)} aria-label="remove">×</button>}
                </span>
            ))}
        </div>
    );
};

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export const Loading = () => (
    <div className="loading"><LogoMark size={64} /></div>
);

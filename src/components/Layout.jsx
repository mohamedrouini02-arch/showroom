import { createContext, useCallback, useContext, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useRouter, Link } from '../lib/router';
import { Icon, LogoMark } from './ui';
import { fmtDay, todayISO } from '../lib/format';

const NAV = [
    { to: '/', key: 'today', icon: 'today' },
    { to: '/rentals', key: 'rentals', icon: 'rentals' },
    { to: '/cars', key: 'cars', icon: 'cars' },
    { to: '/customers', key: 'customers', icon: 'customers' },
    { to: '/stats', key: 'stats', icon: 'stats' },
];

const isActive = (to, path) => (to === '/' ? path === '/' : path.startsWith(to));

const LangToggle = () => {
    const { lang, setLang } = useI18n();
    return (
        <div className="lang" role="group" aria-label="Language">
            <button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
            <button type="button" className={`ar-font ${lang === 'ar' ? 'on' : ''}`} onClick={() => setLang('ar')}>ع</button>
        </div>
    );
};

export const Shell = ({ children }) => {
    const { t, lang } = useI18n();
    const { path } = useRouter();
    return (
        <div className="shell">
            <aside className="side">
                <div className="brand">
                    <LogoMark size={46} />
                    <div><b>{t('app.name')}</b><small>{t('app.place')}</small></div>
                </div>
                <nav>
                    {NAV.map((n) => (
                        <Link key={n.to} to={n.to} className={isActive(n.to, path) ? 'on' : ''}>
                            <Icon name={n.icon} />{t(`nav.${n.key}`)}
                        </Link>
                    ))}
                    <Link to="/settings" className={isActive('/settings', path) ? 'on' : ''}><Icon name="settings" />{t('nav.settings')}</Link>
                </nav>
                <div className="side-foot"><LangToggle /><span>{fmtDay(todayISO(), lang)}</span></div>
            </aside>
            <div className="main">{children}</div>
            <nav className="tabbar">
                {NAV.map((n) => (
                    <Link key={n.to} to={n.to} className={isActive(n.to, path) ? 'on' : ''}>
                        <Icon name={n.icon} size={22} />
                        <span>{t(`nav.${n.key}`)}</span>
                    </Link>
                ))}
            </nav>
        </div>
    );
};

// Page header. Top-level pages show the brand; inner pages show a back arrow.
export const Page = ({ title, subtitle, back, actions, children, brand }) => {
    const { navigate } = useRouter();
    const { lang } = useI18n();
    return (
        <div className="page">
            <header className="top">
                {back && (
                    <button type="button" className="icon-btn" aria-label="back"
                        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(back))}>
                        <Icon name={lang === 'ar' ? 'next' : 'back'} />
                    </button>
                )}
                {brand && <span className="top-mark"><LogoMark size={40} /></span>}
                <div className="top-title">
                    <h1>{title}</h1>
                    {subtitle && <small>{subtitle}</small>}
                </div>
                <div className="top-actions">
                    {actions}
                    {brand && <span className="mobile-only"><LangToggle /></span>}
                    {brand && <Link to="/settings" className="icon-btn mobile-only" aria-label="settings"><Icon name="settings" /></Link>}
                </div>
            </header>
            <div className="page-body">{children}</div>
        </div>
    );
};

const ToastContext = createContext(() => {});

export const ToastProvider = ({ children }) => {
    const [toast, setToast] = useState(null);
    const show = useCallback((text, tone = 'ok') => {
        setToast({ text, tone, id: Date.now() });
        setTimeout(() => setToast((cur) => (cur && Date.now() - cur.id > 3000 ? null : cur)), 3300);
    }, []);
    return (
        <ToastContext.Provider value={show}>
            {children}
            {toast && <div className={`toast toast-${toast.tone}`} role="status">{toast.text}</div>}
        </ToastContext.Provider>
    );
};

export const useToast = () => useContext(ToastContext);

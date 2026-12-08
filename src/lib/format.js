// Dates are kept as 'YYYY-MM-DD' strings for days and 'HH:MM' for times, like the database.

const pad = (n) => String(n).padStart(2, '0');

export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISODate(new Date());
export const nowHHMM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

export const parseISODate = (s) => {
    if (!s) return null;
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
};

export const addDays = (iso, n) => {
    const d = parseISODate(iso);
    d.setDate(d.getDate() + n);
    return toISODate(d);
};

export const diffDays = (fromISO, toISO) =>
    Math.round((parseISODate(toISO) - parseISODate(fromISO)) / 86400000);

// "2026-12-08" + "12:31" → Date
export const at = (iso, time) => {
    const d = parseISODate(iso);
    if (!d) return null;
    const [h, m] = (time || '10:00').slice(0, 5).split(':').map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
};

export const hhmm = (t) => (t ? t.slice(0, 5) : '');

export const monthKey = (iso) => iso.slice(0, 7);
export const daysInMonth = (key) => { const [y, m] = key.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const shiftMonth = (key, n) => {
    const [y, m] = key.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

const NAMES = {
    en: {
        months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
        short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        dshort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
    ar: {
        months: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
        short: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
        days: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
        dshort: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
    },
};

export const names = (lang) => NAMES[lang] || NAMES.en;

// "Tue 8 Dec" / "الثلاثاء 8 ديسمبر"
export const fmtDay = (iso, lang, { weekday = true, year = false } = {}) => {
    const d = parseISODate(iso);
    if (!d) return '';
    const n = names(lang);
    const wd = weekday ? (lang === 'ar' ? n.days : n.dshort)[d.getDay()] + ' ' : '';
    const mo = (lang === 'ar' ? n.months : n.short)[d.getMonth()];
    return `${wd}${d.getDate()} ${mo}${year ? ' ' + d.getFullYear() : ''}`;
};

export const fmtNumDate = (iso) => {
    const d = parseISODate(iso);
    return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : '';
};

export const fmtMonth = (key, lang) => {
    const [y, m] = key.split('-').map(Number);
    return `${names(lang).months[m - 1]} ${y}`;
};

export const fmtDateTime = (ts, lang) => {
    if (!ts) return '';
    const d = new Date(ts);
    return `${fmtDay(toISODate(d), lang)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const num = (n, lang) => {
    const v = Math.round(Number(n) || 0);
    const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'ar' ? '.' : ',');
    return (v < 0 ? '−' : '') + s;
};

export const money = (n, lang) => `${num(n, lang)} ${lang === 'ar' ? 'دج' : 'DA'}`;

// Algerian phone → WhatsApp / tel links. Returns null when the number is not usable.
export const cleanPhone = (phone) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 9) return null;
    if (digits.startsWith('213')) return digits;
    return '213' + digits.replace(/^0+/, '');
};
export const telLink = (phone) => (cleanPhone(phone) ? `tel:${String(phone).replace(/\s/g, '')}` : null);
export const waLink = (phone, text) => {
    const p = cleanPhone(phone);
    if (!p) return null;
    return `https://wa.me/${p}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};
export const fmtPhone = (phone) => {
    const d = String(phone || '').replace(/\D/g, '');
    if (d.length === 10) return `${d.slice(0, 4)} ${d.slice(4, 6)} ${d.slice(6, 8)} ${d.slice(8)}`;
    return phone || '';
};

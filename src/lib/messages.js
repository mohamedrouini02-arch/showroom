import { fmtDay, hhmm, money } from './format';
import { carName, owed } from './rental';

// WhatsApp texts go to customers, so they are written in Arabic whatever the app language is.
const first = (name) => (name || '').trim().split(/\s+/).slice(-1)[0] || '';

export const waReminder = (r, car, customer, late) => {
    const when = `${fmtDay(r.end_date, 'ar')} على ${hhmm(r.pickup_time) || '10:00'}`;
    const hi = `السلام عليكم ${first(customer?.name)}، معاك واحد أوتو للكراء.`;
    if (late) return `${hi}\nالسيارة ${carName(car)} كان لازم ترجع ${when}. راني نستنى فيك، وإذا حبيت تمدّد الكراء عيّطلنا. شكرا.`;
    return `${hi}\nنفكرك بلي السيارة ${carName(car)} لازم ترجع ${when}. شكرا.`;
};

export const waOwed = (r, car, customer) =>
    `السلام عليكم ${first(customer?.name)}، معاك واحد أوتو للكراء.\nباقي ${money(owed(r), 'ar')} على كراء السيارة ${carName(car)} (عقد رقم ${r.contract_no ?? ''}). شكرا.`;

export const waBooking = (b, car, customer) =>
    `السلام عليكم ${first(customer?.name)}، معاك واحد أوتو للكراء.\nنأكدلك الحجز${car ? ` تاع ${carName(car)}` : ''} نهار ${fmtDay(b.appointment_date, 'ar')}${b.appointment_time ? ` على ${hhmm(b.appointment_time)}` : ''}. مرحبا بيك.`;

import { useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { useRouter } from '../lib/router';
import { Button, CarDiagram, Icon, LogoMark, Empty } from '../components/ui';
import { fmtNumDate, fmtDateTime, hhmm, names, num, parseISODate, fmtPhone } from '../lib/format';
import { carName, rentDays, n0, paid, grandTotal, FUEL_BARS } from '../lib/rental';
import { normalizeDamages, panelLabel } from '../lib/panels';

const AGENCY = {
    name: 'واحد أوتو للكراء',
    latin: 'WAHID AUTO RENT',
    line: 'كراء السيارات · بازول، الطاهير، جيجل',
    phones: ['0557 06 04 78', '0781 66 32 01'],
};

const L = ({ children }) => <bdi dir="ltr" className="lat">{children}</bdi>;
const dayAr = (iso) => names('ar').days[parseISODate(iso).getDay()];
const graceAr = (h) => (Number(h) === 1 ? 'ساعة' : Number(h) === 2 ? 'ساعتين' : <><L>{h}</L> ساعات</>);
const gear = { Automatic: 'أوتوماتيك', Manual: 'يدوي' };
const fuelAr = { Petrol: 'بنزين', Diesel: 'مازوت', Hybrid: 'هجين', LPG: 'سيرغاز' };

const Gauge = ({ value }) => (
    <span className="gp" dir="ltr">{Array.from({ length: FUEL_BARS }, (_, i) => <span key={i} className={value != null && i < value ? 'f' : ''} />)}</span>
);

const Header = ({ r, small }) => (
    <div className="c-hd">
        <LogoMark size={small ? 70 : 92} ink="#151816" accent="#3F8F74" />
        <div>
            <h1>{small ? 'شروط الكراء' : AGENCY.name}{!small && <span>{AGENCY.latin}</span>}</h1>
            <p>{small ? <>عقد كراء رقم <L>{r.contract_no ?? ''}</L></> : <>{AGENCY.line} · {AGENCY.phones.map((p, i) => <span key={p}>{i ? ' · ' : ''}<L>{p}</L></span>)}</>}</p>
        </div>
        {!small && <div className="c-no">عقد كراء رقم<b><L>{r.contract_no ?? '—'}</L></b>{dayAr(r.start_date)} <L>{fmtNumDate(r.start_date)}</L></div>}
    </div>
);

const Kv = ({ k, children }) => <div className="kv"><span>{k}</span><b>{children}</b></div>;

const ContractCopy = ({ r, car, cust, settings, label }) => {
    const days = rentDays(r);
    const dmg = normalizeDamages(r.damages_out ?? car?.damages);
    const p = paid(r);
    const payText = p >= grandTotal(r) ? 'مدفوع' : p > 0 ? <>مدفوع منه <L>{num(p, 'ar')}</L> دج</> : 'غير مدفوع';
    const returned = r.status === 'Returned';
    return (
        <>
            <div className="paper">
                <div className="copy">{label}</div>
                <Header r={r} />
                <div className="ps"><h4>1. المستأجر</h4><div className="grid">
                    <Kv k="الاسم واللقب:">{cust?.name ? <bdi>{cust.name}</bdi> : <span className="fill" />}</Kv>
                    <Kv k="الهاتف:">{cust?.phone ? <L>{fmtPhone(cust.phone)}</L> : <span className="fill" />}</Kv>
                    <Kv k="رقم بطاقة التعريف / الرخصة:">{cust?.national_id ? <L>{cust.national_id}</L> : <span className="fill" />}</Kv>
                    <Kv k="العنوان:">{cust?.address ? <bdi>{cust.address}</bdi> : <span className="fill" />}</Kv>
                </div></div>
                <div className="ps"><h4>2. السيارة</h4><div className="grid">
                    <Kv k="النوع:"><L>{carName(car)} {car?.year || ''}</L></Kv>
                    <Kv k="اللون:"><bdi>{car?.color || ''}</bdi></Kv>
                    <Kv k="رقم التسجيل:">{car?.plate ? <L>{car.plate}</L> : <span className="fill" />}</Kv>
                    <Kv k="رقم الهيكل:">{car?.vin ? <L>{car.vin}</L> : <span className="fill" />}</Kv>
                    <Kv k="العلبة / الوقود:">{gear[car?.transmission] || car?.transmission || ''} · {fuelAr[car?.fuel] || car?.fuel || ''}</Kv>
                </div></div>
                <div className="ps"><h4>3. المدة والمبلغ</h4><div className="grid">
                    <Kv k="من:">{dayAr(r.start_date)} <L>{fmtNumDate(r.start_date)}</L> على <L>{hhmm(r.pickup_time)}</L></Kv>
                    <Kv k="إلى:">{dayAr(r.end_date)} <L>{fmtNumDate(r.end_date)}</L> على <L>{hhmm(r.pickup_time)}</L></Kv>
                    <Kv k="عدد الأيام:"><L>{days}</L></Kv>
                    <Kv k="السعر اليومي:"><L>{num(r.daily_rate, 'ar')}</L> دج</Kv>
                    <Kv k="المبلغ الإجمالي:"><L>{num(r.total_cost, 'ar')}</L> دج · {payText}</Kv>
                    <Kv k="الكيلومترات المسموحة:"><L>{num(days * settings.km_per_day, 'ar')}</L> كلم (<L>{settings.km_per_day}</L> كلم في اليوم)</Kv>
                </div></div>
                <div className="ps"><h4>4. حالة السيارة عند الخروج</h4>
                    <div className="insp">
                        <CarDiagram damages={dmg} paper size={128} />
                        <div className="insp-side">
                            <Kv k="عداد الكيلومترات عند الخروج:">{r.mileage_out != null ? <L>{num(r.mileage_out, 'en')} km</L> : <span className="fill" />}</Kv>
                            <div className="kv"><span>مستوى البنزين عند الخروج:</span><b>{r.fuel_out != null ? <L>{r.fuel_out}/8</L> : ''}</b><Gauge value={r.fuel_out} /></div>
                            <div className="dmg-title">الأضرار الموجودة قبل الكراء:</div>
                            {dmg.length ? dmg.map((d, i) => <div key={i}>({i + 1}) {panelLabel(d.panel, 'ar')}{d.note ? <>: <bdi>{d.note}</bdi></> : ''}</div>) : <div>لا توجد أضرار مسجّلة.</div>}
                            <div className="hint">أي ضرر غير مسجّل هنا يُعتبر جديدًا ويتحمّله المستأجر.</div>
                            <div className="ck"><span>العجلة الاحتياطية</span><span>الرافعة (كريك)</span><span>وثائق السيارة</span><span>المثلث العاكس</span></div>
                        </div>
                    </div>
                </div>
                <div className="ps"><h4>5. عند الإرجاع</h4><div className="grid">
                    <Kv k="التاريخ والساعة:">{returned ? <L>{fmtDateTime(r.returned_at, 'en')}</L> : <span className="fill" />}</Kv>
                    <Kv k="عداد الكيلومترات:">{returned && r.mileage_in != null ? <L>{num(r.mileage_in, 'en')} km</L> : <span className="fill" />}</Kv>
                    <div className="kv"><span>مستوى البنزين:</span>{returned && r.fuel_in != null ? <b><L>{r.fuel_in}/8</L></b> : null}<Gauge value={returned ? r.fuel_in : null} /></div>
                    <Kv k="أضرار جديدة:">{returned && normalizeDamages(r.damages_in).length ? normalizeDamages(r.damages_in).map((d) => panelLabel(d.panel, 'ar')).join('، ') : <span className="fill" />}</Kv>
                    {returned && grandTotal(r) !== n0(r.total_cost) && <Kv k="المبلغ النهائي:"><L>{num(grandTotal(r), 'ar')}</L> دج</Kv>}
                </div></div>
                <div className="sig sm"><div>تسليم السيارة — المستأجر<small>الاسم والإمضاء</small></div><div>استلام السيارة — الوكالة<small>الإمضاء والختم</small></div></div>
                <div className="c-foot"><span>عقد <L>{r.contract_no ?? ''}</L> · صفحة 1 من 2</span><L>{AGENCY.latin} · @wahidautokr</L></div>
            </div>

            <div className="paper">
                <div className="copy">{label}</div>
                <Header r={r} small />
                <ol className="rules">
                    <li>يسوق السيارة <b>المستأجر وحده</b> المذكور في هذا العقد، ولا يحقّ له إعارتها أو كراؤها لشخص آخر.</li>
                    <li>المسافة المسموحة <b><L>{settings.km_per_day}</L> كلم في اليوم</b>. كل كيلومتر زائد يُحسب بـ <b><L>{settings.extra_km_price}</L> دج</b>.</li>
                    <li>تُرجع السيارة <b>بنفس مستوى البنزين</b> الذي خرجت به. كل خانة ناقصة في مؤشر البنزين (من <L>8</L> خانات) تُحسب بـ <b><L>{num(settings.fuel_bar_price, 'ar')}</L> دج</b>.</li>
                    <li>كل <b>تأخير يتجاوز {graceAr(settings.late_grace_hours)}</b> عن ساعة الإرجاع المتفق عليها يُحسب يومًا كاملًا.</li>
                    <li>المستأجر مسؤول عن كل ضرر في هيكل السيارة <b>غير مسجّل</b> في مخطط الخروج (الصفحة 1).</li>
                    <li>الأعطال الميكانيكية الناتجة عن سوء الاستعمال يتحمّلها المستأجر.</li>
                    <li>المخالفات المرورية والغرامات والحوادث خلال مدة الكراء على مسؤولية المستأجر.</li>
                    <li>تحتفظ الوكالة بنسخة من بطاقة التعريف ورخصة السياقة طوال مدة الكراء.</li>
                    <li>تمديد مدة الكراء يكون بعد الاتصال بالوكالة وموافقتها، ويُحسب بنفس السعر اليومي.</li>
                </ol>
                <div className="declare">أقرّ أنا الموقّع أدناه أنني اطّلعت على حالة السيارة وعلى شروط هذا العقد ووافقت عليها، واستلمت نسخة منه.</div>
                <div className="sig"><div>المستأجر<small>الاسم والإمضاء</small></div><div>بصمة الإبهام الأيسر<small /></div><div>الوكالة<small>الختم والإمضاء</small></div></div>
                <div className="c-foot"><span>عقد <L>{r.contract_no ?? ''}</L> · صفحة 2 من 2</span><L>{AGENCY.phones.join(' · ')}</L></div>
            </div>
        </>
    );
};

export default function Contract({ id }) {
    const { t } = useI18n();
    const { rentals, carById, customerById, settings, loading } = useStore();
    const { navigate, query } = useRouter();
    const [copies, setCopies] = useState('both');
    const r = rentals.find((x) => x.id === id);
    if (!r) return <div className="print-page">{!loading && <Empty>{t('rent.notFound')}</Empty>}</div>;
    const car = carById[r.car_id];
    const cust = customerById[r.customer_id];
    const fresh = query.get('new') === '1';

    return (
        <div className="print-page">
            <div className="print-bar no-print">
                <button type="button" className="icon-btn" onClick={() => navigate(`/rentals/${r.id}`, { replace: fresh })} aria-label="back"><Icon name="close" /></button>
                <div className="grow">
                    <b>{t('rent.contractN', { n: r.contract_no ?? '' })}</b>
                    {fresh && <small>{t('print.created')}</small>}
                </div>
                <div className="seg small">
                    {['both', 'customer', 'agency'].map((c) => <button type="button" key={c} className={copies === c ? 'on' : ''} onClick={() => setCopies(c)}>{t(`print.${c}`)}</button>)}
                </div>
                <Button variant="primary" icon="print" onClick={() => window.print()}>{t('act.print')}</Button>
                {fresh && <Button onClick={() => navigate(`/rentals/${r.id}`, { replace: true })}>{t('act.done')}</Button>}
            </div>
            <div className="papers" dir="rtl">
                {copies !== 'agency' && <ContractCopy r={r} car={car} cust={cust} settings={settings} label="نسخة الزبون" />}
                {copies !== 'customer' && <ContractCopy r={r} car={car} cust={cust} settings={settings} label="نسخة الوكالة" />}
            </div>
        </div>
    );
}

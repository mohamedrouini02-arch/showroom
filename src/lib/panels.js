// Body panels of the top-view drawing. Keys match the export app's condition panels.
export const PANELS = [
    { key: 'pc_av', x: 70, y: 10, w: 380, h: 70, r: 34, en: 'Front bumper', ar: 'الصدّام الأمامي' },
    { key: 'capot', x: 95, y: 86, w: 330, h: 190, r: 26, en: 'Hood', ar: 'الكابو' },
    { key: 'aile_avg', x: 20, y: 90, w: 68, h: 200, r: 22, en: 'Front left wing', ar: 'الجناح الأمامي الأيسر' },
    { key: 'aile_avd', x: 432, y: 90, w: 68, h: 200, r: 22, en: 'Front right wing', ar: 'الجناح الأمامي الأيمن' },
    { key: 'toit', x: 120, y: 300, w: 280, h: 390, r: 30, en: 'Roof', ar: 'السقف' },
    { key: 'porte_avg', x: 20, y: 300, w: 88, h: 190, r: 18, en: 'Front left door', ar: 'الباب الأمامي الأيسر' },
    { key: 'porte_avd', x: 412, y: 300, w: 88, h: 190, r: 18, en: 'Front right door', ar: 'الباب الأمامي الأيمن' },
    { key: 'porte_arg', x: 20, y: 498, w: 88, h: 180, r: 18, en: 'Rear left door', ar: 'الباب الخلفي الأيسر' },
    { key: 'porte_ard', x: 412, y: 498, w: 88, h: 180, r: 18, en: 'Rear right door', ar: 'الباب الخلفي الأيمن' },
    { key: 'aile_arg', x: 20, y: 686, w: 68, h: 200, r: 22, en: 'Rear left wing', ar: 'الجناح الخلفي الأيسر' },
    { key: 'aile_ard', x: 432, y: 686, w: 68, h: 200, r: 22, en: 'Rear right wing', ar: 'الجناح الخلفي الأيمن' },
    { key: 'coffre', x: 95, y: 700, w: 330, h: 200, r: 26, en: 'Trunk', ar: 'المالبقاج' },
    { key: 'pc_ar', x: 70, y: 910, w: 380, h: 72, r: 34, en: 'Rear bumper', ar: 'الصدّام الخلفي' },
];

export const OTHER = [
    { key: 'interior', en: 'Interior', ar: 'الداخل' },
    { key: 'engine', en: 'Engine', ar: 'المحرك' },
    { key: 'wheels', en: 'Wheels', ar: 'العجلات' },
    { key: 'glass', en: 'Glass / mirrors', ar: 'الزجاج / المرايا' },
];

const LEGACY = {
    'Front Bumper': ['pc_av'],
    'Rear Bumper': ['pc_ar'],
    Hood: ['capot'],
    Roof: ['toit'],
    'Left Doors': ['porte_avg', 'porte_arg'],
    'Right Doors': ['porte_avd', 'porte_ard'],
    Interior: ['interior'],
    Engine: ['engine'],
    Wheels: ['wheels'],
};

// Old app saved { area: 'Left Doors', description }. New items are { panel, note }.
export const normalizeDamages = (list) => {
    const out = [];
    for (const d of Array.isArray(list) ? list : []) {
        if (d && d.panel) out.push({ panel: d.panel, note: d.note || '' });
        else if (d && d.area) for (const p of LEGACY[d.area] || ['interior']) out.push({ panel: p, note: d.description || '' });
    }
    return out;
};

export const panelLabel = (key, lang) => {
    const p = PANELS.find((x) => x.key === key) || OTHER.find((x) => x.key === key);
    return p ? p[lang] || p.en : key;
};

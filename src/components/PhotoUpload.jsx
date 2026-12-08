import { useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { compressImage, DOCUMENT, PHOTO } from '../lib/compressImage';
import { Icon } from './ui';
import { useToast } from './Layout';

// Every photo is shrunk in the browser first (storage is on the free plan).
const upload = async (bucket, folder, original) => {
    const file = await compressImage(original, bucket === 'customer-ids' ? DOCUMENT : PHOTO);
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
    if (error) throw error;
    return path;
};

// Car photos: public bucket, stored as full URLs (as before).
export const PhotoUpload = ({ folder, value = [], onChange }) => {
    const { t } = useI18n();
    const toast = useToast();
    const input = useRef(null);
    const [busy, setBusy] = useState(false);

    const onFiles = async (files) => {
        setBusy(true);
        try {
            const urls = [];
            for (const f of files) {
                const path = await upload('vehicle-photos', folder, f);
                urls.push(supabase.storage.from('vehicle-photos').getPublicUrl(path).data.publicUrl);
            }
            onChange([...value, ...urls]);
        } catch (e) { console.error(e); toast(t('toast.uploadError'), 'error'); }
        finally { setBusy(false); }
    };

    return (
        <div className="photos">
            {value.map((url, i) => (
                <div key={url} className="photo">
                    <img src={url} alt="" loading="lazy" />
                    <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="remove">×</button>
                </div>
            ))}
            <button type="button" className="photo add" onClick={() => input.current?.click()} disabled={busy}>
                <Icon name={busy ? 'cars' : 'plus'} />
                <span>{busy ? t('upload.busy') : t('upload.add')}</span>
            </button>
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(Array.from(e.target.files || [])); e.target.value = ''; }} />
        </div>
    );
};

// Customer ID scans: private bucket. We store the path and open it with a short signed link.
export const idPhotoPath = (stored) => {
    if (!stored) return null;
    const m = String(stored).match(/customer-ids\/(.+)$/);
    return m ? decodeURIComponent(m[1].split('?')[0]) : stored;
};

export const openIdPhoto = async (stored) => {
    const path = idPhotoPath(stored);
    if (!path) return null;
    const { data, error } = await supabase.storage.from('customer-ids').createSignedUrl(path, 300);
    if (error) throw error;
    return data.signedUrl;
};

export const uploadIdPhoto = (customerId, file) => upload('customer-ids', customerId || 'new', file);

import React, { useState, useRef } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Image as ImageIcon,
  Star,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { ICON_NAMES, DynamicIcon } from '../../utils/icons';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Reusable image uploader with live preview, missing/broken fallback placeholder,
 * client-side format & 5 MB validation, replace, and remove actions.
 */
export function ImageUploader({
  label,
  value = '',
  onChange,
  altEn = '',
  altAr = '',
  onAltChange,
  lang = 'en',
  onToast,
  compact = false,
  useStaffEndpoint = false
}) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLocalError('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      const msg = lang === 'ar'
        ? 'صيغة غير مدعومة. الصيغ المسموحة: JPG, PNG, WEBP, SVG'
        : 'Unsupported format. Allowed: JPG, PNG, WEBP, SVG.';
      setLocalError(msg);
      return;
    }
    if (file.size > MAX_BYTES) {
      const msg = lang === 'ar'
        ? 'حجم الصورة يتجاوز الحد الأقصى (5 ميجابايت)'
        : 'Image exceeds the 5 MB maximum file size.';
      setLocalError(msg);
      return;
    }

    setBusy(true);
    try {
      const uploaded = useStaffEndpoint
        ? await api.books.uploadCover(file)
        : await api.admin.uploadImage(file);
      setBroken(false);
      onChange(uploaded.url);
      onToast?.(lang === 'ar' ? 'تم رفع الصورة بنجاح' : 'Image uploaded successfully');
    } catch (err) {
      setLocalError(err?.message || (lang === 'ar' ? 'تعذر رفع الصورة' : 'Upload failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`adm-uploader ${compact ? 'adm-uploader-compact' : ''}`}>
      {label && <span className="adm-field-label">{label}</span>}
      <div className="adm-uploader-box">
        <div className="adm-uploader-preview">
          {value && !broken ? (
            <img
              src={value}
              alt={altEn || altAr || 'Preview'}
              onError={() => setBroken(true)}
            />
          ) : (
            <div className="adm-img-fallback">
              <ImageIcon size={24} />
              <small>{lang === 'ar' ? 'لا توجد صورة' : 'No image'}</small>
            </div>
          )}
        </div>

        <div className="adm-uploader-controls">
          <div className="adm-uploader-btns">
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg,image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={handleFile}
              hidden
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={15} />
              {busy
                ? (lang === 'ar' ? 'جاري الرفع...' : 'Uploading...')
                : value
                  ? (lang === 'ar' ? 'استبدال الصورة' : 'Replace Image')
                  : (lang === 'ar' ? 'رفع صورة' : 'Upload Image')}
            </button>
            {value && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => { setBroken(false); onChange(''); }}
              >
                <Trash2 size={15} />
                {lang === 'ar' ? 'إزالة' : 'Remove'}
              </button>
            )}
          </div>

          <input
            type="text"
            dir="ltr"
            className="adm-url-input"
            value={value}
            onChange={(e) => { setBroken(false); onChange(e.target.value); }}
            placeholder="/uploads/... or /images/..."
          />
          <small className="adm-hint">
            {lang === 'ar'
              ? 'الصيغ المسموحة: JPG, PNG, WEBP, SVG · بحد أقصى 5 ميجابايت'
              : 'Allowed: JPG, PNG, WEBP, SVG · Max 5 MB'}
          </small>

          {localError && <p className="adm-error-msg">{localError}</p>}

          {onAltChange && (
            <div className="adm-bilingual-row adm-alt-row">
              <label>
                <span>{lang === 'ar' ? 'النص البديل (EN)' : 'Alt Text (EN)'}</span>
                <input
                  dir="ltr"
                  value={altEn}
                  onChange={(e) => onAltChange('en', e.target.value)}
                  placeholder="Descriptive alt text in English..."
                />
              </label>
              <label>
                <span>{lang === 'ar' ? 'النص البديل (AR)' : 'Alt Text (AR)'}</span>
                <input
                  dir="rtl"
                  value={altAr}
                  onChange={(e) => onAltChange('ar', e.target.value)}
                  placeholder="وصف بديل للصورة بالعربية..."
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Paired English (LTR) + Arabic (RTL) input or textarea.
 */
export function BilingualField({
  label,
  enValue = '',
  arValue = '',
  onChangeEn,
  onChangeAr,
  multiline = false,
  rows = 3,
  placeholderEn = '',
  placeholderAr = ''
}) {
  return (
    <div className="adm-bilingual-group">
      {label && <span className="adm-field-label">{label}</span>}
      <div className="adm-bilingual-row">
        <label className="adm-lang-input">
          <span className="adm-lang-tag">EN</span>
          {multiline ? (
            <textarea
              dir="ltr"
              rows={rows}
              value={enValue}
              onChange={(e) => onChangeEn(e.target.value)}
              placeholder={placeholderEn}
            />
          ) : (
            <input
              type="text"
              dir="ltr"
              value={enValue}
              onChange={(e) => onChangeEn(e.target.value)}
              placeholder={placeholderEn}
            />
          )}
        </label>

        <label className="adm-lang-input">
          <span className="adm-lang-tag adm-lang-ar">AR</span>
          {multiline ? (
            <textarea
              dir="rtl"
              rows={rows}
              value={arValue}
              onChange={(e) => onChangeAr(e.target.value)}
              placeholder={placeholderAr}
            />
          ) : (
            <input
              type="text"
              dir="rtl"
              value={arValue}
              onChange={(e) => onChangeAr(e.target.value)}
              placeholder={placeholderAr}
            />
          )}
        </label>
      </div>
    </div>
  );
}

/**
 * Visual Lucide icon selector (strictly lucide-react icons).
 */
export function IconPicker({ value = 'BookOpen', onChange, label }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="adm-icon-picker">
      {label && <span className="adm-field-label">{label}</span>}
      <button
        type="button"
        className="btn btn-secondary adm-icon-trigger"
        onClick={() => setOpen((v) => !v)}
      >
        <DynamicIcon name={value} size={18} />
        <code>{value}</code>
      </button>
      {open && (
        <div className="adm-icon-grid" role="listbox">
          {ICON_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              className={`adm-icon-cell ${value === name ? 'active' : ''}`}
              onClick={() => { onChange(name); setOpen(false); }}
              title={name}
            >
              <DynamicIcon name={name} size={18} />
              <small>{name}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Reorder row controls (Native HTML5 drag handle + Up/Down fallback buttons).
 */
export function ReorderControls({ index, total, onMoveUp, onMoveDown, lang = 'en' }) {
  return (
    <span className="adm-reorder-btns">
      <span className="adm-drag-grip" title={lang === 'ar' ? 'اسحب لإعادة الترتيب' : 'Drag to reorder'}>
        <GripVertical size={16} />
      </span>
      <button
        type="button"
        className="btn btn-ghost icon-btn"
        disabled={index === 0}
        onClick={onMoveUp}
        title={lang === 'ar' ? 'تحريك لأعلى' : 'Move up'}
      >
        <ArrowUp size={14} />
      </button>
      <button
        type="button"
        className="btn btn-ghost icon-btn"
        disabled={index >= total - 1}
        onClick={onMoveDown}
        title={lang === 'ar' ? 'تحريك لأسفل' : 'Move down'}
      >
        <ArrowDown size={14} />
      </button>
    </span>
  );
}

/**
 * Confirmation modal for destructive actions (delete review, delete category, etc.)
 */
export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onClose,
  children
}) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="book-modal adm-confirm-modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <AlertTriangle />
            <h2>{title}</h2>
          </div>
          <button type="button" className="btn btn-ghost icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <p className="adm-confirm-text">{message}</p>
          {children}
        </div>
        <div className="modal-footer">
          <span />
          <div>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={onConfirm}
            >
              {danger ? <Trash2 size={15} /> : <CheckCircle2 size={15} />}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Exact Storefront Testimonial Card Preview Modal for Admin Moderation.
 */
export function ReviewPreviewModal({ review, lang = 'en', onClose }) {
  if (!review) return null;
  const name = lang === 'ar'
    ? (review.member_name_ar || review.member_name_en || review.user_name || 'Member')
    : (review.member_name_en || review.member_name_ar || review.user_name || 'Member');
  const role = lang === 'ar'
    ? (review.member_role_ar || review.member_role_en || '')
    : (review.member_role_en || review.member_role_ar || '');
  const quote = lang === 'ar'
    ? (review.quote_ar || review.quote_en || review.review || '')
    : (review.quote_en || review.quote_ar || review.review || '');
  const featured = Boolean(review.is_featured);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="book-modal adm-preview-modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <Star />
            <h2>{lang === 'ar' ? 'معاينة بطاقة التقييم في الواجهة' : 'Storefront Card Preview'}</h2>
          </div>
          <button type="button" className="btn btn-ghost icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body adm-preview-stage">
          <article className={`sf-review-card ${featured ? 'sf-review-featured' : ''}`}>
            <div className="sf-review-stars" aria-label={`${review.rating} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={16}
                  fill={n <= Number(review.rating || 5) ? 'currentColor' : 'none'}
                />
              ))}
            </div>
            <blockquote className="sf-review-quote">“{quote}”</blockquote>
            <div className="sf-review-author">
              {review.avatar_url ? (
                <img src={review.avatar_url} alt={name} className="sf-review-avatar" />
              ) : (
                <span className="sf-review-avatar sf-review-initials">{name.charAt(0)}</span>
              )}
              <div>
                <strong>{name}</strong>
                {role && <small>{role}</small>}
              </div>
            </div>
          </article>
        </div>
        <div className="modal-footer">
          <small>
            {featured
              ? (lang === 'ar' ? 'معروضة كالبطاقة الزرقاء المميزة الأولى' : 'Rendered as the highlighted blue featured card')
              : (lang === 'ar' ? 'معروضة كبطاقة تقييم قياسية' : 'Rendered as a standard storefront testimonial card')}
          </small>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {lang === 'ar' ? 'إغلاق المعاينة' : 'Close Preview'}
          </button>
        </div>
      </div>
    </div>
  );
}

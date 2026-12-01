import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Link2,
  Mail,
  Newspaper,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { DynamicIcon } from '../../utils/icons';
import {
  BilingualField,
  IconPicker,
  ImageUploader,
  ReorderControls
} from './StorefrontWidgets';
import { CatalogsTab, ReviewsModerationTab } from './StorefrontCatalogAndReviews';

function arrayMove(arr, fromIdx, toIdx) {
  if (toIdx < 0 || toIdx >= arr.length || fromIdx === toIdx) return arr;
  const copy = [...arr];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);
  return copy;
}

const TABS = [
  { key: 'overview', icon: LayoutTemplate, en: 'Sections & Nav', ar: 'الأقسام والتنقل' },
  { key: 'hero',     icon: Sparkles,       en: 'Hero Section',   ar: 'الواجهة الرئيسية' },
  { key: 'media',    icon: ImageIcon,      en: 'Images & Banners', ar: 'الصور والبانرات' },
  { key: 'counters', icon: BarChart3,      en: 'Counters & Stats', ar: 'العدادات والإحصاءات' },
  { key: 'catalogs', icon: FolderKanban,   en: 'Book Catalogs',  ar: 'التصنيفات والكتب' },
  { key: 'reviews',  icon: Star,           en: 'Reviews',        ar: 'التقييمات والآراء' },
  { key: 'sections', icon: Layers,         en: 'Tabs, FAQ & News', ar: 'التبويبات والأخبار' },
  { key: 'footer',   icon: Link2,          en: 'Footer & Legal', ar: 'الفوتر والنشرة' }
];

const LIVE_SOURCES = [
  { value: 'none',             en: 'Manual Value',            ar: 'قيمة يدوية' },
  { value: 'books_total',      en: 'Live: Active Books',      ar: 'مباشر: إجمالي الكتب النشطة' },
  { value: 'copies_total',     en: 'Live: Physical Copies',   ar: 'مباشر: إجمالي النسخ المادية' },
  { value: 'copies_available', en: 'Live: Available Copies',  ar: 'مباشر: النسخ المتاحة حالياً' },
  { value: 'members_active',   en: 'Live: Active Members',    ar: 'مباشر: الأعضاء النشطون' },
  { value: 'loans_total',      en: 'Live: Total Loans',       ar: 'مباشر: إجمالي الإعارات' },
  { value: 'categories_total', en: 'Live: Visible Catalogs',  ar: 'مباشر: التصنيفات الظاهرة' }
];

export default function StorefrontManager({ lang = 'en', onToast, onCatalogSync }) {
  const isAr = lang === 'ar';
  const navigate = useNavigate();
  const { tab } = useParams();
  const activeTab = TABS.some((t) => t.key === tab) ? tab : 'overview';

  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const res = await api.admin.storefront.getBundle();
      setBundle(res);
      setError('');
    } catch (err) {
      setError(err?.message || 'Failed to load storefront settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  if (loading && !bundle) {
    return (
      <div className="panel">
        <p>{isAr ? 'جاري تحميل إعدادات الواجهة العامة...' : 'Loading Storefront Manager...'}</p>
      </div>
    );
  }

  if (error && !bundle) {
    return (
      <div className="panel">
        <p className="adm-error-msg">{error}</p>
        <button type="button" className="btn btn-primary" onClick={reload} style={{ marginTop: 12 }}>
          {isAr ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-title">
        <div>
          <h1>{isAr ? 'مدير الواجهة العامة والصفحة الرئيسية' : 'Storefront & Homepage Manager'}</h1>
          <p>
            {isAr
              ? 'تحكم كامل في كل نص، صورة، عداد، تصنيف، تقييم، وفوتر باللغتين العربية والإنجليزية مباشرة في قاعدة البيانات'
              : 'Edit every homepage section, image, counter, catalog, review, and footer block in English & Arabic'}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
          <ExternalLink size={16} />
          {isAr ? 'معاينة الواجهة الحية' : 'Open Live Storefront'}
        </button>
      </div>

      <nav className="adm-sf-tabs" aria-label="Storefront Manager Sections">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={`adm-sf-tab ${activeTab === item.key ? 'active' : ''}`}
              onClick={() =>
                navigate(item.key === 'overview' ? '/admin/storefront' : `/admin/storefront/${item.key}`)
              }
            >
              <Icon size={16} />
              {isAr ? item.ar : item.en}
            </button>
          );
        })}
      </nav>

      {activeTab === 'overview' && (
        <OverviewAndNavTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
      {activeTab === 'hero' && (
        <HeroAdminTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
      {activeTab === 'media' && (
        <MediaAndBannersTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
      {activeTab === 'counters' && (
        <CountersAdminTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
      {activeTab === 'catalogs' && (
        <CatalogsTab
          bundle={bundle}
          reload={reload}
          lang={lang}
          onToast={onToast}
          onCatalogSync={onCatalogSync}
        />
      )}
      {activeTab === 'reviews' && (
        <ReviewsModerationTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
      {activeTab === 'sections' && (
        <OtherSectionsTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
      {activeTab === 'footer' && (
        <FooterAdminTab bundle={bundle} reload={reload} lang={lang} onToast={onToast} />
      )}
    </div>
  );
}

/* ==========================================================================
   1. Overview: Homepage Sections Order/Visibility + Brand Logo/Favicon + Nav
   ========================================================================== */

function OverviewAndNavTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const [sections, setSections] = useState(bundle.sections || []);
  const [secDrag, setSecDrag] = useState(null);
  const [navDrag, setNavDrag] = useState(null);
  const [editingNav, setEditingNav] = useState(null);

  const s = bundle.settings || {};
  const [brandForm, setBrandForm] = useState({
    brand_name_en: s.brand_name?.en || '',
    brand_name_ar: s.brand_name?.ar || '',
    brand_tagline_en: s.brand_tagline?.en || '',
    brand_tagline_ar: s.brand_tagline?.ar || '',
    site_title_en: s.site_title?.en || '',
    site_title_ar: s.site_title?.ar || '',
    site_description_en: s.site_description?.en || '',
    site_description_ar: s.site_description?.ar || '',
    logo_url: s.logo_url?.en || '',
    logo_alt_en: s.logo_alt?.en || '',
    logo_alt_ar: s.logo_alt?.ar || '',
    favicon_url: s.favicon_url?.en || '/favicon.svg'
  });

  useEffect(() => {
    setSections(bundle.sections || []);
  }, [bundle.sections]);

  const persistSections = async (nextList) => {
    setSections(nextList);
    try {
      await api.admin.storefront.updateSections(
        nextList.map((sec, idx) => ({
          section_key: sec.section_key,
          enabled: sec.enabled,
          sort_order: idx + 1
        }))
      );
      onToast(isAr ? 'تم تحديث ترتيب وظهور الأقسام' : 'Homepage sections updated');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const saveBrand = async (e) => {
    e.preventDefault();
    try {
      await api.admin.storefront.updateSettings({
        brand_name: { en: brandForm.brand_name_en, ar: brandForm.brand_name_ar },
        brand_tagline: { en: brandForm.brand_tagline_en, ar: brandForm.brand_tagline_ar },
        site_title: { en: brandForm.site_title_en, ar: brandForm.site_title_ar },
        site_description: { en: brandForm.site_description_en, ar: brandForm.site_description_ar },
        logo_url: { en: brandForm.logo_url, ar: brandForm.logo_url },
        logo_alt: { en: brandForm.logo_alt_en, ar: brandForm.logo_alt_ar },
        favicon_url: { en: brandForm.favicon_url, ar: brandForm.favicon_url }
      });
      onToast(isAr ? 'تم حفظ الهوية والشعار بنجاح' : 'Brand identity, logo & favicon saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const navItems = bundle.navItems || [];

  const reorderNav = async (next) => {
    try {
      await api.admin.storefront.reorder('nav_items', next.map((n) => n.id));
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const saveNavItem = async (e) => {
    e.preventDefault();
    try {
      if (editingNav.id) {
        await api.admin.storefront.updateNavItem(editingNav.id, editingNav);
      } else {
        await api.admin.storefront.createNavItem({ ...editingNav, sort_order: navItems.length + 1 });
      }
      setEditingNav(null);
      onToast(isAr ? 'تم حفظ رابط القائمة' : 'Navigation item saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  return (
    <div className="adm-stack">
      {/* Section Ordering & Visibility */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <LayoutTemplate />
            <span>
              <h3>{isAr ? 'ترتيب وإظهار أقسام الصفحة الرئيسية' : 'Homepage Sections Visibility & Order'}</h3>
              <p>
                {isAr
                  ? 'اسحب أي قسم لتغيير ترتيبه في الصفحة الرئيسية أو أوقف تفعيله لإخفائه فوراً'
                  : 'Drag to reorder homepage blocks or toggle visibility on/off immediately'}
              </p>
            </span>
          </div>
        </div>

        <div className="adm-sortable-list">
          {sections.map((sec, idx) => (
            <div
              key={sec.section_key}
              draggable
              onDragStart={() => setSecDrag(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (secDrag !== null && secDrag !== idx) {
                  persistSections(arrayMove(sections, secDrag, idx));
                }
                setSecDrag(null);
              }}
              onDragEnd={() => setSecDrag(null)}
              className={`adm-sortable-row ${secDrag === idx ? 'dragging' : ''}`}
            >
              <ReorderControls
                index={idx}
                total={sections.length}
                lang={lang}
                onMoveUp={() => persistSections(arrayMove(sections, idx, idx - 1))}
                onMoveDown={() => persistSections(arrayMove(sections, idx, idx + 1))}
              />
              <div className="adm-row-main">
                <strong>{isAr ? sec.label_ar : sec.label_en}</strong>
                <small><code>{sec.section_key}</code></small>
              </div>
              <label className="adm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(sec.enabled)}
                  onChange={(e) => {
                    const next = sections.map((item, i) =>
                      i === idx ? { ...item, enabled: e.target.checked } : item
                    );
                    persistSections(next);
                  }}
                />
                <span>{sec.enabled ? (isAr ? 'مفعّل' : 'Enabled') : (isAr ? 'مخفي' : 'Hidden')}</span>
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* Brand Identity, Logo & Favicon */}
      <form className="panel" onSubmit={saveBrand}>
        <div className="panel-head">
          <div>
            <ImageIcon />
            <span>
              <h3>{isAr ? 'هوية المكتبة، الشعار (Logo)، وأيقونة المتصفح (Favicon)' : 'Brand Identity, Logo & Favicon'}</h3>
              <p>{isAr ? 'تظهر في شريط التنقل والفوتر وعنوان المتصفح' : 'Used in the navbar, footer, and browser tab'}</p>
            </span>
          </div>
        </div>

        <BilingualField
          label={isAr ? 'اسم المكتبة' : 'Brand Name'}
          enValue={brandForm.brand_name_en}
          arValue={brandForm.brand_name_ar}
          onChangeEn={(v) => setBrandForm({ ...brandForm, brand_name_en: v })}
          onChangeAr={(v) => setBrandForm({ ...brandForm, brand_name_ar: v })}
        />
        <BilingualField
          label={isAr ? 'الوصف المختصر تحت الشعار' : 'Brand Tagline'}
          enValue={brandForm.brand_tagline_en}
          arValue={brandForm.brand_tagline_ar}
          onChangeEn={(v) => setBrandForm({ ...brandForm, brand_tagline_en: v })}
          onChangeAr={(v) => setBrandForm({ ...brandForm, brand_tagline_ar: v })}
        />
        <BilingualField
          label={isAr ? 'عنوان المتصفح (SEO Title)' : 'Browser Page Title'}
          enValue={brandForm.site_title_en}
          arValue={brandForm.site_title_ar}
          onChangeEn={(v) => setBrandForm({ ...brandForm, site_title_en: v })}
          onChangeAr={(v) => setBrandForm({ ...brandForm, site_title_ar: v })}
        />
        <BilingualField
          multiline
          rows={2}
          label={isAr ? 'وصف محركات البحث (Meta Description)' : 'Meta Description'}
          enValue={brandForm.site_description_en}
          arValue={brandForm.site_description_ar}
          onChangeEn={(v) => setBrandForm({ ...brandForm, site_description_en: v })}
          onChangeAr={(v) => setBrandForm({ ...brandForm, site_description_ar: v })}
        />

        <div className="adm-grid-2">
          <ImageUploader
            compact
            lang={lang}
            onToast={onToast}
            label={isAr ? 'شعار المكتبة المخصص (اتركه فارغاً للشعار القياسي)' : 'Custom Brand Logo (leave blank for default icon mark)'}
            value={brandForm.logo_url}
            onChange={(url) => setBrandForm({ ...brandForm, logo_url: url })}
            altEn={brandForm.logo_alt_en}
            altAr={brandForm.logo_alt_ar}
            onAltChange={(lng, val) =>
              setBrandForm({ ...brandForm, [lng === 'en' ? 'logo_alt_en' : 'logo_alt_ar']: val })
            }
          />
          <ImageUploader
            compact
            lang={lang}
            onToast={onToast}
            label={isAr ? 'أيقونة التبويب (Favicon)' : 'Site Favicon'}
            value={brandForm.favicon_url}
            onChange={(url) => setBrandForm({ ...brandForm, favicon_url: url })}
          />
        </div>

        <div className="adm-save-bar">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            {isAr ? 'حفظ إعدادات الهوية' : 'Save Brand & Logo'}
          </button>
        </div>
      </form>

      {/* Navbar Menu Items */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <Link2 />
            <span>
              <h3>{isAr ? 'روابط شريط التنقل العلوي (Navbar)' : 'Navbar Menu Links'}</h3>
              <p>{isAr ? 'إضافة، تعديل، ترتيب، وإخفاء روابط شريط التنقل' : 'Add, edit, reorder, and show/hide center pill navigation links'}</p>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setEditingNav({ id: null, label_en: '', label_ar: '', path: '/catalog', is_visible: true })}
          >
            <Plus size={16} />
            {isAr ? 'إضافة رابط' : 'Add Nav Link'}
          </button>
        </div>

        <div className="adm-sortable-list">
          {navItems.map((nav, idx) => (
            <div
              key={nav.id}
              draggable
              onDragStart={() => setNavDrag(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (navDrag !== null && navDrag !== idx) reorderNav(arrayMove(navItems, navDrag, idx));
                setNavDrag(null);
              }}
              onDragEnd={() => setNavDrag(null)}
              className={`adm-sortable-row ${navDrag === idx ? 'dragging' : ''}`}
            >
              <ReorderControls
                index={idx}
                total={navItems.length}
                lang={lang}
                onMoveUp={() => reorderNav(arrayMove(navItems, idx, idx - 1))}
                onMoveDown={() => reorderNav(arrayMove(navItems, idx, idx + 1))}
              />
              <div className="adm-row-main">
                <strong>{nav.label_en} · <span dir="rtl">{nav.label_ar}</span></strong>
                <small><code dir="ltr">{nav.path}</code></small>
              </div>
              <div className="adm-row-actions">
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={async () => {
                    await api.admin.storefront.updateNavItem(nav.id, { ...nav, is_visible: !nav.is_visible });
                    await reload();
                  }}
                >
                  {nav.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingNav({ ...nav })}>
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await api.admin.storefront.deleteNavItem(nav.id);
                    await reload();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {editingNav && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingNav(null)}>
          <form className="book-modal" onSubmit={saveNavItem}>
            <div className="modal-head">
              <div><Link2 /><h2>{editingNav.id ? (isAr ? 'تعديل رابط' : 'Edit Link') : (isAr ? 'إضافة رابط' : 'Add Link')}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingNav(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'عنوان الرابط' : 'Link Label'}
                enValue={editingNav.label_en}
                arValue={editingNav.label_ar}
                onChangeEn={(v) => setEditingNav({ ...editingNav, label_en: v })}
                onChangeAr={(v) => setEditingNav({ ...editingNav, label_ar: v })}
              />
              <label className="form-group">
                <span>{isAr ? 'المسار (Path / URL)' : 'Path or URL'}</span>
                <input
                  dir="ltr"
                  required
                  value={editingNav.path}
                  onChange={(e) => setEditingNav({ ...editingNav, path: e.target.value })}
                  placeholder="/catalog"
                />
              </label>
              <label className="adm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(editingNav.is_visible)}
                  onChange={(e) => setEditingNav({ ...editingNav, is_visible: e.target.checked })}
                />
                <span>{isAr ? 'إظهار في القائمة' : 'Visible in navbar'}</span>
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingNav(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   A. Hero Section Editor
   ========================================================================== */

function HeroAdminTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const [form, setForm] = useState(() => ({ ...(bundle.hero || {}) }));
  const heroSec = (bundle.sections || []).find((s) => s.section_key === 'hero');
  const heroCounters = (bundle.counters || []).filter((c) => c.placement === 'hero');

  useEffect(() => {
    setForm({ ...(bundle.hero || {}) });
  }, [bundle.hero]);

  const toggleHeroVisible = async (enabled) => {
    const next = (bundle.sections || []).map((s) =>
      s.section_key === 'hero' ? { ...s, enabled } : s
    );
    await api.admin.storefront.updateSections(next);
    onToast(enabled ? (isAr ? 'تم إظهار الواجهة الرئيسية' : 'Hero section enabled') : (isAr ? 'تم إخفاء الواجهة الرئيسية' : 'Hero section hidden'));
    await reload();
  };

  const saveHero = async (e) => {
    e.preventDefault();
    try {
      await api.admin.storefront.updateHero(form);
      onToast(isAr ? 'تم حفظ الواجهة الرئيسية بنجاح' : 'Hero section updated successfully');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  return (
    <div className="adm-stack">
      <form className="panel" onSubmit={saveHero}>
        <div className="panel-head">
          <div>
            <Sparkles />
            <span>
              <h3>{isAr ? 'إعدادات قسم الواجهة الرئيسية (Hero)' : 'Hero Section Content & Image'}</h3>
              <p>{isAr ? 'عدّل الشارة، العنوان، الوصف، الأزرار، حقل البريد، والصورة الرئيسية' : 'Customize hero copy, CTAs, newsletter capture, and featured library image'}</p>
            </span>
          </div>
          {heroSec && (
            <label className="adm-switch">
              <input
                type="checkbox"
                checked={Boolean(heroSec.enabled)}
                onChange={(e) => toggleHeroVisible(e.target.checked)}
              />
              <span>{isAr ? 'إظهار القسم' : 'Show Hero Section'}</span>
            </label>
          )}
        </div>

        <ImageUploader
          lang={lang}
          onToast={onToast}
          label={isAr ? 'الصورة الرئيسية (العمود المقابل)' : 'Hero Featured Image'}
          value={form.hero_image_url || ''}
          onChange={(url) => setForm({ ...form, hero_image_url: url })}
          altEn={form.hero_image_alt_en || ''}
          altAr={form.hero_image_alt_ar || ''}
          onAltChange={(lng, val) =>
            setForm({ ...form, [lng === 'en' ? 'hero_image_alt_en' : 'hero_image_alt_ar']: val })
          }
        />

        <BilingualField
          label={isAr ? 'نص الشارة العلوية (Badge)' : 'Top Badge Text'}
          enValue={form.badge_en || ''}
          arValue={form.badge_ar || ''}
          onChangeEn={(v) => setForm({ ...form, badge_en: v })}
          onChangeAr={(v) => setForm({ ...form, badge_ar: v })}
        />

        <BilingualField
          label={isAr ? 'العنوان الرئيسي الكبير' : 'Main Headline'}
          enValue={form.headline_en || ''}
          arValue={form.headline_ar || ''}
          onChangeEn={(v) => setForm({ ...form, headline_en: v })}
          onChangeAr={(v) => setForm({ ...form, headline_ar: v })}
        />

        <BilingualField
          multiline
          rows={3}
          label={isAr ? 'الفقرة التعريفية المختصرة' : 'Short Paragraph'}
          enValue={form.subheadline_en || ''}
          arValue={form.subheadline_ar || ''}
          onChangeEn={(v) => setForm({ ...form, subheadline_en: v })}
          onChangeAr={(v) => setForm({ ...form, subheadline_ar: v })}
        />

        <div className="adm-grid-2">
          <div>
            <BilingualField
              label={isAr ? 'نص الزر الأساسي (الأزرق)' : 'Primary Button Label'}
              enValue={form.primary_cta_label_en || ''}
              arValue={form.primary_cta_label_ar || ''}
              onChangeEn={(v) => setForm({ ...form, primary_cta_label_en: v })}
              onChangeAr={(v) => setForm({ ...form, primary_cta_label_ar: v })}
            />
            <label className="form-group">
              <span>{isAr ? 'رابط الزر الأساسي' : 'Primary Button Link'}</span>
              <input
                dir="ltr"
                value={form.primary_cta_link || ''}
                onChange={(e) => setForm({ ...form, primary_cta_link: e.target.value })}
              />
            </label>
          </div>

          <div>
            <BilingualField
              label={isAr ? 'نص الزر الثانوي' : 'Secondary Button Label'}
              enValue={form.secondary_cta_label_en || ''}
              arValue={form.secondary_cta_label_ar || ''}
              onChangeEn={(v) => setForm({ ...form, secondary_cta_label_en: v })}
              onChangeAr={(v) => setForm({ ...form, secondary_cta_label_ar: v })}
            />
            <label className="form-group">
              <span>{isAr ? 'رابط الزر الثانوي' : 'Secondary Button Link'}</span>
              <input
                dir="ltr"
                value={form.secondary_cta_link || ''}
                onChange={(e) => setForm({ ...form, secondary_cta_link: e.target.value })}
              />
            </label>
          </div>
        </div>

        <BilingualField
          label={isAr ? 'نص عنصر النائب لحقل البريد (Placeholder)' : 'Email Input Placeholder'}
          enValue={form.email_placeholder_en || ''}
          arValue={form.email_placeholder_ar || ''}
          onChangeEn={(v) => setForm({ ...form, email_placeholder_en: v })}
          onChangeAr={(v) => setForm({ ...form, email_placeholder_ar: v })}
        />

        <BilingualField
          label={isAr ? 'النص الإرشادي أسفل البريد' : 'Email Helper Text'}
          enValue={form.helper_text_en || ''}
          arValue={form.helper_text_ar || ''}
          onChangeEn={(v) => setForm({ ...form, helper_text_en: v })}
          onChangeAr={(v) => setForm({ ...form, helper_text_ar: v })}
        />

        <div className="adm-save-bar">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            {isAr ? 'حفظ الواجهة الرئيسية' : 'Save Hero Section'}
          </button>
        </div>
      </form>

      {/* Inline Hero Stats Card Counters */}
      <CountersPanel
        title={isAr ? 'بطاقة الإحصاءات الداكنة في الواجهة الرئيسية (2 - 4 عدادات)' : 'Hero Dark Stats Card Counters (2 - 4 Counters)'}
        placement="hero"
        counters={heroCounters}
        liveCounts={bundle.liveCounts || {}}
        reload={reload}
        lang={lang}
        onToast={onToast}
      />
    </div>
  );
}

/* ==========================================================================
   B. Images & Banners (Showcase Mosaic, Promo Banner, Reimagined Image, About)
   ========================================================================== */

function MediaAndBannersTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const media = (bundle.mediaAssets || []).filter((m) => m.slot_group === 'showcase');
  const [dragIdx, setDragIdx] = useState(null);
  const [editingSlot, setEditingSlot] = useState(null);

  const s = bundle.settings || {};
  const [bannerForm, setBannerForm] = useState({
    promo_headline_en: s.promo_headline?.en || '',
    promo_headline_ar: s.promo_headline?.ar || '',
    promo_subtext_en: s.promo_subtext?.en || '',
    promo_subtext_ar: s.promo_subtext?.ar || '',
    promo_cta_label_en: s.promo_cta_label?.en || '',
    promo_cta_label_ar: s.promo_cta_label?.ar || '',
    promo_cta_link: s.promo_cta_link?.en || '/catalog',
    promo_image_url: s.promo_image_url?.en || '',
    promo_image_alt_en: s.promo_image_alt?.en || '',
    promo_image_alt_ar: s.promo_image_alt?.ar || '',
    reimagined_image_url: s.reimagined_image_url?.en || '',
    reimagined_image_alt_en: s.reimagined_image_alt?.en || '',
    reimagined_image_alt_ar: s.reimagined_image_alt?.ar || '',
    about_headline_en: s.about_headline?.en || '',
    about_headline_ar: s.about_headline?.ar || '',
    about_body_en: s.about_body?.en || '',
    about_body_ar: s.about_body?.ar || ''
  });

  const reorderMedia = async (next) => {
    await api.admin.storefront.reorder('media_assets', next.map((m) => m.id));
    await reload();
  };

  const saveSlot = async (e) => {
    e.preventDefault();
    if (!editingSlot.image_url) {
      onToast(isAr ? 'يرجى رفع صورة أولاً' : 'Please upload or specify an image URL');
      return;
    }
    try {
      if (editingSlot.id) {
        await api.admin.storefront.updateMedia(editingSlot.id, editingSlot);
      } else {
        await api.admin.storefront.createMedia({ ...editingSlot, sort_order: media.length + 1 });
      }
      setEditingSlot(null);
      onToast(isAr ? 'تم حفظ بطاقة المعرض' : 'Showcase image saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const saveBanners = async (e) => {
    e.preventDefault();
    try {
      await api.admin.storefront.updateSettings({
        promo_headline: { en: bannerForm.promo_headline_en, ar: bannerForm.promo_headline_ar },
        promo_subtext: { en: bannerForm.promo_subtext_en, ar: bannerForm.promo_subtext_ar },
        promo_cta_label: { en: bannerForm.promo_cta_label_en, ar: bannerForm.promo_cta_label_ar },
        promo_cta_link: { en: bannerForm.promo_cta_link, ar: bannerForm.promo_cta_link },
        promo_image_url: { en: bannerForm.promo_image_url, ar: bannerForm.promo_image_url },
        promo_image_alt: { en: bannerForm.promo_image_alt_en, ar: bannerForm.promo_image_alt_ar },
        reimagined_image_url: { en: bannerForm.reimagined_image_url, ar: bannerForm.reimagined_image_url },
        reimagined_image_alt: { en: bannerForm.reimagined_image_alt_en, ar: bannerForm.reimagined_image_alt_ar },
        about_headline: { en: bannerForm.about_headline_en, ar: bannerForm.about_headline_ar },
        about_body: { en: bannerForm.about_body_en, ar: bannerForm.about_body_ar }
      });
      onToast(isAr ? 'تم حفظ البانرات والصور بنجاح' : 'Banners & showcase images saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  return (
    <div className="adm-stack">
      {/* Showcase Mosaic */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <ImageIcon />
            <span>
              <h3>{isAr ? 'شبكة معرض الصور (Mosaic Showcase)' : 'Showcase Mosaic Images (Slider + Stacked Cards)'}</h3>
              <p>
                {isAr
                  ? 'فتحات المعرض: شرائح السلايدر الرئيسي (يسار) + البطاقتان المكدستان (أعلى وأسفل اليمين)'
                  : 'Slots: Left Slider (supports multiple slides with arrows) + Right Top & Right Bottom cards'}
              </p>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              setEditingSlot({
                id: null,
                slot_group: 'showcase',
                slot_position: 'left_slider',
                title_en: '',
                title_ar: '',
                alt_en: '',
                alt_ar: '',
                image_url: '',
                link_url: '/catalog',
                is_visible: true
              })
            }
          >
            <Plus size={16} />
            {isAr ? 'إضافة صورة للمعرض' : 'Add Mosaic Image'}
          </button>
        </div>

        <div className="adm-sortable-list">
          {media.map((m, idx) => (
            <div
              key={m.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) reorderMedia(arrayMove(media, dragIdx, idx));
                setDragIdx(null);
              }}
              onDragEnd={() => setDragIdx(null)}
              className={`adm-sortable-row ${dragIdx === idx ? 'dragging' : ''}`}
            >
              <ReorderControls
                index={idx}
                total={media.length}
                lang={lang}
                onMoveUp={() => reorderMedia(arrayMove(media, idx, idx - 1))}
                onMoveDown={() => reorderMedia(arrayMove(media, idx, idx + 1))}
              />
              <img
                src={m.image_url}
                alt={m.alt_en || m.title_en}
                style={{ width: 68, height: 48, borderRadius: 8, objectFit: 'cover' }}
              />
              <div className="adm-row-main">
                <strong>{isAr ? (m.title_ar || m.title_en || 'Slot') : (m.title_en || m.title_ar || 'Slot')}</strong>
                <small>
                  <span className="badge badge-borrowed">{m.slot_position}</span>
                  {m.link_url && <code style={{ marginInlineStart: 8 }}>{m.link_url}</code>}
                </small>
              </div>
              <div className="adm-row-actions">
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={async () => {
                    await api.admin.storefront.updateMedia(m.id, { ...m, is_visible: !m.is_visible });
                    await reload();
                  }}
                >
                  {m.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingSlot({ ...m })}>
                  <Edit3 size={14} />
                  {isAr ? 'تعديل' : 'Edit'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await api.admin.storefront.deleteMedia(m.id);
                    onToast(isAr ? 'تم حذف الصورة' : 'Image deleted');
                    await reload();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Promo Banner & Reimagined Main Image & About Page */}
      <form className="panel" onSubmit={saveBanners}>
        <div className="panel-head">
          <div>
            <Sparkles />
            <span>
              <h3>{isAr ? 'البانر الترويجي وصورة "مكتبتك برؤية متجددة" وصفحة من نحن' : 'Promo Banner, Reimagined Feature Image & About Page'}</h3>
            </span>
          </div>
        </div>

        <ImageUploader
          lang={lang}
          onToast={onToast}
          label={isAr ? 'خلفية البانر الترويجي العريض' : 'Full-Width Promo Banner Background Image'}
          value={bannerForm.promo_image_url}
          onChange={(url) => setBannerForm({ ...bannerForm, promo_image_url: url })}
          altEn={bannerForm.promo_image_alt_en}
          altAr={bannerForm.promo_image_alt_ar}
          onAltChange={(lng, val) =>
            setBannerForm({ ...bannerForm, [lng === 'en' ? 'promo_image_alt_en' : 'promo_image_alt_ar']: val })
          }
        />

        <BilingualField
          label={isAr ? 'عنوان البانر الترويجي' : 'Promo Banner Headline'}
          enValue={bannerForm.promo_headline_en}
          arValue={bannerForm.promo_headline_ar}
          onChangeEn={(v) => setBannerForm({ ...bannerForm, promo_headline_en: v })}
          onChangeAr={(v) => setBannerForm({ ...bannerForm, promo_headline_ar: v })}
        />
        <BilingualField
          multiline
          rows={2}
          label={isAr ? 'الوصف الفرعي للبانر' : 'Promo Banner Subtitle'}
          enValue={bannerForm.promo_subtext_en}
          arValue={bannerForm.promo_subtext_ar}
          onChangeEn={(v) => setBannerForm({ ...bannerForm, promo_subtext_en: v })}
          onChangeAr={(v) => setBannerForm({ ...bannerForm, promo_subtext_ar: v })}
        />
        <div className="adm-grid-2">
          <BilingualField
            label={isAr ? 'نص زر البانر' : 'Promo Button Label'}
            enValue={bannerForm.promo_cta_label_en}
            arValue={bannerForm.promo_cta_label_ar}
            onChangeEn={(v) => setBannerForm({ ...bannerForm, promo_cta_label_en: v })}
            onChangeAr={(v) => setBannerForm({ ...bannerForm, promo_cta_label_ar: v })}
          />
          <label className="form-group">
            <span>{isAr ? 'رابط زر البانر' : 'Promo Button Link'}</span>
            <input
              dir="ltr"
              value={bannerForm.promo_cta_link}
              onChange={(e) => setBannerForm({ ...bannerForm, promo_cta_link: e.target.value })}
            />
          </label>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '18px 0' }} />

        <ImageUploader
          lang={lang}
          onToast={onToast}
          label={isAr ? 'الصورة الرئيسية الكبيرة لقسم "مكتبتك برؤية متجددة"' : '"Your Library, Reimagined" Default Large Image'}
          value={bannerForm.reimagined_image_url}
          onChange={(url) => setBannerForm({ ...bannerForm, reimagined_image_url: url })}
          altEn={bannerForm.reimagined_image_alt_en}
          altAr={bannerForm.reimagined_image_alt_ar}
          onAltChange={(lng, val) =>
            setBannerForm({ ...bannerForm, [lng === 'en' ? 'reimagined_image_alt_en' : 'reimagined_image_alt_ar']: val })
          }
        />

        <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '18px 0' }} />

        <BilingualField
          label={isAr ? 'عنوان صفحة "عن المكتبة" (/about)' : 'About Page Headline (/about)'}
          enValue={bannerForm.about_headline_en}
          arValue={bannerForm.about_headline_ar}
          onChangeEn={(v) => setBannerForm({ ...bannerForm, about_headline_en: v })}
          onChangeAr={(v) => setBannerForm({ ...bannerForm, about_headline_ar: v })}
        />
        <BilingualField
          multiline
          rows={4}
          label={isAr ? 'نص صفحة "عن المكتبة"' : 'About Page Story'}
          enValue={bannerForm.about_body_en}
          arValue={bannerForm.about_body_ar}
          onChangeEn={(v) => setBannerForm({ ...bannerForm, about_body_en: v })}
          onChangeAr={(v) => setBannerForm({ ...bannerForm, about_body_ar: v })}
        />

        <div className="adm-save-bar">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            {isAr ? 'حفظ البانرات والصور' : 'Save Banners & Images'}
          </button>
        </div>
      </form>

      {editingSlot && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingSlot(null)}>
          <form className="book-modal" onSubmit={saveSlot}>
            <div className="modal-head">
              <div><ImageIcon /><h2>{isAr ? 'تحرير بطاقة معرض الصور' : 'Edit Mosaic Slot'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingSlot(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="adm-grid-2" style={{ marginBottom: 14 }}>
                <label className="form-group">
                  <span>{isAr ? 'موضع الصورة في الشبكة' : 'Mosaic Slot Position'}</span>
                  <select
                    value={editingSlot.slot_position}
                    onChange={(e) => setEditingSlot({ ...editingSlot, slot_position: e.target.value })}
                  >
                    <option value="left_slider">{isAr ? 'السلايدر الرئيسي الكبير (يسار / يمين في RTL)' : 'Large Slider (Primary Column)'}</option>
                    <option value="right_top">{isAr ? 'البطاقة العلوية المقابلة' : 'Stacked Top Card'}</option>
                    <option value="right_bottom">{isAr ? 'البطاقة السفلية المقابلة' : 'Stacked Bottom Card'}</option>
                  </select>
                </label>

                <label className="form-group">
                  <span>{isAr ? 'رابط عند النقر (اختياري)' : 'Optional Click Link'}</span>
                  <input
                    dir="ltr"
                    value={editingSlot.link_url || ''}
                    onChange={(e) => setEditingSlot({ ...editingSlot, link_url: e.target.value })}
                    placeholder="/catalog?category=fiction-literature"
                  />
                </label>
              </div>

              <ImageUploader
                lang={lang}
                onToast={onToast}
                label={isAr ? 'صورة البطاقة' : 'Slot Image'}
                value={editingSlot.image_url || ''}
                onChange={(url) => setEditingSlot({ ...editingSlot, image_url: url })}
                altEn={editingSlot.alt_en || ''}
                altAr={editingSlot.alt_ar || ''}
                onAltChange={(lng, val) =>
                  setEditingSlot({ ...editingSlot, [lng === 'en' ? 'alt_en' : 'alt_ar']: val })
                }
              />

              <BilingualField
                label={isAr ? 'عنوان توضيحي على البطاقة (اختياري)' : 'Optional Caption Title'}
                enValue={editingSlot.title_en || ''}
                arValue={editingSlot.title_ar || ''}
                onChangeEn={(v) => setEditingSlot({ ...editingSlot, title_en: v })}
                onChangeAr={(v) => setEditingSlot({ ...editingSlot, title_ar: v })}
              />
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingSlot(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save Slot'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   C. Counters / Statistics Manager (reused in Hero & standalone Counters tab)
   ========================================================================== */

function CountersPanel({ title, placement, counters, liveCounts, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const [editing, setEditing] = useState(null);
  const [dragIdx, setDragIdx] = useState(null);

  const reorder = async (next) => {
    await api.admin.storefront.reorder('counters', next.map((c) => c.id));
    await reload();
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing.id) {
        await api.admin.storefront.updateCounter(editing.id, editing);
      } else {
        await api.admin.storefront.createCounter({ ...editing, placement, sort_order: counters.length + 1 });
      }
      setEditing(null);
      onToast(isAr ? 'تم حفظ العداد' : 'Counter saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <BarChart3 />
          <span>
            <h3>{title}</h3>
            <p>
              {isAr
                ? 'اربط أي عداد ببيانات قاعدة البيانات الحية (COUNT) أو أدخل رقماً يدوياً مع بادئة/لاحقة (K+, +)'
                : 'Link any counter to live MySQL COUNT queries or set a manual number with prefix/suffix'}
            </p>
          </span>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            setEditing({
              id: null,
              placement,
              label_en: '',
              label_ar: '',
              manual_value: 10,
              prefix: '',
              suffix: '+',
              live_source: 'none',
              is_visible: true
            })
          }
        >
          <Plus size={16} />
          {isAr ? 'إضافة عداد' : 'Add Counter'}
        </button>
      </div>

      <div className="adm-sortable-list">
        {counters.map((c, idx) => {
          const resolvedVal = c.live_source !== 'none' && liveCounts[c.live_source] !== undefined
            ? liveCounts[c.live_source]
            : c.manual_value;
          return (
            <div
              key={c.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) reorder(arrayMove(counters, dragIdx, idx));
                setDragIdx(null);
              }}
              onDragEnd={() => setDragIdx(null)}
              className={`adm-sortable-row ${dragIdx === idx ? 'dragging' : ''}`}
            >
              <ReorderControls
                index={idx}
                total={counters.length}
                lang={lang}
                onMoveUp={() => reorder(arrayMove(counters, idx, idx - 1))}
                onMoveDown={() => reorder(arrayMove(counters, idx, idx + 1))}
              />
              <div className="adm-row-main">
                <strong>
                  <span dir="ltr">{c.prefix}{resolvedVal}{c.suffix}</span> — {isAr ? c.label_ar : c.label_en}
                </strong>
                <small>
                  {c.live_source !== 'none'
                    ? `${isAr ? 'بيانات حية:' : 'Live DB:'} ${c.live_source} (${liveCounts[c.live_source] ?? 0})`
                    : (isAr ? 'قيمة يدوية' : 'Manual value')}
                </small>
              </div>
              <div className="adm-row-actions">
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={async () => {
                    await api.admin.storefront.updateCounter(c.id, { ...c, is_visible: !c.is_visible });
                    await reload();
                  }}
                >
                  {c.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditing({ ...c })}>
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await api.admin.storefront.deleteCounter(c.id);
                    await reload();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditing(null)}>
          <form className="book-modal" onSubmit={save}>
            <div className="modal-head">
              <div><BarChart3 /><h2>{isAr ? 'تحرير العداد الإحصائي' : 'Edit Counter'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditing(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'عنوان العداد' : 'Counter Label'}
                enValue={editing.label_en}
                arValue={editing.label_ar}
                onChangeEn={(v) => setEditing({ ...editing, label_en: v })}
                onChangeAr={(v) => setEditing({ ...editing, label_ar: v })}
              />

              <div className="adm-grid-2" style={{ marginBottom: 14 }}>
                <label className="form-group">
                  <span>{isAr ? 'مصدر الرقم' : 'Data Source'}</span>
                  <select
                    value={editing.live_source || 'none'}
                    onChange={(e) => setEditing({ ...editing, live_source: e.target.value })}
                  >
                    {LIVE_SOURCES.map((src) => (
                      <option key={src.value} value={src.value}>
                        {isAr ? src.ar : src.en}
                        {src.value !== 'none' && liveCounts[src.value] !== undefined
                          ? ` (${liveCounts[src.value]})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-group">
                  <span>{isAr ? 'القيمة اليدوية (عند اختيار يدوي)' : 'Manual Value'}</span>
                  <input
                    type="number"
                    step="0.1"
                    disabled={editing.live_source !== 'none'}
                    value={editing.manual_value}
                    onChange={(e) => setEditing({ ...editing, manual_value: Number(e.target.value) })}
                  />
                </label>
              </div>

              <div className="adm-grid-2" style={{ marginBottom: 14 }}>
                <label className="form-group">
                  <span>{isAr ? 'بادئة (Prefix)' : 'Prefix (optional)'}</span>
                  <input
                    dir="ltr"
                    value={editing.prefix || ''}
                    onChange={(e) => setEditing({ ...editing, prefix: e.target.value })}
                    placeholder="e.g. #"
                  />
                </label>
                <label className="form-group">
                  <span>{isAr ? 'لاحقة (Suffix مثل K+ أو +)' : 'Suffix (e.g. K+, M+, +)'}</span>
                  <input
                    dir="ltr"
                    value={editing.suffix ?? ''}
                    onChange={(e) => setEditing({ ...editing, suffix: e.target.value })}
                    placeholder="K+"
                  />
                </label>
              </div>

              <label className="adm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_visible)}
                  onChange={(e) => setEditing({ ...editing, is_visible: e.target.checked })}
                />
                <span>{isAr ? 'إظهار هذا العداد' : 'Visible on storefront'}</span>
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save Counter'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function CountersAdminTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const counters = bundle.counters || [];
  return (
    <div className="adm-stack">
      <CountersPanel
        title={isAr ? 'عدادات بطاقة الواجهة الرئيسية (Hero Stats)' : 'Hero Dark Stats Card Counters'}
        placement="hero"
        counters={counters.filter((c) => c.placement === 'hero')}
        liveCounts={bundle.liveCounts || {}}
        reload={reload}
        lang={lang}
        onToast={onToast}
      />
      <CountersPanel
        title={isAr ? 'شريط العدادات الأربعة أسفل "مكتبتك برؤية متجددة"' : '"Your Library, Reimagined" 4-Counter Row'}
        placement="reimagined"
        counters={counters.filter((c) => c.placement === 'reimagined')}
        liveCounts={bundle.liveCounts || {}}
        reload={reload}
        lang={lang}
        onToast={onToast}
      />
    </div>
  );
}

/* ==========================================================================
   G. Other Sections: New Arrivals, Reimagined Tabs, FAQ, News / Reading Lists
   ========================================================================== */

function OtherSectionsTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const s = bundle.settings || {};
  const books = (bundle.books || []).filter((b) => b.is_visible && b.status === 'active');

  const initialArrivalsJson = s.new_arrivals_mode?.json || { limit: 8, bookIds: [1, 2, 3, 4, 5, 6, 7, 8] };
  const [arrivalsForm, setArrivalsForm] = useState({
    heading_en: s.new_arrivals_heading?.en || '',
    heading_ar: s.new_arrivals_heading?.ar || '',
    sub_en: s.new_arrivals_sub?.en || '',
    sub_ar: s.new_arrivals_sub?.ar || '',
    mode: s.new_arrivals_mode?.en || 'latest',
    limit: initialArrivalsJson.limit || 8,
    bookIds: Array.isArray(initialArrivalsJson.bookIds) ? initialArrivalsJson.bookIds : []
  });

  const [reimaginedCopy, setReimaginedCopy] = useState({
    heading_en: s.reimagined_heading?.en || '',
    heading_ar: s.reimagined_heading?.ar || '',
    intro_en: s.reimagined_intro?.en || '',
    intro_ar: s.reimagined_intro?.ar || '',
    faq_heading_en: s.faq_heading?.en || '',
    faq_heading_ar: s.faq_heading?.ar || '',
    faq_cta_en: s.faq_cta_label?.en || '',
    faq_cta_ar: s.faq_cta_label?.ar || '',
    faq_cta_link: s.faq_cta_link?.en || '/contact',
    reviews_heading_en: s.reviews_heading?.en || '',
    reviews_heading_ar: s.reviews_heading?.ar || '',
    reviews_intro_en: s.reviews_intro?.en || '',
    reviews_intro_ar: s.reviews_intro?.ar || '',
    news_heading_en: s.news_heading?.en || '',
    news_heading_ar: s.news_heading?.ar || '',
    news_sub_en: s.news_sub?.en || '',
    news_sub_ar: s.news_sub?.ar || ''
  });

  const [editingTab, setEditingTab] = useState(null);
  const [editingFaq, setEditingFaq] = useState(null);
  const [editingNews, setEditingNews] = useState(null);

  const saveArrivals = async (e) => {
    e.preventDefault();
    try {
      await api.admin.storefront.updateSettings({
        new_arrivals_heading: { en: arrivalsForm.heading_en, ar: arrivalsForm.heading_ar },
        new_arrivals_sub: { en: arrivalsForm.sub_en, ar: arrivalsForm.sub_ar },
        new_arrivals_mode: {
          en: arrivalsForm.mode,
          ar: arrivalsForm.mode,
          json: { limit: Number(arrivalsForm.limit || 8), bookIds: arrivalsForm.bookIds }
        }
      });
      onToast(isAr ? 'تم حفظ إعدادات أحدث الإصدارات' : 'New Arrivals settings saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const saveSectionHeadings = async (e) => {
    e.preventDefault();
    try {
      await api.admin.storefront.updateSettings({
        reimagined_heading: { en: reimaginedCopy.heading_en, ar: reimaginedCopy.heading_ar },
        reimagined_intro: { en: reimaginedCopy.intro_en, ar: reimaginedCopy.intro_ar },
        faq_heading: { en: reimaginedCopy.faq_heading_en, ar: reimaginedCopy.faq_heading_ar },
        faq_cta_label: { en: reimaginedCopy.faq_cta_en, ar: reimaginedCopy.faq_cta_ar },
        faq_cta_link: { en: reimaginedCopy.faq_cta_link, ar: reimaginedCopy.faq_cta_link },
        reviews_heading: { en: reimaginedCopy.reviews_heading_en, ar: reimaginedCopy.reviews_heading_ar },
        reviews_intro: { en: reimaginedCopy.reviews_intro_en, ar: reimaginedCopy.reviews_intro_ar },
        news_heading: { en: reimaginedCopy.news_heading_en, ar: reimaginedCopy.news_heading_ar },
        news_sub: { en: reimaginedCopy.news_sub_en, ar: reimaginedCopy.news_sub_ar }
      });
      onToast(isAr ? 'تم حفظ عناوين الأقسام' : 'Section headings saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const tabs = bundle.reimaginedTabs || [];
  const faqs = bundle.faqs || [];
  const newsPosts = bundle.newsPosts || [];

  return (
    <div className="adm-stack">
      {/* New Arrivals Mode & Manual Selection */}
      <form className="panel" onSubmit={saveArrivals}>
        <div className="panel-head">
          <div>
            <BookOpen />
            <span>
              <h3>{isAr ? 'قسم "أحدث الكتب المضافة" (New Arrivals)' : 'New Arrivals Section (Automatic vs Manual Curated)'}</h3>
              <p>{isAr ? 'اختر جلب أحدث الكتب تلقائياً أو انتقِ الكتب ورتبها يدوياً' : 'Automatically pull latest N books or manually select and order titles'}</p>
            </span>
          </div>
        </div>

        <BilingualField
          label={isAr ? 'عنوان القسم' : 'Section Heading'}
          enValue={arrivalsForm.heading_en}
          arValue={arrivalsForm.heading_ar}
          onChangeEn={(v) => setArrivalsForm({ ...arrivalsForm, heading_en: v })}
          onChangeAr={(v) => setArrivalsForm({ ...arrivalsForm, heading_ar: v })}
        />
        <BilingualField
          label={isAr ? 'الوصف الفرعي' : 'Section Subtitle'}
          enValue={arrivalsForm.sub_en}
          arValue={arrivalsForm.sub_ar}
          onChangeEn={(v) => setArrivalsForm({ ...arrivalsForm, sub_en: v })}
          onChangeAr={(v) => setArrivalsForm({ ...arrivalsForm, sub_ar: v })}
        />

        <div className="adm-grid-2" style={{ marginBottom: 14 }}>
          <label className="form-group">
            <span>{isAr ? 'طريقة العرض' : 'Selection Mode'}</span>
            <select
              value={arrivalsForm.mode}
              onChange={(e) => setArrivalsForm({ ...arrivalsForm, mode: e.target.value })}
            >
              <option value="latest">{isAr ? 'تلقائي: أحدث N كتب' : 'Automatic: Latest N Books'}</option>
              <option value="manual">{isAr ? 'يدوي: اختيار وترتيب محدد' : 'Manual: Curated & Ordered Books'}</option>
            </select>
          </label>

          {arrivalsForm.mode === 'latest' && (
            <label className="form-group">
              <span>{isAr ? 'عدد الكتب المعروضة' : 'Number of Books (default 8)'}</span>
              <input
                type="number"
                min="4"
                max="16"
                value={arrivalsForm.limit}
                onChange={(e) => setArrivalsForm({ ...arrivalsForm, limit: Number(e.target.value) })}
              />
            </label>
          )}
        </div>

        {arrivalsForm.mode === 'manual' && (
          <div>
            <span className="adm-field-label">
              {isAr ? 'الكتب المختارة يدوياً (اضغط لإضافة/إزالة ثم رتب بالأزرار)' : 'Manually Selected Books (click to toggle, reorder below)'}
            </span>
            <div className="adm-cat-chips" style={{ marginBottom: 14 }}>
              {books.map((b) => {
                const selected = arrivalsForm.bookIds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`adm-cat-chip ${selected ? 'selected' : ''}`}
                    onClick={() => {
                      const next = selected
                        ? arrivalsForm.bookIds.filter((id) => id !== b.id)
                        : [...arrivalsForm.bookIds, b.id];
                      setArrivalsForm({ ...arrivalsForm, bookIds: next });
                    }}
                  >
                    {isAr ? b.title : (b.title_en || b.title)}
                  </button>
                );
              })}
            </div>

            <div className="adm-sortable-list">
              {arrivalsForm.bookIds.map((id, idx) => {
                const b = books.find((item) => item.id === id);
                if (!b) return null;
                return (
                  <div key={id} className="adm-sortable-row">
                    <ReorderControls
                      index={idx}
                      total={arrivalsForm.bookIds.length}
                      lang={lang}
                      onMoveUp={() =>
                        setArrivalsForm({
                          ...arrivalsForm,
                          bookIds: arrayMove(arrivalsForm.bookIds, idx, idx - 1)
                        })
                      }
                      onMoveDown={() =>
                        setArrivalsForm({
                          ...arrivalsForm,
                          bookIds: arrayMove(arrivalsForm.bookIds, idx, idx + 1)
                        })
                      }
                    />
                    <div className="adm-row-main">
                      <strong>{isAr ? b.title : (b.title_en || b.title)}</strong>
                      <small>{isAr ? b.author_ar : b.author_en}</small>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="adm-save-bar">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            {isAr ? 'حفظ قسم أحدث الإصدارات' : 'Save New Arrivals'}
          </button>
        </div>
      </form>

      {/* Section Headings for Reimagined, FAQ, Reviews, News */}
      <form className="panel" onSubmit={saveSectionHeadings}>
        <div className="panel-head">
          <div>
            <FileText />
            <span>
              <h3>{isAr ? 'عناوين ونصوص الأقسام (مكتبتك متجددة، الأسئلة، الآراء، الأخبار)' : 'Section Headings & Intro Paragraphs'}</h3>
            </span>
          </div>
        </div>

        <BilingualField
          label={isAr ? 'عنوان قسم "مكتبتك برؤية متجددة"' : '"Your Library, Reimagined" Heading'}
          enValue={reimaginedCopy.heading_en}
          arValue={reimaginedCopy.heading_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, heading_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, heading_ar: v })}
        />
        <BilingualField
          multiline
          rows={2}
          label={isAr ? 'فقرة قسم "مكتبتك برؤية متجددة"' : '"Your Library, Reimagined" Paragraph'}
          enValue={reimaginedCopy.intro_en}
          arValue={reimaginedCopy.intro_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, intro_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, intro_ar: v })}
        />

        <BilingualField
          label={isAr ? 'عنوان قسم الأسئلة الشائعة (FAQ)' : 'FAQ Section Heading'}
          enValue={reimaginedCopy.faq_heading_en}
          arValue={reimaginedCopy.faq_heading_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, faq_heading_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, faq_heading_ar: v })}
        />
        <div className="adm-grid-2">
          <BilingualField
            label={isAr ? 'نص زر الدعم في الأسئلة الشائعة' : 'FAQ Support Button Label'}
            enValue={reimaginedCopy.faq_cta_en}
            arValue={reimaginedCopy.faq_cta_ar}
            onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, faq_cta_en: v })}
            onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, faq_cta_ar: v })}
          />
          <label className="form-group">
            <span>{isAr ? 'رابط زر الدعم' : 'FAQ Support Button Link'}</span>
            <input
              dir="ltr"
              value={reimaginedCopy.faq_cta_link}
              onChange={(e) => setReimaginedCopy({ ...reimaginedCopy, faq_cta_link: e.target.value })}
            />
          </label>
        </div>

        <BilingualField
          label={isAr ? 'عنوان قسم آراء الأعضاء' : 'Testimonials Heading'}
          enValue={reimaginedCopy.reviews_heading_en}
          arValue={reimaginedCopy.reviews_heading_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, reviews_heading_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, reviews_heading_ar: v })}
        />
        <BilingualField
          multiline
          rows={2}
          label={isAr ? 'مقدمة قسم آراء الأعضاء' : 'Testimonials Intro Paragraph'}
          enValue={reimaginedCopy.reviews_intro_en}
          arValue={reimaginedCopy.reviews_intro_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, reviews_intro_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, reviews_intro_ar: v })}
        />

        <BilingualField
          label={isAr ? 'عنوان قسم قوائم القراءة والأخبار' : 'News & Reading Lists Heading'}
          enValue={reimaginedCopy.news_heading_en}
          arValue={reimaginedCopy.news_heading_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, news_heading_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, news_sub_ar: reimaginedCopy.news_sub_ar, news_heading_ar: v })}
        />
        <BilingualField
          label={isAr ? 'الوصف الفرعي للأخبار' : 'News Subtitle'}
          enValue={reimaginedCopy.news_sub_en}
          arValue={reimaginedCopy.news_sub_ar}
          onChangeEn={(v) => setReimaginedCopy({ ...reimaginedCopy, news_sub_en: v })}
          onChangeAr={(v) => setReimaginedCopy({ ...reimaginedCopy, news_sub_ar: v })}
        />

        <div className="adm-save-bar">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            {isAr ? 'حفظ عناوين الأقسام' : 'Save Headings'}
          </button>
        </div>
      </form>

      {/* Reimagined 4 Feature Tabs */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <Layers />
            <span>
              <h3>{isAr ? 'تبويبات "مكتبتك برؤية متجددة" (4 تبويبات)' : '"Your Library, Reimagined" Feature Tabs'}</h3>
              <p>{isAr ? 'عدّل الأيقونة، العنوان، العنوان الفرعي، وصورة كل تبويب' : 'Edit tab icon, title, subtitle, and optional tab image'}</p>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              setEditingTab({
                id: null,
                icon: 'BookOpen',
                title_en: '',
                title_ar: '',
                subtitle_en: '',
                subtitle_ar: '',
                image_url: '',
                image_alt_en: '',
                image_alt_ar: '',
                is_visible: true
              })
            }
          >
            <Plus size={16} />
            {isAr ? 'إضافة تبويب' : 'Add Tab'}
          </button>
        </div>

        <div className="adm-sortable-list">
          {tabs.map((tb, idx) => (
            <div key={tb.id} className="adm-sortable-row">
              <ReorderControls
                index={idx}
                total={tabs.length}
                lang={lang}
                onMoveUp={async () => {
                  await api.admin.storefront.reorder('reimagined_tabs', arrayMove(tabs, idx, idx - 1).map((x) => x.id));
                  await reload();
                }}
                onMoveDown={async () => {
                  await api.admin.storefront.reorder('reimagined_tabs', arrayMove(tabs, idx, idx + 1).map((x) => x.id));
                  await reload();
                }}
              />
              <span className="avatar"><DynamicIcon name={tb.icon} size={18} /></span>
              <div className="adm-row-main">
                <strong>{isAr ? tb.title_ar : tb.title_en}</strong>
                <small>{isAr ? tb.subtitle_ar : tb.subtitle_en}</small>
              </div>
              <div className="adm-row-actions">
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={async () => {
                    await api.admin.storefront.updateTab(tb.id, { ...tb, is_visible: !tb.is_visible });
                    await reload();
                  }}
                >
                  {tb.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingTab({ ...tb })}>
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await api.admin.storefront.deleteTab(tb.id);
                    await reload();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <HelpCircle />
            <span>
              <h3>{isAr ? 'إدارة الأسئلة الشائعة (FAQ Accordion)' : 'FAQ Items Manager'}</h3>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              setEditingFaq({ id: null, question_en: '', question_ar: '', answer_en: '', answer_ar: '', is_visible: true })
            }
          >
            <Plus size={16} />
            {isAr ? 'إضافة سؤال' : 'Add FAQ'}
          </button>
        </div>

        <div className="adm-sortable-list">
          {faqs.map((fq, idx) => (
            <div key={fq.id} className="adm-sortable-row">
              <ReorderControls
                index={idx}
                total={faqs.length}
                lang={lang}
                onMoveUp={async () => {
                  await api.admin.storefront.reorder('faqs', arrayMove(faqs, idx, idx - 1).map((x) => x.id));
                  await reload();
                }}
                onMoveDown={async () => {
                  await api.admin.storefront.reorder('faqs', arrayMove(faqs, idx, idx + 1).map((x) => x.id));
                  await reload();
                }}
              />
              <div className="adm-row-main">
                <strong>{isAr ? fq.question_ar : fq.question_en}</strong>
                <small>{isAr ? fq.answer_ar : fq.answer_en}</small>
              </div>
              <div className="adm-row-actions">
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={async () => {
                    await api.admin.storefront.updateFaq(fq.id, { ...fq, is_visible: !fq.is_visible });
                    await reload();
                  }}
                >
                  {fq.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingFaq({ ...fq })}>
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await api.admin.storefront.deleteFaq(fq.id);
                    await reload();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* News & Reading Lists */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <Newspaper />
            <span>
              <h3>{isAr ? 'بطاقات قوائم القراءة وأخبار المكتبة' : 'Reading Lists & Library News Cards'}</h3>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              setEditingNews({
                id: null,
                title_en: '',
                title_ar: '',
                excerpt_en: '',
                excerpt_ar: '',
                body_en: '',
                body_ar: '',
                image_url: '',
                image_alt_en: '',
                image_alt_ar: '',
                link_url: '',
                published_at: new Date().toISOString().slice(0, 10),
                is_visible: true
              })
            }
          >
            <Plus size={16} />
            {isAr ? 'إضافة مقال / قائمة' : 'Add News Card'}
          </button>
        </div>

        <div className="adm-card-grid">
          {newsPosts.map((np) => (
            <article key={np.id} className="adm-item-card">
              {np.image_url && <img src={np.image_url} alt={np.title_en} className="adm-item-thumb" />}
              <strong>{isAr ? np.title_ar : np.title_en}</strong>
              <small style={{ color: 'var(--secondary)' }}>{isAr ? np.excerpt_ar : np.excerpt_en}</small>
              <div className="adm-row-actions" style={{ marginTop: 'auto' }}>
                <span className={`badge ${np.is_visible ? 'badge-available' : 'badge-neutral'}`}>
                  {np.is_visible ? (isAr ? 'ظاهر' : 'Visible') : (isAr ? 'مخفي' : 'Hidden')}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={async () => {
                    await api.admin.storefront.updateNews(np.id, { is_visible: !np.is_visible });
                    await reload();
                  }}
                >
                  {np.is_visible ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingNews({ ...np })}>
                  <Edit3 size={14} />
                  {isAr ? 'تعديل' : 'Edit'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await api.admin.storefront.deleteNews(np.id);
                    await reload();
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Tab Modal */}
      {editingTab && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingTab(null)}>
          <form
            className="book-modal"
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingTab.id) await api.admin.storefront.updateTab(editingTab.id, editingTab);
              else await api.admin.storefront.createTab({ ...editingTab, sort_order: tabs.length + 1 });
              setEditingTab(null);
              onToast(isAr ? 'تم حفظ التبويب' : 'Tab saved');
              await reload();
            }}
          >
            <div className="modal-head">
              <div><Layers /><h2>{isAr ? 'تحرير تبويب المزايا' : 'Edit Feature Tab'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingTab(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <IconPicker
                label={isAr ? 'أيقونة التبويب (Lucide)' : 'Tab Icon'}
                value={editingTab.icon || 'BookOpen'}
                onChange={(ic) => setEditingTab({ ...editingTab, icon: ic })}
              />
              <div style={{ marginTop: 14 }}>
                <BilingualField
                  label={isAr ? 'عنوان التبويب' : 'Tab Title'}
                  enValue={editingTab.title_en}
                  arValue={editingTab.title_ar}
                  onChangeEn={(v) => setEditingTab({ ...editingTab, title_en: v })}
                  onChangeAr={(v) => setEditingTab({ ...editingTab, title_ar: v })}
                />
                <BilingualField
                  label={isAr ? 'الوصف المختصر' : 'Tab Subtitle'}
                  enValue={editingTab.subtitle_en}
                  arValue={editingTab.subtitle_ar}
                  onChangeEn={(v) => setEditingTab({ ...editingTab, subtitle_en: v })}
                  onChangeAr={(v) => setEditingTab({ ...editingTab, subtitle_ar: v })}
                />
                <ImageUploader
                  compact
                  lang={lang}
                  onToast={onToast}
                  label={isAr ? 'صورة مخصصة لهذا التبويب (اختياري)' : 'Tab Showcase Image (Optional)'}
                  value={editingTab.image_url || ''}
                  onChange={(url) => setEditingTab({ ...editingTab, image_url: url })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingTab(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* FAQ Modal */}
      {editingFaq && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingFaq(null)}>
          <form
            className="book-modal"
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingFaq.id) await api.admin.storefront.updateFaq(editingFaq.id, editingFaq);
              else await api.admin.storefront.createFaq({ ...editingFaq, sort_order: faqs.length + 1 });
              setEditingFaq(null);
              onToast(isAr ? 'تم حفظ السؤال الشائع' : 'FAQ saved');
              await reload();
            }}
          >
            <div className="modal-head">
              <div><HelpCircle /><h2>{isAr ? 'تحرير سؤال شائع' : 'Edit FAQ'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingFaq(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'السؤال' : 'Question'}
                enValue={editingFaq.question_en}
                arValue={editingFaq.question_ar}
                onChangeEn={(v) => setEditingFaq({ ...editingFaq, question_en: v })}
                onChangeAr={(v) => setEditingFaq({ ...editingFaq, question_ar: v })}
              />
              <BilingualField
                multiline
                rows={4}
                label={isAr ? 'الإجابة' : 'Answer'}
                enValue={editingFaq.answer_en}
                arValue={editingFaq.answer_ar}
                onChangeEn={(v) => setEditingFaq({ ...editingFaq, answer_en: v })}
                onChangeAr={(v) => setEditingFaq({ ...editingFaq, answer_ar: v })}
              />
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingFaq(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* News Modal */}
      {editingNews && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingNews(null)}>
          <form
            className="book-modal"
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingNews.id) await api.admin.storefront.updateNews(editingNews.id, editingNews);
              else await api.admin.storefront.createNews({ ...editingNews, sort_order: newsPosts.length + 1 });
              setEditingNews(null);
              onToast(isAr ? 'تم حفظ بطاقة الأخبار' : 'News post saved');
              await reload();
            }}
          >
            <div className="modal-head">
              <div><Newspaper /><h2>{isAr ? 'تحرير مقال / قائمة قراءة' : 'Edit News / Reading List'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingNews(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <ImageUploader
                compact
                lang={lang}
                onToast={onToast}
                label={isAr ? 'صورة البطاقة' : 'Card Image'}
                value={editingNews.image_url || ''}
                onChange={(url) => setEditingNews({ ...editingNews, image_url: url })}
                altEn={editingNews.image_alt_en || ''}
                altAr={editingNews.image_alt_ar || ''}
                onAltChange={(lng, val) =>
                  setEditingNews({ ...editingNews, [lng === 'en' ? 'image_alt_en' : 'image_alt_ar']: val })
                }
              />
              <BilingualField
                label={isAr ? 'عنوان المقال / القائمة' : 'Title'}
                enValue={editingNews.title_en}
                arValue={editingNews.title_ar}
                onChangeEn={(v) => setEditingNews({ ...editingNews, title_en: v })}
                onChangeAr={(v) => setEditingNews({ ...editingNews, title_ar: v })}
              />
              <BilingualField
                multiline
                rows={2}
                label={isAr ? 'المقتطف المختصر' : 'Short Excerpt'}
                enValue={editingNews.excerpt_en}
                arValue={editingNews.excerpt_ar}
                onChangeEn={(v) => setEditingNews({ ...editingNews, excerpt_en: v })}
                onChangeAr={(v) => setEditingNews({ ...editingNews, excerpt_ar: v })}
              />
              <BilingualField
                multiline
                rows={4}
                label={isAr ? 'النص الكامل للمقال' : 'Full Article Body'}
                enValue={editingNews.body_en || ''}
                arValue={editingNews.body_ar || ''}
                onChangeEn={(v) => setEditingNews({ ...editingNews, body_en: v })}
                onChangeAr={(v) => setEditingNews({ ...editingNews, body_ar: v })}
              />
              <div className="adm-grid-2">
                <label className="form-group">
                  <span>{isAr ? 'تاريخ النشر' : 'Published Date'}</span>
                  <input
                    type="date"
                    value={editingNews.published_at ? String(editingNews.published_at).slice(0, 10) : ''}
                    onChange={(e) => setEditingNews({ ...editingNews, published_at: e.target.value })}
                  />
                </label>
                <label className="form-group">
                  <span>{isAr ? 'رابط مخصص (اختياري)' : 'Custom Link (Optional)'}</span>
                  <input
                    dir="ltr"
                    value={editingNews.link_url || ''}
                    onChange={(e) => setEditingNews({ ...editingNews, link_url: e.target.value })}
                    placeholder="/news"
                  />
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingNews(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   D. Dynamic Footer, Contact, Legal Pages & Newsletter Panel
   ========================================================================== */

function FooterAdminTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const s = bundle.settings || {};
  const socials = s.social_links?.json || {};
  const groups = bundle.footerGroups || [];
  const subscribers = bundle.subscribers || [];

  const [footerForm, setFooterForm] = useState({
    phone: s.contact_phone?.en || '',
    email: s.contact_email?.en || '',
    address_en: s.contact_address?.en || '',
    address_ar: s.contact_address?.ar || '',
    hours_en: s.contact_hours?.en || '',
    hours_ar: s.contact_hours?.ar || '',
    twitter: socials.twitter || '',
    instagram: socials.instagram || '',
    linkedin: socials.linkedin || '',
    terms_label_en: s.info_terms_label?.en || 'Terms & Conditions',
    terms_label_ar: s.info_terms_label?.ar || 'الشروط والأحكام',
    terms_url: s.info_terms_url?.en || '/terms',
    terms_content_en: s.terms_content?.en || '',
    terms_content_ar: s.terms_content?.ar || '',
    privacy_label_en: s.info_privacy_label?.en || 'Privacy & Lending Policy',
    privacy_label_ar: s.info_privacy_label?.ar || 'سياسة الخصوصية والإعارة',
    privacy_url: s.info_privacy_url?.en || '/privacy',
    privacy_content_en: s.privacy_content?.en || '',
    privacy_content_ar: s.privacy_content?.ar || '',
    copyright_en: s.copyright_text?.en || '',
    copyright_ar: s.copyright_text?.ar || '',
    sub_headline_en: s.footer_sub_headline?.en || '',
    sub_headline_ar: s.footer_sub_headline?.ar || '',
    sub_text_en: s.footer_sub_text?.en || '',
    sub_text_ar: s.footer_sub_text?.ar || '',
    sub_placeholder_en: s.footer_sub_placeholder?.en || '',
    sub_placeholder_ar: s.footer_sub_placeholder?.ar || '',
    sub_button_en: s.footer_sub_button?.en || '',
    sub_button_ar: s.footer_sub_button?.ar || '',
    sub_image_url: s.footer_sub_image_url?.en || '',
    sub_image_alt_en: s.footer_sub_image_alt?.en || '',
    sub_image_alt_ar: s.footer_sub_image_alt?.ar || ''
  });

  const [editingGroup, setEditingGroup] = useState(null);
  const [editingLink, setEditingLink] = useState(null);

  const saveFooterSettings = async (e) => {
    e.preventDefault();
    try {
      await api.admin.storefront.updateSettings({
        contact_phone: { en: footerForm.phone, ar: footerForm.phone },
        contact_email: { en: footerForm.email, ar: footerForm.email },
        contact_address: { en: footerForm.address_en, ar: footerForm.address_ar },
        contact_hours: { en: footerForm.hours_en, ar: footerForm.hours_ar },
        social_links: {
          en: '',
          ar: '',
          json: {
            twitter: footerForm.twitter,
            instagram: footerForm.instagram,
            linkedin: footerForm.linkedin
          }
        },
        info_terms_label: { en: footerForm.terms_label_en, ar: footerForm.terms_label_ar },
        info_terms_url: { en: footerForm.terms_url, ar: footerForm.terms_url },
        terms_content: { en: footerForm.terms_content_en, ar: footerForm.terms_content_ar },
        info_privacy_label: { en: footerForm.privacy_label_en, ar: footerForm.privacy_label_ar },
        info_privacy_url: { en: footerForm.privacy_url, ar: footerForm.privacy_url },
        privacy_content: { en: footerForm.privacy_content_en, ar: footerForm.privacy_content_ar },
        copyright_text: { en: footerForm.copyright_en, ar: footerForm.copyright_ar },
        footer_sub_headline: { en: footerForm.sub_headline_en, ar: footerForm.sub_headline_ar },
        footer_sub_text: { en: footerForm.sub_text_en, ar: footerForm.sub_text_ar },
        footer_sub_placeholder: { en: footerForm.sub_placeholder_en, ar: footerForm.sub_placeholder_ar },
        footer_sub_button: { en: footerForm.sub_button_en, ar: footerForm.sub_button_ar },
        footer_sub_image_url: { en: footerForm.sub_image_url, ar: footerForm.sub_image_url },
        footer_sub_image_alt: { en: footerForm.sub_image_alt_en, ar: footerForm.sub_image_alt_ar }
      });
      onToast(isAr ? 'تم حفظ إعدادات الفوتر والنشرة بنجاح' : 'Footer, contact & subscribe panel saved');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  return (
    <div className="adm-stack">
      {/* Link Groups & Links */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <Link2 />
            <span>
              <h3>{isAr ? 'مجموعات وروابط الفوتر الديناميكية' : 'Footer Link Groups & Links'}</h3>
              <p>{isAr ? 'أضف وعدّل ورتّب أعمدة الروابط والروابط الفرعية (يدعم الرموز مثل & بأمان تام)' : 'Manage link columns and links — plain text with & renders cleanly'}</p>
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setEditingGroup({ id: null, title_en: '', title_ar: '', is_visible: true })}
          >
            <Plus size={16} />
            {isAr ? 'إضافة عمود روابط' : 'Add Link Group'}
          </button>
        </div>

        <div className="adm-card-grid">
          {groups.map((g, gIdx) => (
            <div key={g.id} className="adm-item-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong>{isAr ? g.title_ar : g.title_en}</strong>
                <div className="adm-row-actions">
                  <ReorderControls
                    index={gIdx}
                    total={groups.length}
                    lang={lang}
                    onMoveUp={async () => {
                      await api.admin.storefront.reorder('footer_groups', arrayMove(groups, gIdx, gIdx - 1).map((x) => x.id));
                      await reload();
                    }}
                    onMoveDown={async () => {
                      await api.admin.storefront.reorder('footer_groups', arrayMove(groups, gIdx, gIdx + 1).map((x) => x.id));
                      await reload();
                    }}
                  />
                  <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingGroup({ ...g })}>
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost icon-btn"
                    onClick={async () => {
                      await api.admin.storefront.deleteFooterGroup(g.id);
                      await reload();
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="adm-sortable-list" style={{ marginTop: 6 }}>
                {(g.links || []).map((lnk, lIdx) => (
                  <div key={lnk.id} className="adm-sortable-row" style={{ padding: '8px 10px' }}>
                    <ReorderControls
                      index={lIdx}
                      total={g.links.length}
                      lang={lang}
                      onMoveUp={async () => {
                        await api.admin.storefront.reorder('footer_links', arrayMove(g.links, lIdx, lIdx - 1).map((x) => x.id));
                        await reload();
                      }}
                      onMoveDown={async () => {
                        await api.admin.storefront.reorder('footer_links', arrayMove(g.links, lIdx, lIdx + 1).map((x) => x.id));
                        await reload();
                      }}
                    />
                    <div className="adm-row-main">
                      <strong style={{ fontSize: '0.8rem' }}>{isAr ? lnk.label_ar : lnk.label_en}</strong>
                      <small><code dir="ltr">{lnk.url}</code></small>
                    </div>
                    <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingLink({ ...lnk })}>
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost icon-btn"
                      onClick={async () => {
                        await api.admin.storefront.deleteFooterLink(lnk.id);
                        await reload();
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginTop: 8 }}
                onClick={() =>
                  setEditingLink({ id: null, group_id: g.id, label_en: '', label_ar: '', url: '/catalog', is_visible: true })
                }
              >
                <Plus size={14} />
                {isAr ? 'إضافة رابط في هذا العمود' : 'Add Link'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Contact, Legal, Copyright & Subscribe Panel */}
      <form className="panel" onSubmit={saveFooterSettings}>
        <div className="panel-head">
          <div>
            <Mail />
            <span>
              <h3>{isAr ? 'بيانات التواصل، الشروط، حقوق النشر، ولوحة الاشتراك' : 'Contact Details, Legal Links, Copyright & Subscribe Panel'}</h3>
            </span>
          </div>
        </div>

        <div className="adm-grid-2" style={{ marginBottom: 14 }}>
          <label className="form-group">
            <span>{isAr ? 'رقم هاتف خدمة الأعضاء' : 'Support Phone Number'}</span>
            <input
              dir="ltr"
              value={footerForm.phone}
              onChange={(e) => setFooterForm({ ...footerForm, phone: e.target.value })}
            />
          </label>
          <label className="form-group">
            <span>{isAr ? 'البريد الإلكتروني الرسمي' : 'Support Email'}</span>
            <input
              dir="ltr"
              value={footerForm.email}
              onChange={(e) => setFooterForm({ ...footerForm, email: e.target.value })}
            />
          </label>
        </div>

        <BilingualField
          label={isAr ? 'العنوان والموقع' : 'Physical Address'}
          enValue={footerForm.address_en}
          arValue={footerForm.address_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, address_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, address_ar: v })}
        />

        <BilingualField
          label={isAr ? 'ساعات العمل' : 'Opening Hours'}
          enValue={footerForm.hours_en}
          arValue={footerForm.hours_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, hours_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, hours_ar: v })}
        />

        <div className="adm-grid-2" style={{ marginBottom: 14 }}>
          <label className="form-group">
            <span>X / Twitter URL</span>
            <input dir="ltr" value={footerForm.twitter} onChange={(e) => setFooterForm({ ...footerForm, twitter: e.target.value })} />
          </label>
          <label className="form-group">
            <span>Instagram URL</span>
            <input dir="ltr" value={footerForm.instagram} onChange={(e) => setFooterForm({ ...footerForm, instagram: e.target.value })} />
          </label>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '18px 0' }} />

        <BilingualField
          label={isAr ? 'عنوان رابط الشروط والأحكام (مثال: Terms & Conditions)' : 'Terms & Conditions Link Label'}
          enValue={footerForm.terms_label_en}
          arValue={footerForm.terms_label_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, terms_label_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, terms_label_ar: v })}
        />
        <BilingualField
          multiline
          rows={3}
          label={isAr ? 'محتوى صفحة الشروط والأحكام (/terms)' : 'Terms & Conditions Page Text (/terms)'}
          enValue={footerForm.terms_content_en}
          arValue={footerForm.terms_content_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, terms_content_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, terms_content_ar: v })}
        />

        <BilingualField
          label={isAr ? 'عنوان رابط الخصوصية' : 'Privacy Policy Link Label'}
          enValue={footerForm.privacy_label_en}
          arValue={footerForm.privacy_label_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, privacy_label_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, privacy_label_ar: v })}
        />
        <BilingualField
          multiline
          rows={3}
          label={isAr ? 'محتوى صفحة الخصوصية (/privacy)' : 'Privacy Policy Page Text (/privacy)'}
          enValue={footerForm.privacy_content_en}
          arValue={footerForm.privacy_content_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, privacy_content_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, privacy_content_ar: v })}
        />

        <BilingualField
          label={isAr ? 'سطر حقوق النشر (Copyright)' : 'Copyright Line'}
          enValue={footerForm.copyright_en}
          arValue={footerForm.copyright_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, copyright_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, copyright_ar: v })}
        />

        <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '18px 0' }} />

        <ImageUploader
          lang={lang}
          onToast={onToast}
          label={isAr ? 'خلفية لوحة الاشتراك الداكنة في الفوتر' : 'Footer Subscribe Panel Background Image'}
          value={footerForm.sub_image_url}
          onChange={(url) => setFooterForm({ ...footerForm, sub_image_url: url })}
          altEn={footerForm.sub_image_alt_en}
          altAr={footerForm.sub_image_alt_ar}
          onAltChange={(lng, val) =>
            setFooterForm({ ...footerForm, [lng === 'en' ? 'sub_image_alt_en' : 'sub_image_alt_ar']: val })
          }
        />

        <BilingualField
          label={isAr ? 'عنوان لوحة الاشتراك' : 'Subscribe Panel Headline'}
          enValue={footerForm.sub_headline_en}
          arValue={footerForm.sub_headline_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, sub_headline_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, sub_headline_ar: v })}
        />
        <BilingualField
          multiline
          rows={2}
          label={isAr ? 'نص لوحة الاشتراك' : 'Subscribe Panel Description'}
          enValue={footerForm.sub_text_en}
          arValue={footerForm.sub_text_ar}
          onChangeEn={(v) => setFooterForm({ ...footerForm, sub_text_en: v })}
          onChangeAr={(v) => setFooterForm({ ...footerForm, sub_text_ar: v })}
        />
        <div className="adm-grid-2">
          <BilingualField
            label={isAr ? 'عنصر نائب البريد' : 'Subscribe Email Placeholder'}
            enValue={footerForm.sub_placeholder_en}
            arValue={footerForm.sub_placeholder_ar}
            onChangeEn={(v) => setFooterForm({ ...footerForm, sub_placeholder_en: v })}
            onChangeAr={(v) => setFooterForm({ ...footerForm, sub_placeholder_ar: v })}
          />
          <BilingualField
            label={isAr ? 'نص زر الاشتراك' : 'Subscribe Button Label'}
            enValue={footerForm.sub_button_en}
            arValue={footerForm.sub_button_ar}
            onChangeEn={(v) => setFooterForm({ ...footerForm, sub_button_en: v })}
            onChangeAr={(v) => setFooterForm({ ...footerForm, sub_button_ar: v })}
          />
        </div>

        <div className="adm-save-bar">
          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={16} />
            {isAr ? 'حفظ الفوتر ولوحة الاشتراك' : 'Save Footer & Subscribe Panel'}
          </button>
        </div>
      </form>

      {/* Newsletter Subscribers */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <Mail />
            <span>
              <h3>{isAr ? `المشتركون في النشرة البريدية (${subscribers.length})` : `Newsletter Subscribers (${subscribers.length})`}</h3>
            </span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{isAr ? 'البريد الإلكتروني' : 'Email'}</th>
                <th>{isAr ? 'المصدر' : 'Source'}</th>
                <th>{isAr ? 'اللغة' : 'Locale'}</th>
                <th>{isAr ? 'تاريخ الاشتراك' : 'Subscribed At'}</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="table-empty">
                    {isAr ? 'لا يوجد مشتركون بعد' : 'No newsletter subscribers yet'}
                  </td>
                </tr>
              ) : (
                subscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td><code dir="ltr">{sub.email}</code></td>
                    <td><span className="badge badge-borrowed">{sub.source}</span></td>
                    <td>{sub.locale}</td>
                    <td>{sub.subscribed_at}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Group Modal */}
      {editingGroup && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingGroup(null)}>
          <form
            className="book-modal"
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingGroup.id) await api.admin.storefront.updateFooterGroup(editingGroup.id, editingGroup);
              else await api.admin.storefront.createFooterGroup({ ...editingGroup, sort_order: groups.length + 1 });
              setEditingGroup(null);
              await reload();
            }}
          >
            <div className="modal-head">
              <div><Link2 /><h2>{isAr ? 'عمود روابط الفوتر' : 'Footer Link Group'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingGroup(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'عنوان العمود' : 'Group Heading'}
                enValue={editingGroup.title_en}
                arValue={editingGroup.title_ar}
                onChangeEn={(v) => setEditingGroup({ ...editingGroup, title_en: v })}
                onChangeAr={(v) => setEditingGroup({ ...editingGroup, title_ar: v })}
              />
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingGroup(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Link Modal */}
      {editingLink && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingLink(null)}>
          <form
            className="book-modal"
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingLink.id) await api.admin.storefront.updateFooterLink(editingLink.id, editingLink);
              else await api.admin.storefront.createFooterLink(editingLink);
              setEditingLink(null);
              await reload();
            }}
          >
            <div className="modal-head">
              <div><Link2 /><h2>{isAr ? 'رابط الفوتر' : 'Footer Link'}</h2></div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingLink(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'نص الرابط (يدعم & وجميع الرموز)' : 'Link Label (supports & and symbols)'}
                enValue={editingLink.label_en}
                arValue={editingLink.label_ar}
                onChangeEn={(v) => setEditingLink({ ...editingLink, label_en: v })}
                onChangeAr={(v) => setEditingLink({ ...editingLink, label_ar: v })}
              />
              <label className="form-group">
                <span>{isAr ? 'الرابط (Path / URL)' : 'URL or Route'}</span>
                <input
                  dir="ltr"
                  required
                  value={editingLink.url}
                  onChange={(e) => setEditingLink({ ...editingLink, url: e.target.value })}
                />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingLink(null)}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="btn btn-primary"><CheckCircle2 size={16} />{isAr ? 'حفظ' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

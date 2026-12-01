import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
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
  ConfirmModal,
  IconPicker,
  ImageUploader,
  ReorderControls,
  ReviewPreviewModal
} from './StorefrontWidgets';

/**
 * Helper to move an item in an array and return the new array.
 */
function arrayMove(arr, fromIdx, toIdx) {
  if (toIdx < 0 || toIdx >= arr.length || fromIdx === toIdx) return arr;
  const copy = [...arr];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);
  return copy;
}

/* ==========================================================================
   F. Book Catalogs / Categories + Book Visibility & Category Assignment
   ========================================================================== */

export function CatalogsTab({ bundle, reload, lang, onToast, onCatalogSync }) {
  const isAr = lang === 'ar';
  const categories = bundle.categories || [];
  const books = bundle.books || [];

  const [dragIdx, setDragIdx] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [deletePrompt, setDeletePrompt] = useState(null);
  const [reassignTarget, setReassignTarget] = useState('');
  const [editingBook, setEditingBook] = useState(null);
  const [bookSearch, setBookSearch] = useState('');

  const openNewCategory = () => {
    setEditingCat({
      id: null,
      name_en: '',
      name: '',
      slug: '',
      description_en: '',
      description: '',
      icon: 'BookOpen',
      image_url: '',
      is_visible: true
    });
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    if (!editingCat.name_en.trim() && !editingCat.name.trim()) return;
    try {
      if (editingCat.id) {
        await api.admin.storefront.updateCategory(editingCat.id, editingCat);
        onToast(isAr ? 'تم تحديث التصنيف بنجاح' : 'Catalog updated successfully');
      } else {
        await api.admin.storefront.createCategory({
          ...editingCat,
          sort_order: categories.length + 1
        });
        onToast(isAr ? 'تم إنشاء التصنيف بنجاح' : 'Catalog created successfully');
      }
      setEditingCat(null);
      await reload();
      onCatalogSync?.();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const toggleCatVisibility = async (cat) => {
    try {
      await api.admin.storefront.updateCategory(cat.id, { is_visible: !cat.is_visible });
      onToast(
        !cat.is_visible
          ? (isAr ? 'تم إظهار التصنيف في الواجهة' : 'Catalog shown on storefront')
          : (isAr ? 'تم إخفاء التصنيف من الواجهة' : 'Catalog hidden from storefront')
      );
      await reload();
      onCatalogSync?.();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const applyCatOrder = async (nextList) => {
    try {
      await api.admin.storefront.reorder('categories', nextList.map((c) => c.id));
      await reload();
      onCatalogSync?.();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const requestDeleteCategory = (cat) => {
    const others = categories.filter((c) => c.id !== cat.id);
    setReassignTarget(others[0]?.id ? String(others[0].id) : '');
    setDeletePrompt(cat);
  };

  const confirmDeleteCategory = async () => {
    if (!deletePrompt) return;
    try {
      await api.admin.storefront.deleteCategory(deletePrompt.id, {
        reassignTo: deletePrompt.book_count > 0 && reassignTarget ? reassignTarget : null,
        force: deletePrompt.book_count > 0 && !reassignTarget
      });
      onToast(isAr ? 'تم حذف التصنيف بنجاح' : 'Catalog deleted successfully');
      setDeletePrompt(null);
      await reload();
      onCatalogSync?.();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const toggleBookVisibility = async (book) => {
    try {
      await api.books.update(book.id, { is_visible: !book.is_visible });
      onToast(
        !book.is_visible
          ? (isAr ? 'تم إظهار الكتاب في الواجهة' : 'Book is now visible on storefront')
          : (isAr ? 'تم إخفاء الكتاب من الواجهة' : 'Book hidden from storefront')
      );
      await reload();
      onCatalogSync?.();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const saveBookEdit = async (e) => {
    e.preventDefault();
    if (!editingBook) return;
    try {
      await api.books.update(editingBook.id, {
        title: editingBook.title,
        title_en: editingBook.title_en,
        author: editingBook.author_ar,
        author_en: editingBook.author_en,
        cover_url: editingBook.cover_url,
        is_visible: editingBook.is_visible,
        category_ids: editingBook.category_ids
      });
      onToast(isAr ? 'تم حفظ بيانات الكتاب والتصنيفات' : 'Book details & catalogs saved');
      setEditingBook(null);
      await reload();
      onCatalogSync?.();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const filteredBooks = books.filter((b) => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return true;
    return `${b.title} ${b.title_en} ${b.author_ar} ${b.author_en} ${b.isbn}`.toLowerCase().includes(q);
  });

  return (
    <div className="adm-stack">
      {/* Categories Manager */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <FolderKanban />
            <span>
              <h3>{isAr ? 'إدارة تصنيفات الفهرس (الصفحة الرئيسية والفهرس)' : 'Book Catalogs & Categories'}</h3>
              <p>
                {isAr
                  ? 'اسحب وأفلت لإعادة الترتيب · التصنيفات المخفية تختفي فوراً من الواجهة والفلاتر'
                  : 'Drag and drop to reorder · Hidden catalogs disappear immediately across the storefront & catalog'}
              </p>
            </span>
          </div>
          <button type="button" className="btn btn-primary" onClick={openNewCategory}>
            <Plus size={16} />
            {isAr ? 'إضافة تصنيف جديد' : 'Add Catalog'}
          </button>
        </div>

        <div className="adm-sortable-list">
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) {
                  applyCatOrder(arrayMove(categories, dragIdx, idx));
                }
                setDragIdx(null);
              }}
              onDragEnd={() => setDragIdx(null)}
              className={`adm-sortable-row ${dragIdx === idx ? 'dragging' : ''}`}
            >
              <ReorderControls
                index={idx}
                total={categories.length}
                lang={lang}
                onMoveUp={() => applyCatOrder(arrayMove(categories, idx, idx - 1))}
                onMoveDown={() => applyCatOrder(arrayMove(categories, idx, idx + 1))}
              />

              {cat.image_url ? (
                <img
                  src={cat.image_url}
                  alt={cat.name_en || cat.name}
                  style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover' }}
                />
              ) : (
                <span className="avatar">
                  <DynamicIcon name={cat.icon || 'BookOpen'} size={18} />
                </span>
              )}

              <div className="adm-row-main">
                <strong>
                  {cat.name_en || cat.name} <small dir="rtl">({cat.name})</small>
                </strong>
                <small>
                  <code>/{cat.slug}</code> · {cat.book_count} {isAr ? 'كتب مرتبطة' : 'books'}
                </small>
              </div>

              <div className="adm-row-actions">
                <span className={`badge ${cat.is_visible ? 'badge-available' : 'badge-neutral'}`}>
                  {cat.is_visible ? (isAr ? 'ظاهر' : 'Visible') : (isAr ? 'مخفي' : 'Hidden')}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost icon-btn"
                  onClick={() => toggleCatVisibility(cat)}
                  title={cat.is_visible ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'إظهار' : 'Show')}
                >
                  {cat.is_visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingCat({ ...cat })}
                >
                  <Edit3 size={14} />
                  {isAr ? 'تعديل' : 'Edit'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => requestDeleteCategory(cat)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Book Visibility & Category Assignment */}
      <section className="panel">
        <div className="panel-head">
          <div>
            <BookOpen />
            <span>
              <h3>{isAr ? 'تعيين الكتب للتصنيفات وإظهارها/إخفاؤها' : 'Book Catalog Assignment & Storefront Visibility'}</h3>
              <p>
                {isAr
                  ? 'ربط الكتب بالتصنيفات، تحديث الأغلفة والعناوين، وإخفاء أو إظهار أي كتاب من الواجهة العامة'
                  : 'Assign books to catalogs, replace covers, and show/hide individual books on the storefront'}
              </p>
            </span>
          </div>
          <input
            className="adm-input"
            style={{ maxWidth: 280 }}
            value={bookSearch}
            onChange={(e) => setBookSearch(e.target.value)}
            placeholder={isAr ? 'ابحث في الكتب...' : 'Filter books...'}
          />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{isAr ? 'الكتاب' : 'Book'}</th>
                <th>{isAr ? 'التصنيفات المرتبطة' : 'Assigned Catalogs'}</th>
                <th>{isAr ? 'الظهور في المتجر' : 'Storefront Status'}</th>
                <th>{isAr ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredBooks.map((b) => (
                <tr key={b.id}>
                  <td>
                    <span className="table-book">
                      {b.cover_url ? (
                        <img src={b.cover_url} alt={b.title_en || b.title} />
                      ) : (
                        <span className="avatar"><BookOpen size={16} /></span>
                      )}
                      <span>
                        <b>{isAr ? b.title : (b.title_en || b.title)}</b>
                        <small>{isAr ? b.author_ar : b.author_en}</small>
                        <code dir="ltr">{b.isbn}</code>
                      </span>
                    </span>
                  </td>
                  <td>
                    <div className="adm-cat-chips">
                      {b.category_ids.map((cid) => {
                        const cat = categories.find((c) => c.id === cid);
                        if (!cat) return null;
                        return (
                          <span key={cid} className="badge badge-borrowed">
                            {isAr ? cat.name : (cat.name_en || cat.name)}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${b.is_visible ? 'badge-available' : 'badge-overdue'}`}>
                      {b.is_visible ? (isAr ? 'معروض' : 'Visible') : (isAr ? 'مخفي' : 'Hidden')}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => toggleBookVisibility(b)}
                      >
                        {b.is_visible ? <EyeOff size={14} /> : <Eye size={14} />}
                        {b.is_visible ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'إظهار' : 'Show')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setEditingBook({ ...b, category_ids: [...(b.category_ids || [])] })}
                      >
                        <Edit3 size={14} />
                        {isAr ? 'تعديل وتصنيف' : 'Edit & Assign'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Category Modal */}
      {editingCat && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingCat(null)}>
          <form className="book-modal" onSubmit={saveCategory}>
            <div className="modal-head">
              <div>
                <FolderKanban />
                <h2>
                  {editingCat.id
                    ? (isAr ? 'تعديل التصنيف' : 'Edit Catalog')
                    : (isAr ? 'إضافة تصنيف جديد' : 'Add New Catalog')}
                </h2>
              </div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingCat(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'اسم التصنيف' : 'Catalog Name'}
                enValue={editingCat.name_en || ''}
                arValue={editingCat.name || ''}
                onChangeEn={(v) => setEditingCat({ ...editingCat, name_en: v })}
                onChangeAr={(v) => setEditingCat({ ...editingCat, name: v })}
                placeholderEn="e.g. Science & Nature"
                placeholderAr="مثال: العلوم والطبيعة"
              />

              <div className="adm-grid-2" style={{ marginBottom: 16 }}>
                <label className="form-group">
                  <span>{isAr ? 'المعرف الرابط (Slug)' : 'URL Slug'}</span>
                  <input
                    dir="ltr"
                    value={editingCat.slug || ''}
                    onChange={(e) => setEditingCat({ ...editingCat, slug: e.target.value })}
                    placeholder="science-nature (auto-generated if blank)"
                  />
                </label>

                <IconPicker
                  label={isAr ? 'أيقونة التصنيف (Lucide)' : 'Catalog Icon (Lucide)'}
                  value={editingCat.icon || 'BookOpen'}
                  onChange={(ic) => setEditingCat({ ...editingCat, icon: ic })}
                />
              </div>

              <ImageUploader
                compact
                lang={lang}
                onToast={onToast}
                label={isAr ? 'أو صورة مخصصة للتصنيف (اختياري)' : 'Optional Custom Catalog Image'}
                value={editingCat.image_url || ''}
                onChange={(url) => setEditingCat({ ...editingCat, image_url: url })}
              />

              <BilingualField
                multiline
                rows={2}
                label={isAr ? 'وصف التصنيف' : 'Description'}
                enValue={editingCat.description_en || ''}
                arValue={editingCat.description || ''}
                onChangeEn={(v) => setEditingCat({ ...editingCat, description_en: v })}
                onChangeAr={(v) => setEditingCat({ ...editingCat, description: v })}
              />

              <label className="adm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(editingCat.is_visible)}
                  onChange={(e) => setEditingCat({ ...editingCat, is_visible: e.target.checked })}
                />
                <span>{isAr ? 'إظهار هذا التصنيف في المتجر والفهرس' : 'Show this catalog on the storefront & catalog filters'}</span>
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingCat(null)}>
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className="btn btn-primary">
                  <CheckCircle2 size={16} />
                  {isAr ? 'حفظ التصنيف' : 'Save Catalog'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Category + Book Reassignment Warning Modal */}
      {deletePrompt && (
        <ConfirmModal
          title={isAr ? 'حذف التصنيف' : 'Delete Catalog'}
          message={
            deletePrompt.book_count > 0
              ? (isAr
                  ? `يحتوي تصنيف "${deletePrompt.name}" على ${deletePrompt.book_count} كتاب. يرجى اختيار تصنيف بديل لنقل هذه الكتب إليه قبل الحذف.`
                  : `"${deletePrompt.name_en || deletePrompt.name}" currently contains ${deletePrompt.book_count} book(s). Choose another catalog to reassign them to before deleting.`)
              : (isAr
                  ? `هل أنت متأكد من حذف التصنيف "${deletePrompt.name}" نهائياً؟`
                  : `Are you sure you want to permanently delete "${deletePrompt.name_en || deletePrompt.name}"?`)
          }
          confirmLabel={isAr ? 'تأكيد الحذف' : 'Delete Catalog'}
          cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
          onConfirm={confirmDeleteCategory}
          onClose={() => setDeletePrompt(null)}
        >
          {deletePrompt.book_count > 0 && (
            <label className="form-group" style={{ marginTop: 14 }}>
              <span>{isAr ? 'نقل الكتب إلى التصنيف:' : 'Reassign books to catalog:'}</span>
              <select
                value={reassignTarget}
                onChange={(e) => setReassignTarget(e.target.value)}
              >
                {categories
                  .filter((c) => c.id !== deletePrompt.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.name : (c.name_en || c.name)}
                    </option>
                  ))}
                <option value="">{isAr ? 'بدون تصنيف (فك الارتباط)' : 'Leave unassigned'}</option>
              </select>
            </label>
          )}
        </ConfirmModal>
      )}

      {/* Edit Book Catalog Assignment & Cover Modal */}
      {editingBook && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingBook(null)}>
          <form className="book-modal" onSubmit={saveBookEdit}>
            <div className="modal-head">
              <div>
                <BookOpen />
                <h2>{isAr ? 'تعديل بيانات الكتاب والتصنيفات' : 'Edit Book & Catalog Assignment'}</h2>
              </div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingBook(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'عنوان الكتاب' : 'Book Title'}
                enValue={editingBook.title_en || ''}
                arValue={editingBook.title || ''}
                onChangeEn={(v) => setEditingBook({ ...editingBook, title_en: v })}
                onChangeAr={(v) => setEditingBook({ ...editingBook, title: v })}
              />
              <BilingualField
                label={isAr ? 'المؤلف' : 'Author'}
                enValue={editingBook.author_en || ''}
                arValue={editingBook.author_ar || ''}
                onChangeEn={(v) => setEditingBook({ ...editingBook, author_en: v })}
                onChangeAr={(v) => setEditingBook({ ...editingBook, author_ar: v })}
              />

              <ImageUploader
                compact
                lang={lang}
                onToast={onToast}
                label={isAr ? 'غلاف الكتاب' : 'Book Cover Image'}
                value={editingBook.cover_url || ''}
                onChange={(url) => setEditingBook({ ...editingBook, cover_url: url })}
              />

              <div className="adm-bilingual-group">
                <span className="adm-field-label">
                  {isAr ? 'التصنيفات المرتبطة (اختر تصنيفاً أو أكثر)' : 'Assigned Catalogs (select one or more)'}
                </span>
                <div className="adm-cat-chips">
                  {categories.map((cat) => {
                    const selected = editingBook.category_ids.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className={`adm-cat-chip ${selected ? 'selected' : ''}`}
                        onClick={() => {
                          const next = selected
                            ? editingBook.category_ids.filter((id) => id !== cat.id)
                            : [...editingBook.category_ids, cat.id];
                          setEditingBook({ ...editingBook, category_ids: next });
                        }}
                      >
                        <DynamicIcon name={cat.icon || 'BookOpen'} size={14} />
                        {isAr ? cat.name : (cat.name_en || cat.name)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="adm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(editingBook.is_visible)}
                  onChange={(e) => setEditingBook({ ...editingBook, is_visible: e.target.checked })}
                />
                <span>{isAr ? 'عرض هذا الكتاب في المتجر العام' : 'Visible on public storefront & catalog'}</span>
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingBook(null)}>
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className="btn btn-primary">
                  <CheckCircle2 size={16} />
                  {isAr ? 'حفظ التعديلات' : 'Save Book'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   E. Reviews / Testimonials + Per-Book Reader Ratings Moderation
   ========================================================================== */

export function ReviewsModerationTab({ bundle, reload, lang, onToast }) {
  const isAr = lang === 'ar';
  const [subTab, setSubTab] = useState('testimonials');
  const [previewItem, setPreviewItem] = useState(null);
  const [editingReview, setEditingReview] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const reviews = bundle.reviews || [];
  const bookRatings = bundle.bookRatings || [];

  const openNewReview = () => {
    setEditingReview({
      id: null,
      member_name_en: '',
      member_name_ar: '',
      member_role_en: '',
      member_role_ar: '',
      avatar_url: '',
      rating: 5,
      quote_en: '',
      quote_ar: '',
      status: 'approved',
      is_featured: false
    });
  };

  const saveReview = async (e) => {
    e.preventDefault();
    try {
      if (editingReview.id) {
        await api.admin.storefront.updateReview(editingReview.id, editingReview);
        onToast(isAr ? 'تم تحديث التقييم' : 'Review updated');
      } else {
        await api.admin.storefront.createReview(editingReview);
        onToast(isAr ? 'تمت إضافة التقييم بنجاح' : 'Review added successfully');
      }
      setEditingReview(null);
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const changeReviewStatus = async (rev, status) => {
    try {
      await api.admin.storefront.updateReview(rev.id, { status });
      onToast(
        status === 'approved'
          ? (isAr ? 'تم اعتماد التقييم وإظهاره' : 'Review approved & visible')
          : (isAr ? 'تم إخفاء التقييم' : 'Review hidden')
      );
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const toggleFeatured = async (rev) => {
    try {
      await api.admin.storefront.updateReview(rev.id, {
        is_featured: !rev.is_featured,
        status: 'approved'
      });
      onToast(isAr ? 'تم تحديث البطاقة الزرقاء المميزة' : 'Featured blue testimonial updated');
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const changeBookRatingStatus = async (br, status) => {
    try {
      await api.admin.storefront.updateBookRating(br.id, { status });
      onToast(
        status === 'approved'
          ? (isAr ? 'تم اعتماد مراجعة الكتاب' : 'Book review approved')
          : (isAr ? 'تم إخفاء مراجعة الكتاب' : 'Book review hidden')
      );
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.kind === 'testimonial') {
        await api.admin.storefront.deleteReview(confirmDelete.item.id);
      } else {
        await api.admin.storefront.deleteBookRating(confirmDelete.item.id);
      }
      onToast(isAr ? 'تم حذف التقييم نهائياً' : 'Review deleted');
      setConfirmDelete(null);
      await reload();
    } catch (err) {
      onToast(err?.message || 'Error');
    }
  };

  const statusBadge = (status) => {
    if (status === 'approved') return <span className="badge badge-available">{isAr ? 'معتمد / ظاهر' : 'Approved'}</span>;
    if (status === 'pending') return <span className="badge badge-reserved">{isAr ? 'بانتظار المراجعة' : 'Pending'}</span>;
    return <span className="badge badge-overdue">{isAr ? 'مخفي' : 'Hidden'}</span>;
  };

  return (
    <div className="adm-stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <Star />
            <span>
              <h3>{isAr ? 'إدارة ومراجعة آراء الأعضاء وتقييمات الكتب' : 'Reviews & Testimonials Moderation'}</h3>
              <p>
                {isAr
                  ? 'التقييمات المرسلة من الأعضاء تصل في حالة "بانتظار المراجعة" ولا تظهر في الواجهة إلا بعد الاعتماد'
                  : 'Member-submitted reviews arrive as Pending; only Approved reviews appear on the storefront'}
              </p>
            </span>
          </div>

          <div className="adm-row-actions">
            <span className="segmented">
              <button
                type="button"
                className={subTab === 'testimonials' ? 'active' : ''}
                onClick={() => setSubTab('testimonials')}
              >
                {isAr ? `آراء الصفحة الرئيسية (${reviews.length})` : `Homepage Testimonials (${reviews.length})`}
              </button>
              <button
                type="button"
                className={subTab === 'books' ? 'active' : ''}
                onClick={() => setSubTab('books')}
              >
                {isAr ? `مراجعات الكتب (${bookRatings.length})` : `Book Reviews (${bookRatings.length})`}
              </button>
            </span>

            {subTab === 'testimonials' && (
              <button type="button" className="btn btn-primary" onClick={openNewReview}>
                <Plus size={16} />
                {isAr ? 'إضافة رأي يدوياً' : 'Add Review'}
              </button>
            )}
          </div>
        </div>

        {subTab === 'testimonials' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{isAr ? 'العضو' : 'Member'}</th>
                  <th>{isAr ? 'التقييم' : 'Rating'}</th>
                  <th>{isAr ? 'النص' : 'Review Text'}</th>
                  <th>{isAr ? 'التاريخ' : 'Date'}</th>
                  <th>{isAr ? 'الحالة' : 'Status'}</th>
                  <th>{isAr ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => {
                  const displayName = isAr ? (r.member_name_ar || r.member_name_en) : (r.member_name_en || r.member_name_ar);
                  const quote = isAr ? (r.quote_ar || r.quote_en) : (r.quote_en || r.quote_ar);
                  return (
                    <tr key={r.id}>
                      <td>
                        <span className="staff-name">
                          {r.avatar_url ? (
                            <img
                              src={r.avatar_url}
                              alt={displayName}
                              style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }}
                            />
                          ) : (
                            <i>{(displayName || 'M').charAt(0)}</i>
                          )}
                          <span>
                            <b>{displayName}</b>
                            {r.is_featured && (
                              <small style={{ display: 'block', color: '#1e6bff', fontWeight: 700 }}>
                                ★ {isAr ? 'مميز (البطاقة الزرقاء)' : 'Featured Blue Card'}
                              </small>
                            )}
                          </span>
                        </span>
                      </td>
                      <td>
                        <span style={{ color: '#f59e0b', fontWeight: 800 }}>
                          {'★'.repeat(r.rating)}{'☆'.repeat(Math.max(0, 5 - r.rating))}
                        </span>
                      </td>
                      <td style={{ maxWidth: 340 }}>{quote}</td>
                      <td>{r.created_at ? String(r.created_at).slice(0, 10) : '—'}</td>
                      <td>{statusBadge(r.status)}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setPreviewItem(r)}
                            title={isAr ? 'معاينة' : 'Preview'}
                          >
                            <Eye size={14} />
                            {isAr ? 'معاينة' : 'Preview'}
                          </button>

                          {r.status !== 'approved' ? (
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => changeReviewStatus(r, 'approved')}
                            >
                              <CheckCircle2 size={14} />
                              {isAr ? 'اعتماد وإظهار' : 'Approve'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => changeReviewStatus(r, 'hidden')}
                            >
                              <EyeOff size={14} />
                              {isAr ? 'إخفاء' : 'Hide'}
                            </button>
                          )}

                          <button
                            type="button"
                            className={`btn ${r.is_featured ? 'btn-ai' : 'btn-secondary'}`}
                            onClick={() => toggleFeatured(r)}
                            title={isAr ? 'تعيين كبطاقة زرقاء مميزة' : 'Mark as Featured Blue Card'}
                          >
                            <Sparkles size={14} />
                            {isAr ? 'تمييز' : 'Featured'}
                          </button>

                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setEditingReview({ ...r })}
                          >
                            <Edit3 size={14} />
                          </button>

                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => setConfirmDelete({ kind: 'testimonial', item: r })}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{isAr ? 'العضو' : 'Member'}</th>
                  <th>{isAr ? 'الكتاب' : 'Book'}</th>
                  <th>{isAr ? 'التقييم' : 'Rating'}</th>
                  <th>{isAr ? 'المراجعة' : 'Review'}</th>
                  <th>{isAr ? 'الحالة' : 'Status'}</th>
                  <th>{isAr ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {bookRatings.map((br) => (
                  <tr key={br.id}>
                    <td>
                      <b>{br.user_name}</b>
                      <small className="block">{br.user_email}</small>
                    </td>
                    <td>{isAr ? br.book_title_ar : br.book_title_en}</td>
                    <td>
                      <span style={{ color: '#f59e0b', fontWeight: 800 }}>
                        {'★'.repeat(br.rating)}{'☆'.repeat(Math.max(0, 5 - br.rating))}
                      </span>
                    </td>
                    <td style={{ maxWidth: 320 }}>{br.review || '—'}</td>
                    <td>{statusBadge(br.status)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() =>
                            setPreviewItem({
                              member_name_en: br.user_name,
                              member_name_ar: br.user_name,
                              member_role_en: br.book_title_en,
                              member_role_ar: br.book_title_ar,
                              rating: br.rating,
                              quote_en: br.review || `${br.rating}/5 ★`,
                              quote_ar: br.review || `${br.rating}/5 ★`
                            })
                          }
                        >
                          <Eye size={14} />
                          {isAr ? 'معاينة' : 'Preview'}
                        </button>
                        {br.status !== 'approved' ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => changeBookRatingStatus(br, 'approved')}
                          >
                            <CheckCircle2 size={14} />
                            {isAr ? 'اعتماد' : 'Approve'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => changeBookRatingStatus(br, 'hidden')}
                          >
                            <EyeOff size={14} />
                            {isAr ? 'إخفاء' : 'Hide'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => setConfirmDelete({ kind: 'book', item: br })}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Storefront Card Preview Modal */}
      {previewItem && (
        <ReviewPreviewModal review={previewItem} lang={lang} onClose={() => setPreviewItem(null)} />
      )}

      {/* Add / Edit Testimonial Modal */}
      {editingReview && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setEditingReview(null)}>
          <form className="book-modal" onSubmit={saveReview}>
            <div className="modal-head">
              <div>
                <Star />
                <h2>
                  {editingReview.id
                    ? (isAr ? 'تعديل رأي العضو' : 'Edit Testimonial')
                    : (isAr ? 'إضافة رأي جديد يدوياً' : 'Add Testimonial Manually')}
                </h2>
              </div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setEditingReview(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <BilingualField
                label={isAr ? 'اسم العضو' : 'Member Name'}
                enValue={editingReview.member_name_en || ''}
                arValue={editingReview.member_name_ar || ''}
                onChangeEn={(v) => setEditingReview({ ...editingReview, member_name_en: v })}
                onChangeAr={(v) => setEditingReview({ ...editingReview, member_name_ar: v })}
              />
              <BilingualField
                label={isAr ? 'الصفة / الدور (اختياري)' : 'Role / Subtitle (Optional)'}
                enValue={editingReview.member_role_en || ''}
                arValue={editingReview.member_role_ar || ''}
                onChangeEn={(v) => setEditingReview({ ...editingReview, member_role_en: v })}
                onChangeAr={(v) => setEditingReview({ ...editingReview, member_role_ar: v })}
                placeholderEn="e.g. Graduate Researcher"
                placeholderAr="مثال: باحث دراسات عليا"
              />
              <div className="adm-grid-2" style={{ marginBottom: 14 }}>
                <label className="form-group">
                  <span>{isAr ? 'التقييم (1 - 5 نجوم)' : 'Star Rating (1 - 5)'}</span>
                  <select
                    value={editingReview.rating}
                    onChange={(e) => setEditingReview({ ...editingReview, rating: Number(e.target.value) })}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} ★</option>
                    ))}
                  </select>
                </label>

                <label className="form-group">
                  <span>{isAr ? 'الحالة' : 'Moderation Status'}</span>
                  <select
                    value={editingReview.status}
                    onChange={(e) => setEditingReview({ ...editingReview, status: e.target.value })}
                  >
                    <option value="approved">{isAr ? 'معتمد (ظاهر)' : 'Approved (Visible)'}</option>
                    <option value="pending">{isAr ? 'بانتظار المراجعة' : 'Pending'}</option>
                    <option value="hidden">{isAr ? 'مخفي' : 'Hidden'}</option>
                  </select>
                </label>
              </div>

              <ImageUploader
                compact
                lang={lang}
                onToast={onToast}
                label={isAr ? 'صورة العضو (اختياري)' : 'Member Avatar (Optional)'}
                value={editingReview.avatar_url || ''}
                onChange={(url) => setEditingReview({ ...editingReview, avatar_url: url })}
              />

              <BilingualField
                multiline
                rows={3}
                label={isAr ? 'نص الرأي / التجربة' : 'Testimonial Quote'}
                enValue={editingReview.quote_en || ''}
                arValue={editingReview.quote_ar || ''}
                onChangeEn={(v) => setEditingReview({ ...editingReview, quote_en: v })}
                onChangeAr={(v) => setEditingReview({ ...editingReview, quote_ar: v })}
              />

              <label className="adm-switch">
                <input
                  type="checkbox"
                  checked={Boolean(editingReview.is_featured)}
                  onChange={(e) => setEditingReview({ ...editingReview, is_featured: e.target.checked })}
                />
                <span>{isAr ? 'تمييز كبطاقة زرقاء أولى في الواجهة' : 'Mark as Featured (highlighted blue card)'}</span>
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingReview(null)}>
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className="btn btn-primary">
                  <CheckCircle2 size={16} />
                  {isAr ? 'حفظ التقييم' : 'Save Review'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <ConfirmModal
          title={isAr ? 'تأكيد حذف التقييم' : 'Confirm Delete Review'}
          message={
            isAr
              ? 'هل أنت متأكد من حذف هذا التقييم نهائياً؟ لا يمكن التراجع عن هذا الإجراء.'
              : 'Are you sure you want to permanently delete this review? This action cannot be undone.'
          }
          confirmLabel={isAr ? 'حذف نهائي' : 'Delete'}
          cancelLabel={isAr ? 'إلغاء' : 'Cancel'}
          onConfirm={executeDelete}
          onClose={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

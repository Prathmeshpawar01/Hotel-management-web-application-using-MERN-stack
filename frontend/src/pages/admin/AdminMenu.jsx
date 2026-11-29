import { useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useAction from '../../hooks/useAction';
import {
  createCategory, createFoodItem, deleteCategory, deleteFoodItem, listCategoriesAdmin, listFoodItemsAdmin, updateCategory, updateFoodItem,
} from '../../api/adminApi';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import AsyncContent from '../../components/common/AsyncContent';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import VegMark from '../../components/common/VegMark';
import FormField from '../../components/forms/FormField';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import FilterBar from '../../components/admin/FilterBar';
import FormDialog from '../../components/admin/FormDialog';
import ImageField from '../../components/admin/ImageField';
import Toggle from '../../components/admin/Toggle';
import { actionButton, table, tableWrap, td, th } from '../../components/admin/table';
import { formatCurrency } from '../../utils/format';
import { splitList } from '../../utils/validators';

const EMPTY_ITEM = { name: '', description: '', image: '', price: '', category: '', isVeg: true, isAvailable: true, isPopular: false, dietaryTags: '', allergens: '' };
const EMPTY_CATEGORY = { name: '', description: '', sortOrder: '0', isActive: true };

export default function AdminMenu() {
  const categories = useFetch(listCategoriesAdmin, []);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const items = useFetch(
    () => listFoodItemsAdmin({ category: categoryFilter === 'all' ? undefined : categoryFilter, search: search || undefined }),
    [categoryFilter, search]
  );
  const { busyKey, run } = useAction();

  // Item form
  const [itemEditing, setItemEditing] = useState(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  // Category form
  const [catEditing, setCatEditing] = useState(null);
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'item' | 'category', record }

  const reloadAll = () => {
    categories.reload();
    items.reload();
  };

  function openItem(item) {
    setErrors({});
    setItemEditing(item || {});
    setItemForm(
      item
        ? { ...item, image: item.image || '', price: String(item.price), category: item.category?._id || '', dietaryTags: item.dietaryTags.join(', '), allergens: item.allergens.join(', ') }
        : { ...EMPTY_ITEM, category: categories.data?.[0]?._id || '' }
    );
  }

  function openCategory(category) {
    setErrors({});
    setCatEditing(category || {});
    setCatForm(category ? { ...category, description: category.description || '', sortOrder: String(category.sortOrder ?? 0) } : EMPTY_CATEGORY);
  }

  async function saveWith(action, successMessage, close) {
    setSaving(true);
    try {
      await action();
      toast.success(successMessage);
      close();
      reloadAll();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function saveItem() {
    const payload = {
      name: itemForm.name.trim(), description: itemForm.description.trim(), image: itemForm.image || '', price: Number(itemForm.price),
      category: itemForm.category, isVeg: itemForm.isVeg, isAvailable: itemForm.isAvailable, isPopular: itemForm.isPopular,
      dietaryTags: splitList(itemForm.dietaryTags), allergens: splitList(itemForm.allergens),
    };
    const editing = itemEditing._id;
    saveWith(() => (editing ? updateFoodItem(editing, payload) : createFoodItem(payload)), editing ? 'Dish updated.' : 'Dish added.', () => setItemEditing(null));
  }

  function saveCategory() {
    const payload = { name: catForm.name.trim(), description: catForm.description.trim() || undefined, sortOrder: Number(catForm.sortOrder) || 0, isActive: catForm.isActive };
    const editing = catEditing._id;
    saveWith(() => (editing ? updateCategory(editing, payload) : createCategory(payload)), editing ? 'Category updated.' : 'Category added.', () => setCatEditing(null));
  }

  async function quickToggleItem(item, field) {
    const { ok } = await run(`${item._id}-${field}`, () => updateFoodItem(item._id, { [field]: !item[field] }));
    if (ok) items.reload();
  }

  async function confirmDelete() {
    const { kind, record } = deleteTarget;
    const { ok } = await run(`delete-${record._id}`, () => (kind === 'item' ? deleteFoodItem(record._id) : deleteCategory(record._id)), kind === 'item' ? 'Dish deleted.' : 'Category deleted.');
    if (ok) reloadAll();
    setDeleteTarget(null);
  }

  const categoryTabs = [{ value: 'all', label: 'All dishes' }, ...(categories.data || []).map((c) => ({ value: c.slug, label: c.isActive ? c.name : `${c.name} (hidden)` }))];
  const setI = (name) => (e) => setItemForm((f) => ({ ...f, [name]: e.target.value }));

  return (
    <>
      <AdminPageHeader title="Menu" description="Turn a dish off when the kitchen runs out. Guests see it as not available and cannot order it."
        actions={<>
          <button type="button" className="btn btn-outline" onClick={() => openCategory(null)}><Plus className="h-4 w-4" aria-hidden="true" /> Add category</button>
          <button type="button" className="btn btn-dark" onClick={() => openItem(null)} disabled={!categories.data?.length}><Plus className="h-4 w-4" aria-hidden="true" /> Add dish</button>
        </>} />

      <section aria-labelledby="cat-heading" className="mb-8">
        <h2 id="cat-heading" className="mb-3 text-2xl">Categories</h2>
        <AsyncContent loading={categories.loading} error={categories.error} onRetry={categories.reload}
          isEmpty={categories.data?.length === 0} empty={{ title: 'No categories yet', message: 'Add a category before adding dishes.' }}>
          <ul className="flex flex-wrap gap-3">
            {categories.data?.map((c) => (
              <li key={c._id} className={`flex items-center gap-3 rounded-lg border bg-white px-4 py-2 text-sm ${c.isActive ? 'border-line' : 'border-dashed border-line text-muted'}`}>
                <span className="font-medium">{c.name}</span>
                {!c.isActive && <span className="text-xs">hidden</span>}
                <button type="button" className="text-xs font-semibold text-marigold-deep hover:underline" onClick={() => openCategory(c)}>Edit</button>
                <button type="button" className="text-xs font-semibold text-chili hover:underline" onClick={() => setDeleteTarget({ kind: 'category', record: c })}>Delete</button>
              </li>
            ))}
          </ul>
        </AsyncContent>
      </section>

      <h2 className="mb-3 text-2xl">Dishes</h2>
      <FilterBar tabs={categoryTabs} value={categoryFilter} onTabChange={setCategoryFilter} searchPlaceholder="Search dishes" onSearch={setSearch} />
      <AsyncContent loading={items.loading} error={items.error} onRetry={items.reload}
        isEmpty={items.data?.items.length === 0} empty={{ title: 'No dishes found', message: 'Try another category or search.' }}>
        <div className={tableWrap}>
          <table className={table}>
            <thead>
              <tr><th className={th}>Dish</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Available</th><th className={th}>Popular</th><th className={th}>Actions</th></tr>
            </thead>
            <tbody>
              {items.data?.items.map((item) => (
                <tr key={item._id}>
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <ImageWithFallback src={item.image} alt="" className="h-12 w-16 shrink-0 rounded" />
                      <div>
                        <p className="flex items-center gap-2 font-medium"><VegMark isVeg={item.isVeg} /> {item.name}</p>
                        {item.allergens.length > 0 && <p className="text-xs text-muted">Contains: {item.allergens.join(', ')}</p>}
                      </div>
                    </div>
                  </td>
                  <td className={td}>{item.category?.name}</td>
                  <td className={td}>{formatCurrency(item.price)}</td>
                  <td className={td}><Toggle checked={item.isAvailable} label={`${item.name} available`} hideLabel disabled={busyKey === `${item._id}-isAvailable`} onChange={() => quickToggleItem(item, 'isAvailable')} /></td>
                  <td className={td}><Toggle checked={item.isPopular} label={`${item.name} popular`} hideLabel disabled={busyKey === `${item._id}-isPopular`} onChange={() => quickToggleItem(item, 'isPopular')} /></td>
                  <td className={td}>
                    <div className="flex gap-2">
                      <button type="button" className={actionButton} onClick={() => openItem(item)}>Edit</button>
                      <button type="button" className={`${actionButton} text-chili`} onClick={() => setDeleteTarget({ kind: 'item', record: item })}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AsyncContent>

      <FormDialog open={Boolean(itemEditing)} title={itemEditing?._id ? `Edit ${itemEditing.name}` : 'Add dish'} wide busy={saving} onClose={() => setItemEditing(null)} onSubmit={saveItem}>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="fi-name" label="Name" value={itemForm.name} onChange={setI('name')} error={errors.name} />
          <FormField id="fi-price" label="Price (₹)" type="number" min="1" value={itemForm.price} onChange={setI('price')} error={errors.price} />
          <FormField id="fi-cat" label="Category" error={errors.category}>
            <select id="fi-cat" value={itemForm.category} onChange={setI('category')} className="field">
              {categories.data?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </FormField>
          <fieldset>
            <legend className="label">Type</legend>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="radio" checked={itemForm.isVeg} onChange={() => setItemForm((f) => ({ ...f, isVeg: true }))} className="accent-leaf" /> Vegetarian</label>
              <label className="flex items-center gap-2"><input type="radio" checked={!itemForm.isVeg} onChange={() => setItemForm((f) => ({ ...f, isVeg: false }))} className="accent-chili" /> Non-vegetarian</label>
            </div>
          </fieldset>
        </div>
        <div>
          <label htmlFor="fi-desc" className="label">Description</label>
          <textarea id="fi-desc" rows={3} value={itemForm.description} onChange={setI('description')} className={`field ${errors.description ? 'border-chili' : ''}`} />
          {errors.description && <p className="mt-1 text-xs text-chili">{errors.description}</p>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="fi-allergens" label="Allergens" value={itemForm.allergens} onChange={setI('allergens')} error={errors.allergens} hint="Comma separated, e.g. Dairy, Nuts" />
          <FormField id="fi-tags" label="Dietary notes" value={itemForm.dietaryTags} onChange={setI('dietaryTags')} error={errors.dietaryTags} hint="Comma separated, e.g. Gluten-free, Vegan" />
        </div>
        <ImageField label="Photo" value={itemForm.image} onChange={(image) => setItemForm((f) => ({ ...f, image }))} error={errors.image} />
        <div className="flex flex-wrap gap-6">
          <Toggle checked={itemForm.isAvailable} label="Available today" onChange={(v) => setItemForm((f) => ({ ...f, isAvailable: v }))} />
          <Toggle checked={itemForm.isPopular} label="Show as popular" onChange={(v) => setItemForm((f) => ({ ...f, isPopular: v }))} />
        </div>
      </FormDialog>

      <FormDialog open={Boolean(catEditing)} title={catEditing?._id ? `Edit ${catEditing.name}` : 'Add category'} busy={saving} onClose={() => setCatEditing(null)} onSubmit={saveCategory}>
        <FormField id="fc-name" label="Name" value={catForm.name} onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))} error={errors.name}
          hint={catEditing?.slug === 'party-kitchen' ? 'Renaming Party Kitchen changes its web address; dishes in it then become orderable from the cart.' : undefined} />
        <FormField id="fc-desc" label="Description (optional)" value={catForm.description} onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))} error={errors.description} />
        <FormField id="fc-order" label="Display order" type="number" min="0" value={catForm.sortOrder} onChange={(e) => setCatForm((f) => ({ ...f, sortOrder: e.target.value }))} hint="Lower numbers appear first" />
        <Toggle checked={catForm.isActive} label="Shown to guests" onChange={(v) => setCatForm((f) => ({ ...f, isActive: v }))} />
      </FormDialog>

      <ConfirmDialog open={Boolean(deleteTarget)} title={deleteTarget?.kind === 'item' ? 'Delete this dish?' : 'Delete this category?'} confirmLabel="Delete" danger
        busy={busyKey === `delete-${deleteTarget?.record._id}`} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete}>
        {deleteTarget?.kind === 'item'
          ? `${deleteTarget.record.name} will be removed from the menu. Past orders keep their own copy.`
          : deleteTarget && `${deleteTarget.record.name} can only be deleted when it has no dishes.`}
      </ConfirmDialog>
    </>
  );
}

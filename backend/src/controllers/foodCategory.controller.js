import FoodCategory from '../models/FoodCategory.js';
import FoodItem from '../models/FoodItem.js';
import ApiError from '../utils/ApiError.js';
import { slugify } from '../utils/query.js';
import { wantsAdminView } from '../middleware/authenticate.js';

/** GET /api/food-categories  (public; admins may add ?includeInactive=true) */
export async function listCategories(req, res) {
  const filter = wantsAdminView(req) ? {} : { isActive: true };
  const categories = await FoodCategory.find(filter).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, data: categories });
}

/** POST /api/food-categories  (admin) */
export async function createCategory(req, res) {
  const category = await FoodCategory.create({ ...req.body, slug: slugify(req.body.name) });
  res.status(201).json({ success: true, message: 'Category created.', data: category });
}

/** PATCH /api/food-categories/:id  (admin) */
export async function updateCategory(req, res) {
  const update = { ...req.body };
  if (update.name) update.slug = slugify(update.name);

  const category = await FoodCategory.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!category) throw new ApiError(404, 'Category not found.', 'CATEGORY_NOT_FOUND');
  res.json({ success: true, message: 'Category updated.', data: category });
}

/** DELETE /api/food-categories/:id  (admin) - only empty categories can be deleted. */
export async function deleteCategory(req, res) {
  const category = await FoodCategory.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.', 'CATEGORY_NOT_FOUND');

  if (await FoodItem.exists({ category: category._id })) {
    throw new ApiError(409, 'This category still has menu items. Move or delete them first, or deactivate the category.', 'CATEGORY_NOT_EMPTY');
  }

  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted.' });
}

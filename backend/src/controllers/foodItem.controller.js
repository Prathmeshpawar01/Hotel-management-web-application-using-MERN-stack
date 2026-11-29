import FoodCategory from '../models/FoodCategory.js';
import FoodItem from '../models/FoodItem.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex, getPagination, pageResult } from '../utils/query.js';
import { wantsAdminView } from '../middleware/authenticate.js';

const CATEGORY_FIELDS = 'name slug';

/**
 * GET /api/food-items  (public)
 * Filters: category (slug), veg, popular, available, search, page, limit.
 * Items in inactive categories are hidden from customers.
 */
export async function listFoodItems(req, res) {
  const q = req.validatedQuery;
  const adminView = wantsAdminView(req);
  const paging = getPagination(q, { defaultLimit: 48 });
  const filter = {};

  if (q.category) {
    const category = await FoodCategory.findOne({ slug: q.category });
    if (!category || (!adminView && !category.isActive)) {
      return res.json({ success: true, data: pageResult([], 0, paging) });
    }
    filter.category = category._id;
  } else if (!adminView) {
    filter.category = { $in: await FoodCategory.find({ isActive: true }).distinct('_id') };
  }

  if (q.veg) filter.isVeg = q.veg === 'true';
  if (q.popular === 'true') filter.isPopular = true;
  if (q.available === 'true') filter.isAvailable = true;
  if (q.search) {
    const pattern = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }];
  }

  const [items, total] = await Promise.all([
    FoodItem.find(filter)
      .populate('category', CATEGORY_FIELDS)
      .sort({ isAvailable: -1, name: 1 })
      .skip(paging.skip)
      .limit(paging.limit),
    FoodItem.countDocuments(filter),
  ]);

  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** GET /api/food-items/:id  (public) */
export async function getFoodItem(req, res) {
  const item = await FoodItem.findById(req.params.id).populate('category', `${CATEGORY_FIELDS} isActive`);
  if (!item || (!item.category?.isActive && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'This menu item does not exist.', 'FOOD_ITEM_NOT_FOUND');
  }
  res.json({ success: true, data: item });
}

async function assertCategoryExists(categoryId) {
  if (categoryId && !(await FoodCategory.exists({ _id: categoryId }))) {
    throw new ApiError(400, 'Choose a valid category.', 'VALIDATION_ERROR', [{ field: 'category', message: 'Category not found' }]);
  }
}

/** POST /api/food-items  (admin) */
export async function createFoodItem(req, res) {
  await assertCategoryExists(req.body.category);
  const item = await FoodItem.create(req.body);
  await item.populate('category', CATEGORY_FIELDS);
  res.status(201).json({ success: true, message: 'Menu item created.', data: item });
}

/** PATCH /api/food-items/:id  (admin) */
export async function updateFoodItem(req, res) {
  await assertCategoryExists(req.body.category);
  const item = await FoodItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate(
    'category',
    CATEGORY_FIELDS
  );
  if (!item) throw new ApiError(404, 'Menu item not found.', 'FOOD_ITEM_NOT_FOUND');
  res.json({ success: true, message: 'Menu item updated.', data: item });
}

/**
 * DELETE /api/food-items/:id  (admin)
 * Past orders keep their own copy of the name and price, so deleting is safe for history.
 */
export async function deleteFoodItem(req, res) {
  const item = await FoodItem.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Menu item not found.', 'FOOD_ITEM_NOT_FOUND');
  res.json({ success: true, message: 'Menu item deleted.' });
}

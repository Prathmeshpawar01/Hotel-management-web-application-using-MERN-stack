import Service from '../models/Service.js';
import ApiError from '../utils/ApiError.js';
import { slugify } from '../utils/query.js';
import { wantsAdminView } from '../middleware/authenticate.js';

/** GET /api/services  (public: active services only, so we only advertise what exists) */
export async function listServices(req, res) {
  const filter = wantsAdminView(req) ? {} : { isActive: true };
  const services = await Service.find(filter).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, data: services });
}

/** GET /api/services/:slug  (public) */
export async function getService(req, res) {
  const service = await Service.findOne({ slug: req.params.slug });
  if (!service || (!service.isActive && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'This service is not available at the hotel.', 'SERVICE_NOT_FOUND');
  }
  res.json({ success: true, data: service });
}

/** POST /api/services  (admin) */
export async function createService(req, res) {
  const service = await Service.create({ ...req.body, slug: slugify(req.body.name) });
  res.status(201).json({ success: true, message: 'Service created.', data: service });
}

/** PATCH /api/services/:id  (admin) */
export async function updateService(req, res) {
  const update = { ...req.body };
  if (update.name) update.slug = slugify(update.name);
  const service = await Service.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!service) throw new ApiError(404, 'Service not found.', 'SERVICE_NOT_FOUND');
  res.json({ success: true, message: 'Service updated.', data: service });
}

/** DELETE /api/services/:id  (admin) */
export async function deleteService(req, res) {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) throw new ApiError(404, 'Service not found.', 'SERVICE_NOT_FOUND');
  res.json({ success: true, message: 'Service deleted.' });
}

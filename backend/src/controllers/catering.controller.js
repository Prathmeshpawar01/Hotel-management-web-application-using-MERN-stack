import CateringRequest from '../models/CateringRequest.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex, getPagination, pageResult } from '../utils/query.js';
import { cancelCateringByCustomer, createCateringRequest, updateCateringByAdmin } from '../services/catering.service.js';

/** POST /api/catering  (customer) */
export async function create(req, res) {
  const request = await createCateringRequest(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Catering request sent. Our team will contact you with a quote.',
    data: request,
  });
}

/** GET /api/catering/mine  (own requests only) */
export async function listMine(req, res) {
  const filter = { user: req.user._id };
  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    CateringRequest.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    CateringRequest.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** GET /api/catering/:id  (owner or admin) */
export async function getOne(req, res) {
  const isAdmin = req.user.role === 'admin';
  const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };
  let query = CateringRequest.findOne(filter);
  if (isAdmin) query = query.populate('user', 'name email phone');
  const request = await query;
  if (!request) throw new ApiError(404, 'Catering request not found.', 'CATERING_NOT_FOUND');
  res.json({ success: true, data: request });
}

/** POST /api/catering/:id/cancel  (owner, while still open) */
export async function cancel(req, res) {
  const request = await cancelCateringByCustomer(req.user, req.params.id);
  res.json({ success: true, message: 'Your catering request has been cancelled.', data: request });
}

/** GET /api/catering  (admin) */
export async function listAll(req, res) {
  const { status, search } = req.validatedQuery;
  const filter = {};
  if (status) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    const userIds = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).distinct('_id');
    filter.$or = [{ requestCode: pattern }, { user: { $in: userIds } }];
  }
  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    CateringRequest.find(filter).populate('user', 'name email phone').sort({ eventDate: 1 }).skip(paging.skip).limit(paging.limit),
    CateringRequest.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** PATCH /api/catering/:id  (admin) - status, quotedAmount, adminNotes */
export async function update(req, res) {
  const request = await updateCateringByAdmin(req.params.id, req.body);
  await request.populate('user', 'name email phone');
  res.json({ success: true, message: 'Catering request updated.', data: request });
}

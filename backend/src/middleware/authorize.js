import ApiError from '../utils/ApiError.js';

/**
 * Allows the request only if the logged-in user has one of the given roles.
 * Always use after `authenticate`. Example: router.use(authenticate, authorize('admin'))
 */
export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Please log in to continue.', 'NOT_AUTHENTICATED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to do this.', 'FORBIDDEN'));
    }
    next();
  };
}

// One error shape for the whole API (Lecture 10, section 13):
// { "error": { "code": "NOT_FOUND", "message": "...", "details": { ... } } }
export function sendError(res, status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return res.status(status).json({ error });
}

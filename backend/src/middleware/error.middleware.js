export function notFound(req, res) {
  res.status(404).json({ success: false, message: "Resource not found" });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  const payload = {
    success: false,
    message: status === 500 ? "An unexpected server error occurred" : error.message
  };
  if (process.env.NODE_ENV !== "production" && error.detail) payload.detail = error.detail;
  console.error(error);
  res.status(status).json(payload);
}

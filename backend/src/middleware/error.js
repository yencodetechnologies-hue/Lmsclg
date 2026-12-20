export function notFound(req, res) { res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` }) }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status ?? 500
  if (status >= 500) console.error(err)
  res.status(status).json({ message: status >= 500 ? 'Server error' : err.message })
}
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

export class AppError extends Error {
  constructor(status, publicMessage, errors) {
    super(publicMessage)
    this.status = status
    this.errors = errors
  }
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON' })
  }

  if (error instanceof URIError && error.status === 400) {
    return res.status(400).json({ success: false, message: 'Invalid URL encoding.' })
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large.' })
  }
  if (error.type === 'charset.unsupported' || error.type === 'encoding.unsupported') {
    return res.status(415).json({ success: false, message: 'Unsupported request encoding.' })
  }

  if (error instanceof AppError && Number.isInteger(error.status) &&
      error.status >= 400 && error.status <= 599) {
    return res.status(error.status).json({ success: false, message: error.message, errors: error.errors })
  }

  console.error('Unexpected error handling an HTTP request')
  res.status(500).json({ success: false, message: 'Internal server error' })
}

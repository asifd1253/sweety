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

  if (error instanceof AppError && Number.isInteger(error.status) &&
      error.status >= 400 && error.status <= 599) {
    return res.status(error.status).json({ success: false, message: error.message, errors: error.errors })
  }

  console.error('Unexpected error handling an HTTP request')
  res.status(500).json({ success: false, message: 'Internal server error' })
}

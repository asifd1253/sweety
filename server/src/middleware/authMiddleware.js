import { verifyAccessToken } from '../utils/jwt.js'
import { AppError } from './errorHandler.js'

export function requireAuth(req, res, next) {
  const match = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')
  const id = match && verifyAccessToken(match[1])
  if (!id) throw new AppError(401, 'Authentication required. Please log in.')

  req.user = { id }
  next()
}

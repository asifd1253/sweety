import { verifyAccessToken } from '../utils/jwt.js'
import { findPublicUserById } from '../services/authService.js'
import { AppError } from './errorHandler.js'

export async function requireAuth(req, res, next) {
  const match = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')
  const id = match && verifyAccessToken(match[1])
  const user = id && await findPublicUserById(id)
  if (!user) throw new AppError(401, 'Authentication required. Please log in.')

  req.user = user
  next()
}

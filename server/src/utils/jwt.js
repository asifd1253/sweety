import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function generateAccessToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: env.JWT_EXPIRES_IN,
  })
}

export function verifyAccessToken(token) {
  try {
    const { sub, exp } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
    if (!Number.isSafeInteger(exp) || typeof sub !== 'string' || !/^[1-9]\d{0,9}$/.test(sub)) {
      return null
    }
    const id = Number(sub)
    return id <= 2147483647 ? id : null
  } catch {
    return null
  }
}

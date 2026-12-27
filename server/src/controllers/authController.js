import { validate } from '../validators/validate.js'
import { loginSchema, registerSchema } from '../validators/authValidator.js'
import { findPublicUserById, registerUser, verifyCredentials } from '../services/authService.js'
import { generateAccessToken } from '../utils/jwt.js'
import { AppError } from '../middleware/errorHandler.js'

export async function register(req, res) {
  const input = validate(registerSchema, req.body)
  const user = await registerUser(input)
  res.status(201).json({ success: true, message: 'Registration successful', data: { user } })
}

export async function login(req, res) {
  const input = validate(loginSchema, req.body)
  const user = await verifyCredentials(input)
  const token = generateAccessToken(user.id)
  res.json({ success: true, message: 'Login successful', data: { user, token } })
}

export async function getCurrentUser(req, res) {
  const user = await findPublicUserById(req.user.id)
  if (!user) throw new AppError(401, 'Authentication required. Please log in.')
  res.json({ success: true, data: { user } })
}

import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import { pool } from '../config/db.js'
import { AppError } from '../middleware/errorHandler.js'
import { hashPassword } from '../utils/password.js'

// Keep the bcrypt comparison on the unknown-email path too.
const dummyHash = hashPassword(randomBytes(32))

export async function registerUser({ name, email, password }) {
  const hash = await hashPassword(password)
  try {
    const { rows } = await pool.query(
      'INSERT INTO public.users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name, email, hash],
    )
    return rows[0]
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_unique') {
      throw new AppError(409, 'An account with this email already exists.')
    }
    throw error
  }
}

async function findUserByEmail(email) {
  const { rows } = await pool.query(
    'SELECT id, name, email, password_hash FROM public.users WHERE email = $1',
    [email],
  )
  return rows[0]
}

export async function verifyCredentials({ email, password }) {
  const user = await findUserByEmail(email)
  const matches = await bcrypt.compare(password, user?.password_hash ?? await dummyHash)
  if (!user || !matches) {
    throw new AppError(401, 'Invalid email or password.')
  }
  return { id: user.id, name: user.name, email: user.email }
}

export async function findPublicUserById(id) {
  const { rows } = await pool.query(
    'SELECT id, name, email FROM public.users WHERE id = $1',
    [id],
  )
  return rows[0]
}

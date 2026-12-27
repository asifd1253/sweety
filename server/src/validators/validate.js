import { AppError } from '../middleware/errorHandler.js'

export function validate(schema, body, source = 'body') {
  const result = schema.safeParse(body)
  if (result.success) return result.data

  const errors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (field) errors[field] ??= issue.message
    else if (issue.code === 'unrecognized_keys') errors[source] = 'Please remove unexpected fields.'
    else errors.body = 'Please send a JSON object.'
  }
  throw new AppError(400, 'Please correct the highlighted fields.', errors)
}

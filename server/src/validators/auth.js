const { z } = require('zod');

// Trim and lowercase first, then check the email format.
// The { error } option sets the message when the field is missing or not a string.
const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Invalid email address'));

// z.object() drops keys it does not know, so a "role" sent by the client is removed
// before it reaches the controller. Public registration can never create an admin.
const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  email,
  // bcrypt only uses the first 72 bytes of a password, so longer ones are rejected
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema };

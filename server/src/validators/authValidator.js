import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters long' }),
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters long' }),
  role: z.enum(['student', 'organizer', 'admin']).default('student'),
  collegeId: z.string().min(3, { message: 'College ID must be at least 3 characters long' }),
  department: z.string().min(2, { message: 'Department must be at least 2 characters long' })
});

export const loginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(1, { message: 'Password is required' })
});

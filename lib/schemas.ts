import { z } from 'zod';

export const LoginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password required'),
});

export const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  workspaceName: z.string().min(2, 'Workspace name must be at least 2 characters'),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const FeedbackCreateSchema = z.object({
  content: z.string().min(1, 'Content required').max(5000),
  channel: z.string().min(1, 'Channel required'),
  customerLabel: z.string().optional(),
  company: z.string().optional(),
  country: z.string().optional(),
  sourceRef: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  status: z.enum(['NEW', 'REVIEWED', 'ACTIONED']).optional(),
});

export const FeedbackUpdateSchema = z.object({
  status: z.enum(['NEW', 'REVIEWED', 'ACTIONED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  customerLabel: z.string().optional(),
  company: z.string().optional(),
  country: z.string().optional(),
  action: z.enum(['reclassify']).optional(),
});

export const ThemeCreateSchema = z.object({
  name: z.string().min(1, 'Theme name required').max(100),
  description: z.string().optional(),
});

export const ThemeUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
});

export const WorkspaceUpdateSchema = z.object({
  name: z.string().min(2, 'Workspace name must be at least 2 characters').max(100),
  logo: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

export const ReportCreateSchema = z.object({
  title: z.string().min(1, 'Title required').max(200),
  periodStart: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Valid date required')),
  periodEnd: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Valid date required')),
});

export const UserRoleUpdateSchema = z.object({
  userId: z.string().min(1, 'userId required'),
  role: z.enum(['ADMIN', 'ANALYST', 'VIEWER']),
});

export const InviteSchema = z.object({
  email: z.string().email('Valid email required'),
  role: z.enum(['ADMIN', 'ANALYST', 'VIEWER']),
});

export const AcceptInviteSchema = z.object({
  token: z.string().min(1, 'Invitation token required'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const FeedbackImportSchema = z.object({
  items: z.array(z.object({
    content: z.string().min(1),
    channel: z.string().optional(),
    customerLabel: z.string().optional(),
    customer_label: z.string().optional(),
    company: z.string().optional(),
    country: z.string().optional(),
  })).min(1, 'At least one item required').max(500, 'Maximum 500 items per import'),
});

export const AskSchema = z.object({
  question: z.string().min(1, 'Question required').max(1000),
});

// Helper to parse and return standard error response
export function parseBody<T>(schema: z.ZodSchema<T>, data: unknown): { data: T } | { error: string; details: Record<string, string[]> } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details: Record<string, string[]> = {};
    result.error.errors.forEach(err => {
      const key = err.path.join('.') || 'root';
      if (!details[key]) details[key] = [];
      details[key].push(err.message);
    });
    return { error: 'Validation failed', details };
  }
  return { data: result.data };
}

import { GlobalRole, KstRole, UserStatus } from '@prisma/client';
import { z } from 'zod';
import { KST_ID_PATTERN } from '../../common/constants/roles';

const roleArraySchema = z
  .array(z.nativeEnum(KstRole))
  .min(1)
  .max(3)
  .transform((roles) => Array.from(new Set(roles)));

export const userRolesSchema = z.record(z.string().regex(KST_ID_PATTERN), roleArraySchema);

export const userListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const createUserSchema = z.object({
  username: z.string().min(3),
  email: z.string().email().nullable().optional(),
  password: z.string().min(6),
  name: z.string().min(1),
  pictureUri: z.string().url().nullable().optional(),
  globalRole: z.nativeEnum(GlobalRole).default(GlobalRole.NONE),
  roles: userRolesSchema.default({}),
});

export const updateUserSchema = z
  .object({
    email: z.string().email().nullable().optional(),
    password: z.string().min(6).optional(),
    name: z.string().min(1).optional(),
    pictureUri: z.string().url().nullable().optional(),
    globalRole: z.nativeEnum(GlobalRole).optional(),
    status: z.nativeEnum(UserStatus).optional(),
    roles: userRolesSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Minimal satu field harus dikirim');

import { KstStatus } from '@prisma/client';
import { z } from 'zod';
import { KST_ID_PATTERN } from '../../common/constants/roles';

export const kstIdParamSchema = z.object({
  id: z.string().regex(KST_ID_PATTERN),
});

export const kstListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().optional(),
  status: z.nativeEnum(KstStatus).optional(),
});

export const createKstSchema = z.object({
  id: z.string().regex(KST_ID_PATTERN),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  backendUrl: z.string().url(),
  websiteUrl: z.string().url().nullable().optional(),
  iconUri: z.string().url().nullable().optional(),
  status: z.nativeEnum(KstStatus).default(KstStatus.ACTIVE),
});

export const updateKstSchema = z
  .object({
    name: z.string().min(1).optional(),
    description: z.string().nullable().optional(),
    backendUrl: z.string().url().optional(),
    websiteUrl: z.string().url().nullable().optional(),
    iconUri: z.string().url().nullable().optional(),
    status: z.nativeEnum(KstStatus).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Minimal satu field harus dikirim');

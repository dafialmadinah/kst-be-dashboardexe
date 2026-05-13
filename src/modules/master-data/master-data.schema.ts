import { ProjectStatus, ResearchOutputType } from '@prisma/client';
import { z } from 'zod';
import { KST_ID_PATTERN } from '../../common/constants/roles';

const kstIdSchema = z.string().regex(KST_ID_PATTERN);

export const masterListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  kstId: kstIdSchema.optional(),
  search: z.string().trim().optional(),
  year: z.coerce.number().int().min(1900).max(3000).optional(),
});

export const masterIdParamSchema = z.object({
  id: z.string().uuid(),
});

const yearSchema = z.number().int().min(1900).max(3000).nullable().optional();

export const createProjectSchema = z.object({
  kstId: kstIdSchema,
  title: z.string().min(1),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.DRAFT),
  year: yearSchema,
});

export const updateProjectSchema = createProjectSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Minimal satu field harus dikirim',
});

export const createPartnerSchema = z.object({
  kstId: kstIdSchema,
  name: z.string().min(1),
  type: z.string().nullable().optional(),
});

export const updatePartnerSchema = createPartnerSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Minimal satu field harus dikirim',
});

export const createProductSchema = z.object({
  kstId: kstIdSchema,
  name: z.string().min(1),
  commercializationStatus: z.string().nullable().optional(),
});

export const updateProductSchema = createProductSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Minimal satu field harus dikirim',
});

export const createResearchOutputSchema = z.object({
  kstId: kstIdSchema,
  type: z.nativeEnum(ResearchOutputType),
  title: z.string().min(1),
  year: yearSchema,
});

export const updateResearchOutputSchema = createResearchOutputSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim',
  });

export const createSustainabilityIndicatorSchema = z.object({
  kstId: kstIdSchema,
  name: z.string().min(1),
  value: z.number(),
  unit: z.string().nullable().optional(),
  year: yearSchema,
});

export const updateSustainabilityIndicatorSchema = createSustainabilityIndicatorSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim',
  });

import { GlobalRole, KstRole } from '@prisma/client';

export const GLOBAL_ROLES = [GlobalRole.SUPER_ADMIN, GlobalRole.MANAGEMENT, GlobalRole.NONE] as const;
export const KST_ROLES = [KstRole.ADMIN, KstRole.OPERATOR, KstRole.VIEWER] as const;

export const KST_ID_PATTERN = /^kst[0-9]+$/;

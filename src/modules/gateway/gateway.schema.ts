import { z } from 'zod';
import { KST_ID_PATTERN } from '../../common/constants/roles';

export const gatewayKstParamSchema = z
  .object({
    kstId: z.string().regex(KST_ID_PATTERN),
  })
  .passthrough();

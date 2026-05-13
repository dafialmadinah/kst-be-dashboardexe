import { GLOBAL_ROLES, KST_ROLES } from '../../common/constants/roles';

export const roleService = {
  list() {
    return {
      globalRoles: [...GLOBAL_ROLES],
      kstRoles: [...KST_ROLES],
    };
  },
};

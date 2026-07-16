/**
 * Express request augmentation — fields attached by auth and RBAC middleware.
 */
import type { MembershipContext } from "../middleware/rbac";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      membership?: MembershipContext;
    }
  }
}

export {};

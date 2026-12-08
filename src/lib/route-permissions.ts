import { NAV_GROUPS } from "@/components/layout/nav-config";
import type { Permission } from "@/lib/types";

/** Quyền cần có để mở một đường dẫn; null = không giới hạn. */
export function getRoutePermissions(pathname: string): Permission[] | null {
  let best: { to: string; perms: Permission[] } | null = null;
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (
        (pathname === item.to || pathname.startsWith(item.to + "/")) &&
        (!best || item.to.length > best.to.length)
      )
        best = item;
    }
  }
  return best ? best.perms : null;
}

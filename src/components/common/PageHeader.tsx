import { Link, useLocation } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "@/lib/app-state";
import { trangTrongNhom, type NavItem } from "@/components/layout/nav-config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface Crumb {
  label: string;
  to?: string;
}

export function PageHeader({
  title,
  crumbs = [],
  actions,
  showContext = true,
}: {
  title: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
  showContext?: boolean;
}) {
  const { namHoc, hocKy, can } = useApp();
  const { pathname } = useLocation();
  // Nhóm chức năng (vd. "Quản trị hệ thống") mở danh sách các trang trong nhóm mà người dùng
  // được mở, để chuyển nhanh giữa các trang cùng nhóm từ bất kỳ trang nào.
  const ds: (Crumb & { nhom?: NavItem[] })[] = crumbs.map((c, i) => {
    if (c.to || i === crumbs.length - 1) return c;
    const nhom = trangTrongNhom(c.label, can);
    return nhom.length ? { ...c, nhom } : c;
  });
  return (
    <div className="mb-6 space-y-3">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        {ds.map((c, i) => (
          <span key={c.label} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5" />}
            {c.nhom ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-0.5 rounded font-medium hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {c.label}
                  <ChevronDown className="size-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-52">
                  <DropdownMenuLabel className="text-xs">{c.label}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {c.nhom.map((it) => (
                    <DropdownMenuItem key={it.to} asChild>
                      <Link to={it.to}>
                        <it.icon className="size-4" />
                        <span className="flex-1">{it.label}</span>
                        {pathname.startsWith(it.to) && <Check className="size-3.5 text-primary" />}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : c.to ? (
              <Link to={c.to} className="font-medium hover:text-primary hover:underline">
                {c.label}
              </Link>
            ) : (
              <span className="text-foreground">{c.label}</span>
            )}
          </span>
        ))}
      </nav>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h1>
          {showContext && (
            <p className="mt-1 text-xs text-muted-foreground">
              Năm học {namHoc.tenNamHoc}
              {hocKy ? ` · ${hocKy.tenHocKy}` : ""}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

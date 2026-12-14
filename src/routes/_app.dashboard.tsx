import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LoadingState } from "@/components/common/States";
import { trangDau } from "@/components/layout/nav-config";
import { useApp } from "@/lib/app-state";

/**
 * Hệ thống không còn trang chủ: sau khi đăng nhập (và các liên kết cũ tới /dashboard)
 * người dùng được chuyển tới chức năng đầu tiên trên thanh bên mà họ có quyền.
 */
export const Route = createFileRoute("/_app/dashboard")({
  component: ChuyenTrangDau,
});

function ChuyenTrangDau() {
  const { can } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    navigate({ to: trangDau(can), replace: true });
  }, [can, navigate]);
  return <LoadingState label="Đang mở chức năng..." />;
}

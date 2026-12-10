/**
 * Phiên đăng nhập: cookie httpOnly chứa mã tài khoản + hạn dùng, ký HMAC-SHA256 bằng khóa bí mật của máy chủ.
 * Trình duyệt không đọc/sửa được cookie; mọi chức năng phía máy chủ xác định người dùng từ cookie này.
 */
import {
  deleteCookie,
  getCookie,
  getRequestProtocol,
  setCookie,
} from "@tanstack/react-start/server";

const TEN_COOKIE = "sdb_phien";
const HAN_GIAY = 12 * 3600;
const enc = new TextEncoder();

let khoaHmac: Promise<CryptoKey> | undefined;
function layKhoa() {
  khoaHmac ??= (async () => {
    const biMat = process.env["SESSION_SECRET"] ?? process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!biMat) throw new Error("Thiếu khóa bí mật để ký phiên đăng nhập.");
    const goc = await crypto.subtle.digest("SHA-256", enc.encode(`${biMat}|so-dau-bai-phien`));
    return crypto.subtle.importKey("raw", goc, { name: "HMAC", hash: "SHA-256" }, false, [
      "sign",
      "verify",
    ]);
  })();
  return khoaHmac;
}

const b64url = (u: Uint8Array) =>
  btoa(String.fromCharCode(...u))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const tuB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Thuộc tính cookie: trên https dùng SameSite=None + Partitioned để chạy được trong khung xem trước của Lovable. */
function tuyChon() {
  const https = getRequestProtocol({ xForwardedProto: true }) === "https";
  return {
    httpOnly: true,
    path: "/",
    secure: https,
    sameSite: https ? ("none" as const) : ("lax" as const),
    ...(https ? { partitioned: true } : {}),
  };
}

export async function taoPhien(maTaiKhoan: string) {
  const noiDung = b64url(
    enc.encode(JSON.stringify({ u: maTaiKhoan, e: Math.floor(Date.now() / 1000) + HAN_GIAY })),
  );
  const chuKy = new Uint8Array(
    await crypto.subtle.sign("HMAC", await layKhoa(), enc.encode(noiDung)),
  );
  setCookie(TEN_COOKIE, `${noiDung}.${b64url(chuKy)}`, { ...tuyChon(), maxAge: HAN_GIAY });
}

/** Mã tài khoản trong phiên hợp lệ, hoặc null. */
export async function docPhien(): Promise<string | null> {
  const v = getCookie(TEN_COOKIE);
  if (!v) return null;
  const [noiDung, chuKy] = v.split(".");
  if (!noiDung || !chuKy) return null;
  try {
    const dung = await crypto.subtle.verify(
      "HMAC",
      await layKhoa(),
      tuB64url(chuKy),
      enc.encode(noiDung),
    );
    if (!dung) return null;
    const p = JSON.parse(new TextDecoder().decode(tuB64url(noiDung))) as {
      u?: unknown;
      e?: unknown;
    };
    if (typeof p.u !== "string" || typeof p.e !== "number" || p.e < Date.now() / 1000) return null;
    return p.u;
  } catch {
    return null;
  }
}

export function xoaPhien() {
  deleteCookie(TEN_COOKIE, tuyChon());
}

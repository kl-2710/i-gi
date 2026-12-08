/**
 * Băm và kiểm tra mật khẩu bằng PBKDF2-SHA256 (Web Crypto, chạy được trên máy chủ Lovable/Cloudflare và Node).
 * Định dạng lưu trong TAI_KHOAN.MatKhau: pbkdf2$<số vòng>$<muối base64>$<băm base64>.
 */
const VONG = 20000;
const enc = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const tuB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function dan(matKhau: string, muoi: Uint8Array<ArrayBuffer>, vong: number) {
  const k = await crypto.subtle.importKey("raw", enc.encode(matKhau), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: muoi, iterations: vong },
    k,
    256,
  );
  return new Uint8Array(bits);
}

export async function bamMatKhau(matKhau: string) {
  const muoi = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${VONG}$${b64(muoi)}$${b64(await dan(matKhau, muoi, VONG))}`;
}

export function laBam(s: string) {
  return s.startsWith("pbkdf2$");
}

export async function kiemTraMatKhau(matKhau: string, luu: string) {
  const [loai, vong, muoi, bam] = luu.split("$");
  if (loai !== "pbkdf2" || !vong || !muoi || !bam) return false;
  const a = await dan(matKhau, tuB64(muoi), Number(vong));
  const b = tuB64(bam);
  if (a.length !== b.length) return false;
  let khac = 0;
  for (let i = 0; i < a.length; i++) khac |= a[i]! ^ b[i]!;
  return khac === 0;
}

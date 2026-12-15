# Chẩn đoán lỗi npm Registry EACCES (Phase 8.1.2) · ThiB

## 1. Mục tiêu

Xác định bằng log thực tế nguyên nhân lỗi `EACCES` khi gọi `registry.npmjs.org` và `npm audit` từng được ghi nhận từ Giai đoạn 4 đến Giai đoạn 8, đồng thời phân biệt rõ blocker môi trường với lỗi cấu hình hay lỗi mã nguồn.

## 2. Cấu hình npm và biến môi trường

Kiểm tra an toàn trong `D:\ThiB\frontend` (không có tệp `.npmrc` cấp repo, project, user hay global; không có biến proxy hay chứng chỉ tùy biến):

| Khóa cấu hình / Biến môi trường | Giá trị thực tế |
| --- | --- |
| `registry` | `https://registry.npmjs.org/` |
| `cache` | `C:\Users\Admin\AppData\Local\npm-cache` (tồn tại, kiểm tra đọc/ghi `NPM_CACHE_RW=OK`) |
| `strict-ssl` | `true` |
| `offline` / `prefer-offline` | `false` / `false` |
| `proxy` / `https-proxy` / `noproxy` | `null` / `null` / rỗng |
| `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY`, `NPM_CONFIG_REGISTRY`, `NPM_CONFIG_CACHE`, `NODE_EXTRA_CA_CERTS` | Đều `<UNSET>` |

## 3. Bảng kết quả kiểm tra mạng, TLS và quyền

| Kiểm tra | Môi trường | Kết quả thực tế | Error Code | Kết luận |
| --- | --- | --- | --- | --- |
| `Resolve-DnsName registry.npmjs.org` | Windows host (`Admin`) | Phân giải đủ 12 bản ghi AAAA (`2606:4700::6810:*`) và 12 bản ghi A (`104.16.*.34`) | 0 | DNS hoạt động bình thường |
| `Test-NetConnection registry.npmjs.org -Port 443` | Windows host (`Admin`) | `TcpTestSucceeded: True` (`2606:4700::6810:b22:443`) | 0 | TCP 443 thông suốt |
| `curl.exe -sI https://registry.npmjs.org/` | Windows host (`Admin`) | `HTTP/1.1 200 OK` (`Server: cloudflare`, `CF-RAY: ...-HKG`) | 0 | HTTPS tới registry thành công |
| Node.js `https.get('https://registry.npmjs.org/-/ping')` | Windows host (`Node v24.19.0`) | `TLS: authorized=true, TLSv1.3, TLS_AES_256_GCM_SHA384`, `HTTP 200`, body `{}` | 0 | Node.js TLS/HTTPS hoạt động |
| `npm.cmd ping --registry=https://registry.npmjs.org/` | Windows host (`npm 11.17.0`) | `npm notice PONG 340ms` | 0 | npm CLI kết nối registry bình thường |
| `npm.cmd view vite version` | Windows host (`npm 11.17.0`) | Trả về `8.4.4` | 0 | Truy xuất metadata registry thành công |
| `npm.cmd audit --omit=dev` & `npm.cmd audit` | Windows host (`npm 11.17.0`) | Kết nối endpoint advisory thành công, trả đầy đủ báo cáo JSON | 0 / 1 (có CVE ban đầu) | Advisory endpoint thông suốt |
| `npm ci` và `npm audit` trong container Linux | Docker Linux (`node:24-bookworm-slim`) | Tải 261 gói và truy vấn advisory thành công | 0 | Docker Linux kết nối registry bình thường |
| Kiểm tra quyền filesystem (`D:\ThiB`, `%TEMP%`, npm cache) | Windows host (`Admin`) | Đọc/ghi đều `OK` | 0 | Không có lỗi quyền mạng hay cache |

## 4. Kết luận nguyên nhân gốc rễ

- **Mã nguyên nhân**: **`SANDBOX_NETWORK_RESTRICTION`** (Blocker môi trường của phiên Codex offline trước đây).
- **Bằng chứng khẳng định**:
  1. ACL trên các thư mục được sinh từ Giai đoạn 4–8 (`D:\ThiB\frontend\dist`, `package.json`) ghi nhận chủ sở hữu là `DESKTOP-AH7UC6A\CodexSandboxOffline`, xác nhận các giai đoạn trước chạy bên trong Windows sandbox cô lập mạng.
  2. Trên chính máy Windows chủ (`desktop-ah7uc6a\admin`) và bên trong Docker Linux container (`node:24-bookworm-slim`), toàn bộ DNS, TCP 443, TLSv1.3, `curl`, Node.js `https`, `npm ping`, `npm view`, `npm ci`, và `npm audit` đều hoạt động bình thường không cần thay đổi bất kỳ cấu hình npm, firewall hay proxy nào.
- **Trạng thái xử lý**: **ĐÃ CHẨN ĐOÁN VÀ XÁC MINH KHẮC PHỤC THÀNH CÔNG** trong môi trường thực thi hợp lệ (Windows host & Docker Linux). Không chỉnh sửa cấu hình npm toàn hệ thống.

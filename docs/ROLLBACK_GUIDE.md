# Hướng dẫn Khôi phục Phiên bản (Rollback Guide) · ThiB

## 1. Khi nào cần Rollback

Thực hiện rollback ngay khi phát hiện sự cố **P0** hoặc **P1** trên Production (`https://thi-b.vercel.app/`):

- Website không tải được, lỗi JavaScript nghiêm trọng ngăn mở ứng dụng hoặc lỗi HTTP 5xx diện rộng.
- Chấm điểm sai nghiêm trọng, mất dữ liệu học tập trong LocalStorage, hoặc hỏng tính toàn vẹn bộ 600 câu / 319 ảnh.
- Service Worker bị lỗi vòng lặp đăng ký, cache sai tài nguyên, hoặc CSP chặn chức năng cốt lõi.
- Lỗ hổng bảo mật Critical/High có thể khai thác trong runtime.

## 2. Xác định Deployment ổn định trước đó

1. Mở **Vercel Dashboard → Project `ThiB` → Deployments**.
2. Tìm deployment gần nhất có trạng thái **Ready**, xuất phát từ commit trên `main` đã đạt CI xanh (`.github/workflows/verify.yml`) và có báo cáo nghiệm thu tương ứng (ví dụ commit `47b3b3b` / build hash `75b68043d1a8108a0799`).
3. Đối chiếu `offline-manifest.json` của deployment đó để xác nhận `appVersion`, `build` và `bankVersion`.

## 3. Hai phương án khôi phục

### Phương án A – Instant Rollback trên Vercel (ưu tiên khi khẩn cấp)

1. Trong **Vercel Dashboard → Deployments**, chọn deployment ổn định trước đó.
2. Nhấn **⋮ → Instant Rollback** (hoặc **Promote to Production**).
3. Chờ Vercel chuyển alias `thi-b.vercel.app` về deployment cũ (thường mất vài giây).
4. **Quan trọng**: Sau khi hạ nhiệt sự cố, tạo PR `git revert <bad-commit>` trên GitHub để đồng bộ nhánh `main` với trạng thái đang chạy Production.

### Phương án B – Git Revert trên nhánh `main` (chuẩn kiểm soát phiên bản)

```bash
git checkout main
git pull origin main
git revert <commit-sha-bi-loi>
# Chạy kiểm tra local & chờ CI xanh trên PR rồi merge vào main
```

## 4. Ảnh hưởng đặc thù của Service Worker, Cache và LocalStorage khi Rollback

Vì ThiB là PWA có Service Worker và dữ liệu cục bộ, cần lưu ý 4 cơ chế sau:

1. **Service Worker luôn tạo `build` hash mới hoặc khác biệt**:
   - File `service-worker.js` được phục vụ với `Cache-Control: no-cache, must-revalidate`.
   - Khi rollback về bản cũ, nội dung byte của `service-worker.js` thay đổi so với bản lỗi vừa phát hành → trình duyệt tự động nhận diện cập nhật Service Worker mới (thực chất là bản ổn định cũ) ở trạng thái **Waiting**.
   - Người dùng đang mở bài thi **không bị tự reload giữa chừng**; sau khi kết thúc phiên và nhấn **Cập nhật ThiB** (hoặc đóng toàn bộ tab và mở lại), worker ổn định sẽ kích hoạt và dọn cache shell của bản lỗi (`thib-pwa:<scope>:shell:1:<bad-build>`).
2. **Tái sử dụng Cache ngân hàng câu hỏi**:
   - Cache dữ liệu (`thib-pwa:<scope>:bank:1:<bankCacheVersion>`) tách biệt hoàn toàn khỏi shell cache. Nếu ngân hàng 2025 không đổi (`4834aab80b0712c6606e`), người dùng không cần tải lại 319 ảnh.
3. **Tương thích LocalStorage Schema (`thib.learning`)**:
   - Schema lưu trữ hiện tại là `schemaVersion: 1` với các trường mở rộng tùy chọn.
   - **Cảnh báo quan trọng**: Nếu bản bị lỗi đã tăng `schemaVersion` lên `2` hoặc ghi thêm trường mới không tương thích ngược mà bản cũ dùng Zod strict từ chối, thì khi rollback **không được xóa dữ liệu người dùng** — ứng dụng sẽ giữ nguyên chuỗi thô và hiển thị thông báo an toàn để người dùng xuất sao lưu JSON trước khi xử lý. Do đó, mọi bản phát hành tương lai chỉ nên mở rộng trường tùy chọn trong `v1` hoặc có kế hoạch chuyển đổi hai pha trước khi thay đổi schema.
4. **Trường hợp bản lỗi làm hỏng chính `service-worker.js` (không thể cập nhật)**:
   - Nếu worker lỗi chặn fetch chính `service-worker.js`, trình duyệt vẫn bỏ qua worker khi kiểm tra cập nhật script `service-worker.js` theo đặc tả W3C (24h hoặc mỗi lần navigate). Đảm bảo `service-worker.js` sau rollback có MIME `application/javascript` hợp lệ và trả HTTP 200.

## 5. Kiểm thử bắt buộc ngay sau Rollback

Chạy ngay trên Production URL `https://thi-b.vercel.app/`:

```powershell
Set-Location D:\ThiB\frontend
node scripts/verify-production-http.mjs
```

Xác nhận:
- `https://thi-b.vercel.app/offline-manifest.json` trả về đúng `build` hash của bản ổn định.
- 14/14 route trả `200 HTML`, 6/6 static asset thiếu trả `404`.
- 350/350 tài nguyên khớp SHA-256 và `322/322` khớp nguồn.
- Mở trình duyệt có cache của bản lỗi, tải lại và kiểm tra tiến trình nhận bản ổn định mới không làm mất snapshot học tập.

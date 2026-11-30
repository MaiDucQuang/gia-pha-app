# Gia Phả Việt Nam — Website & Mobile App

Hệ thống quản lý gia phả truyền thống Việt Nam, ưu tiên hiển thị **mô hình cây tương tác**, hỗ trợ **Offline-first** (IndexedDB trên Web, SQLite trên Mobile) và **đồng bộ Cloud (Supabase)**, tích hợp **Âm - Dương lịch** và **thông báo ngày giỗ trước 1 tuần** (tùy chỉnh được).

## Cấu trúc Monorepo

- `packages/shared`: Kiểu dữ liệu gia phả, thuật toán dựng tọa độ cây (`layoutEngine`), chuyển đổi Âm - Dương lịch & tính ngày giỗ, và `SyncEngine`.
- `apps/web`: Website Next.js (App Router) + React Flow + Dexie.js (IndexedDB).
- `apps/mobile`: Mobile App Expo (React Native) + React Native SVG + Expo SQLite + Expo Notifications.
- `supabase/migrations`: Schema PostgreSQL & Row Level Security (RLS) cho đồng bộ Cloud.

## Cài đặt & Chạy thử

```bash
npm install
npm test
npm run dev:web
```

### Cấu hình Cloud Sync (Tùy chọn - ứng dụng chạy Offline ngay cả khi không cấu hình)
Tạo file `.env.local` trong `apps/web` và `.env` trong `apps/mobile`:
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```
(Với Mobile sử dụng tiền tố `EXPO_PUBLIC_SUPABASE_URL` và `EXPO_PUBLIC_SUPABASE_ANON_KEY`).

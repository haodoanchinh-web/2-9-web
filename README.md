# 2/9 - Quảng trường Độc lập

Ứng dụng tương tác: người xem comment trong livestream sẽ được đưa vào quảng trường realtime.

## Cấu trúc

- `fe`: React + Vite, giao diện quảng trường và mock comment.
- `be`: Fastify + TypeScript, API nhận comment và lớp tích hợp nền tảng.
- `be/supabase/schema.sql`: schema persistence/realtime cho Supabase.

## Chạy local

```bash
cd be && npm install && npm run dev
cd fe && npm install && npm run dev
```

Backend có `GET /health`, `GET /api/participants` và `POST /api/comments/mock`.

## Kết nối Supabase

1. Tạo project tại Supabase và mở **SQL Editor**.
2. Chạy toàn bộ file `be/supabase/schema.sql`.
3. Tạo file `be/.env` từ `be/.env.example` và điền URL cùng `service_role key` trong Project Settings > API.
4. Khởi động lại BE bằng `npm run dev`.

`SUPABASE_SERVICE_ROLE_KEY` chỉ được đặt ở BE, không đưa vào FE hoặc git. Khi chưa có `.env`, BE tự dùng memory để phát triển local. API `GET /api/participants` và `POST /api/comments/mock` sẽ tự đọc/ghi Supabase khi đủ hai biến môi trường.

Supabase Realtime đã được bật cho bảng `participants` trong schema. TikTok vẫn cần connector dùng API/SDK được cấp phép; nút mock hiện tại giúp phát triển UI trước khi có quyền truy cập comment LIVE.
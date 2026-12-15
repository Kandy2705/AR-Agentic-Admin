# AR-Agentic-Admin

Trang quản trị (Admin SPA) của hệ thống **Agentic AR**, tức node _Admin Client_ trong Deployment Diagram (Hình 5.3). Ứng dụng gọi trực tiếp backend .NET qua HTTPS và không chứa dữ liệu demo hay tài khoản mẫu.

## Công nghệ

| Hạng mục             | Công nghệ                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| UI                   | **React 19** + **TypeScript** (strict)                                                                   |
| Build / dev server   | **Vite 7** (có proxy `/__backend` khi dev)                                                               |
| Styling              | **Tailwind CSS 4** (design token khai báo trong `src/styles/index.css`)                                  |
| Routing              | **React Router 7** (hash router, lazy-load từng trang)                                                   |
| Server state / cache | **TanStack Query 5**                                                                                     |
| Form & validation    | **React Hook Form** + **Zod**                                                                            |
| Icon / font          | lucide-react, Inter (self-host)                                                                          |
| Bản đồ               | **Leaflet** + react-leaflet, nền OpenStreetMap / Esri (đường phố và vệ tinh), tìm địa chỉ bằng Nominatim |
| Test                 | **Vitest** + Testing Library (jsdom)                                                                     |
| Chất lượng code      | ESLint 9 (flat config) + Prettier (tự sắp xếp class Tailwind)                                            |

## Chạy local

Cần Node.js 22.18 trở lên.

```bash
npm ci
cp .env.example .env
npm run dev          # http://localhost:5173, gọi API thật qua proxy, không cần CORS
npm run dev:mock     # chạy offline với API giả (dữ liệu hư cấu, mật khẩu "wrong" sẽ báo lỗi)
```

File `.env` chỉ chứa **địa chỉ API công khai**:

```dotenv
ADMIN_API_BASE_URL=https://ar-agentic-bscygtc7gdf7b4ga.southeastasia-01.azurewebsites.net
```

Đăng nhập bằng một tài khoản **Admin** hoặc **Employee** (nhân viên hỗ trợ) đang hoạt động. Sau khi đăng nhập, ứng dụng gọi `GET /api/v1/users/me` (và kiểm tra lại mỗi 60 giây). Tài khoản Customer, tài khoản bị khóa hoặc không xác định được sẽ không vào được.

- **Admin** thấy mọi trang.
- **Employee** chỉ thấy Thống kê truy cập, Tòa nhà, Sự kiện, Yêu cầu thay đổi, Hỗ trợ và Tài khoản. Mở thẳng URL của trang chỉ dành cho Admin sẽ hiện thông báo không có quyền. Nút sửa bị khóa với tòa nhà ngoài khu vực được phân công (`GET /users/me/areas`). Khi Employee lưu tòa nhà, API trả `202` và thay đổi trở thành yêu cầu chờ Admin duyệt.

Với `npm run dev:mock`, mọi mật khẩu đều đăng nhập được (trừ `wrong`): email chứa `employee` (ví dụ `employee@example.test`) là Employee demo, được phân công tòa B9 và Campus 2; email khác (ví dụ `admin@example.test`) là Admin.

## Scripts

| Lệnh                              | Việc làm                                                      |
| --------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                     | Dev server, hot reload                                        |
| `npm run dev:mock`                | Dev server và API giả offline                                 |
| `npm run build`                   | Typecheck rồi build ra `dist/`                                |
| `npm run preview`                 | Phục vụ thư mục `dist/` tại http://localhost:4173             |
| `npm run lint` / `npm run format` | ESLint / Prettier                                             |
| `npm test`                        | Unit test và integration test (Vitest)                        |
| `npm run check`                   | Chạy toàn bộ: lint, format, typecheck, test, build (giống CI) |

## Cấu trúc thư mục

```text
src/
  app/            App, providers, router, route guards
  components/
    layout/       Sidebar, Topbar, AppLayout, navigation config
    ui/           Button, Card, Dialog, DataTable, Pagination, StatCard, filters, form fields…
    charts/       Biểu đồ SVG/CSS (cột, đường, thanh) kèm bảng dữ liệu cho trình đọc màn hình
    report/       Nút Xuất Excel / Xuất PDF và bản in (window.print)
    feedback/     Toast, Confirm dialog, useNotify, useConfirmedAction
  features/       Mỗi module một thư mục: Page + api.ts (hooks) + schema.ts + dialogs
    auth/  dashboard/  users/  buildings/  support/  chats/  account/
    statistics/  navigation-logs/  error-logs/  feedback/  events/  reviews/  areas/
  services/       Remote API client theo module và query keys
  lib/            http/api-client.ts, utils, csv, xlsx (ghi .xlsx không cần thư viện), report, validation, errors
  hooks/          useDialogForm, useLocalTable, useUrlFilters
  i18n/           I18nProvider, từ điển tiếng Việt (test kiểm tra không thiếu key)
  types/api.ts    DTO khớp với backend
  test/           setup và mock backend
```

Kiến trúc được đối chiếu với báo cáo trong [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Hợp đồng API và các giới hạn của backend nằm trong [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

### Thêm một màn hình mới

1. Thêm hàm gọi API vào `src/services/<module>.service.ts` và query key vào `query-keys.ts`.
2. Tạo `src/features/<module>/api.ts` chứa các hook `useQuery`/`useMutation`.
3. Tạo `schema.ts`: một zod schema, kèm hàm map từ form sang payload.
4. Tạo trang `<Name>Page.tsx` (export default), ghép từ `components/ui`.
5. Khai báo route trong `src/app/router.tsx` và menu trong `components/layout/navigation.ts`.
6. Thêm bản dịch vào `src/i18n/vi.ts`. Test sẽ báo nếu còn thiếu key.

## Bản đồ và tọa độ

- **Tòa nhà:** trong form thêm hoặc sửa tòa nhà có bản đồ để chọn vĩ độ/kinh độ. Có bốn cách: bấm hoặc kéo ghim, khoanh vùng quanh viền tòa nhà (lấy tâm của vùng), tìm địa chỉ, hoặc dùng GPS "Vị trí của tôi". Có nút nhảy nhanh tới cơ sở 1 và cơ sở 2.
- **Phòng:** chọn trên bản đồ sẽ điền **X = Đông** và **Z = Bắc** (đơn vị mét), tính từ điểm của tòa nhà. Cách quy đổi Geodetic → ECEF → ENU → Unity theo mục 2.1.3–2.1.4 của báo cáo nằm trong `src/lib/geo.ts`. **Y** là độ cao, nhập tay.
- Trang danh sách tòa nhà có chế độ **Bản đồ**. Trang chi tiết hiển thị tòa nhà và vị trí ước tính của các phòng.
- Toàn bộ tọa độ là **ước tính**, nên chỉnh lại khi khảo sát thực tế. Backend chưa có trường lưu vùng (polygon), nên chỉ lưu điểm tâm.

## Bảo mật

- Chỉ lưu access token và thời điểm hết hạn trong `sessionStorage` của tab hiện tại. Mật khẩu và refresh token không được lưu.
- Lỗi 401/403 sẽ đăng xuất ngay. Tài khoản được kiểm tra lại khi focus cửa sổ và định kỳ mỗi 60 giây.
- Bản build có CSP chặt: `script-src 'self'`; `connect-src` chỉ cho phép origin của API và Nominatim; `img-src` chỉ cho phép tile OpenStreetMap và Esri. Không dùng script bên thứ ba. ESLint cấm `dangerouslySetInnerHTML`.
- Không hiển thị chi tiết lỗi 5xx của server. File CSV xuất ra được chống formula injection.
- Các chặn ở UI (không cho tự khóa tài khoản, không cho tự đổi vai trò) **không thay thế** kiểm tra phía server.

## Deploy

`dist/` là site tĩnh. Hash routing và đường dẫn tương đối (`base: './'`) giúp site chạy được dưới sub-path của GitHub Pages mà không cần rewrite rule.

Site được deploy tự động lên GitHub Pages tại https://kandy2705.github.io/AR-Agentic-Admin/:

- Mỗi lần push lên `main`, workflow **Deploy Pages** chạy `npm run check` (lint, format, typecheck, test, build) rồi mới publish `dist/`. Nếu bước kiểm tra lỗi thì site giữ bản cũ.
- Pull request và các nhánh khác chỉ chạy kiểm tra (workflow **Check Admin Portal**), không deploy.
- Có thể chạy lại bằng tay: **Actions → Deploy Pages → Run workflow** trên nhánh `main`.

Cấu hình một lần (đã làm):

1. **Settings → Pages → Source: GitHub Actions**.
2. Origin `https://kandy2705.github.io` có trong `Cors__AllowedOrigins__0` trên Azure (workflow deploy của Backend tự đặt giá trị này).
3. Có thể đặt biến repository `ADMIN_API_BASE_URL` để trỏ sang Backend khác.
4. Ảnh đại diện người dùng là link ký từ Supabase Storage; CSP `img-src` cho phép origin `ADMIN_STORAGE_ORIGIN` (mặc định project Supabase hiện tại). Đổi project Supabase thì đặt lại biến này.

Mỗi lần đổi địa chỉ API phải build lại để cập nhật cả cấu hình lẫn CSP.

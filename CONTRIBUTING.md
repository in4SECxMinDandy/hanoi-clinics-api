# 🤝 Hướng dẫn đóng góp

Cảm ơn bạn đã muốn đóng góp cho dự án cộng đồng này!

## Cách thêm/sửa dữ liệu phòng khám

### Bước 1: Fork repo
Nhấn nút **Fork** ở góc trên bên phải trang GitHub.

### Bước 2: Chỉnh sửa file `data/clinics.json`

Thêm một object mới theo đúng cấu trúc:

```json
{
  "id": 999,
  "name": "Tên phòng khám",
  "address": "Địa chỉ đầy đủ, Quận, Hà Nội",
  "district": "ten_quan",
  "phone": "024-xxxx-xxxx",
  "type": "da_khoa",
  "coordinates": { "lat": 0.0, "lng": 0.0 }
}
```

**Các giá trị `type` hợp lệ:**
- `da_khoa` — Đa khoa
- `nha_khoa` — Nha khoa
- `mat` — Mắt
- `phu_san` — Phụ sản
- `nhi` — Nhi
- `xet_nghiem` — Xét nghiệm / Chẩn đoán hình ảnh

**Các giá trị `district` theo chuẩn slug:**
`ba_dinh`, `hoan_kiem`, `hai_ba_trung`, `dong_da`, `tay_ho`, `cau_giay`, `thanh_xuan`, `hoang_mai`, `long_bien`, `ha_dong`, ...

### Bước 3: Tạo Pull Request
- Tiêu đề PR: `[DATA] Thêm phòng khám XYZ` hoặc `[FIX] Sửa địa chỉ phòng khám ABC`
- Mô tả nguồn thông tin (website, Google Maps...)

## Báo lỗi dữ liệu
Mở [Issue mới](../../issues/new) với nhãn `data-correction`.

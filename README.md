# 🏥 Hanoi Clinics API

API cộng đồng mở về danh sách phòng khám tại Hà Nội — **miễn phí, không cần xác thực**.

> Dữ liệu do cộng đồng đóng góp. Mọi người đều có thể thêm/sửa thông tin qua Pull Request.

## 🚀 Base URL

```
https://hanoi-clinics-api.vercel.app/api
```

## 📡 Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/clinics` | Lấy toàn bộ danh sách phòng khám |
| GET | `/clinics?district=dong_da` | Lọc theo quận/huyện |
| GET | `/clinics?type=da_khoa` | Lọc theo loại phòng khám |
| GET | `/clinics/{id}` | Lấy chi tiết một phòng khám |

## 📦 Ví dụ Response

```json
{
  "success": true,
  "total": 2,
  "data": [
    {
      "id": 1,
      "name": "Phòng khám Đa khoa Hưng Thịnh",
      "address": "380 Xã Đàn, Đống Đa, Hà Nội",
      "district": "dong_da",
      "phone": "024-3852-xxxx",
      "type": "da_khoa",
      "coordinates": {
        "lat": 21.0245,
        "lng": 105.8412
      }
    }
  ]
}
```

## 🤝 Đóng góp dữ liệu

1. Fork repo này
2. Thêm/sửa dữ liệu trong `data/clinics.json`
3. Tạo Pull Request với mô tả rõ ràng

Xem hướng dẫn chi tiết tại [CONTRIBUTING.md](./CONTRIBUTING.md)

## 🛠 Chạy local

```bash
# Cài đặt
npm install

# Chạy dev server
npm run dev

# Server chạy tại http://localhost:3000
```

## 📄 License

MIT License — tự do sử dụng, chia sẻ và phát triển.

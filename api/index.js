const express = require('express');
const cors = require('cors');
const clinics = require('../data/clinics.json');

const app = express();
app.use(cors()); // Cho phép mọi domain gọi API
app.use(express.json());

// GET /api/clinics
app.get('/api/clinics', (req, res) => {
  let result = [...clinics];

  if (req.query.district) {
    result = result.filter(c => c.district === req.query.district);
  }
  if (req.query.type) {
    result = result.filter(c => c.type === req.query.type);
  }
  if (req.query.q) {
    const keyword = req.query.q.toLowerCase();
    result = result.filter(c =>
      c.name.toLowerCase().includes(keyword) ||
      c.address.toLowerCase().includes(keyword)
    );
  }

  res.json({
    success: true,
    total: result.length,
    data: result
  });
});

// GET /api/clinics/:id
app.get('/api/clinics/:id', (req, res) => {
  const clinic = clinics.find(c => c.id === parseInt(req.params.id));
  if (!clinic) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy phòng khám' });
  }
  res.json({ success: true, data: clinic });
});

// GET /api/districts - Danh sách quận/huyện có trong DB
app.get('/api/districts', (req, res) => {
  const districts = [...new Set(clinics.map(c => c.district))];
  res.json({ success: true, data: districts });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;

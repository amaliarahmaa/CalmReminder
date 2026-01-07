const express = require('express');
const router = express.Router();
const Reading = require('../models/readingsRoutes');

router.get('/', async (req, res) => {
  const readings = await Reading.find().sort({ timestamp: -1 }).limit(50);
  res.json(readings);
});

module.exports = router;

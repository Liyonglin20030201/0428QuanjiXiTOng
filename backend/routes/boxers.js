const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const Boxer = require('../models/Boxer');

const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    cb(null, 'boxer_' + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('只允许上传图片文件'));
    }
  }
});

router.get('/', async (req, res) => {
  try {
    const { weightClass, active, search } = req.query;
    let filter = {};
    
    if (weightClass) {
      filter.weightClass = weightClass;
    }
    
    if (active !== undefined) {
      filter.active = active === 'true';
    }
    
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }
    
    const boxers = await Boxer.find(filter).sort({ points: -1 });
    res.json(boxers);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/:id', async (req, res) => {
  try {
    const boxer = await Boxer.findById(req.params.id);
    
    if (!boxer) {
      return res.status(404).json({ msg: '拳手不存在' });
    }
    
    res.json(boxer);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: '拳手不存在' });
    }
    res.status(500).send('服务器错误');
  }
});

router.post(
  '/',
  auth,
  upload.single('avatar'),
  [
    check('name', '姓名不能为空').not().isEmpty(),
    check('weightClass', '体重级别不能为空').not().isEmpty(),
    check('nationality', '国籍不能为空').not().isEmpty(),
    check('birthDate', '出生日期不能为空').not().isEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { name, weightClass, nationality, birthDate, height, reach, stance, active, description } = req.body;
    
    try {
      const boxer = new Boxer({
        name,
        weightClass,
        nationality,
        birthDate,
        height,
        reach,
        stance,
        active,
        description,
        avatar: req.file ? `/uploads/${req.file.filename}` : ''
      });
      
      await boxer.save();
      res.json(boxer);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('服务器错误');
    }
  }
);

router.put(
  '/:id',
  auth,
  upload.single('avatar'),
  async (req, res) => {
    const { name, weightClass, nationality, birthDate, height, reach, stance, active, description, points } = req.body;
    
    const boxerFields = {};
    if (name) boxerFields.name = name;
    if (weightClass) boxerFields.weightClass = weightClass;
    if (nationality) boxerFields.nationality = nationality;
    if (birthDate) boxerFields.birthDate = birthDate;
    if (height) boxerFields.height = height;
    if (reach) boxerFields.reach = reach;
    if (stance) boxerFields.stance = stance;
    if (active !== undefined) boxerFields.active = active;
    if (description) boxerFields.description = description;
    if (points) boxerFields.points = points;
    if (req.file) boxerFields.avatar = `/uploads/${req.file.filename}`;
    
    try {
      let boxer = await Boxer.findById(req.params.id);
      
      if (!boxer) {
        return res.status(404).json({ msg: '拳手不存在' });
      }
      
      boxer = await Boxer.findByIdAndUpdate(
        req.params.id,
        { $set: boxerFields },
        { new: true }
      );
      
      res.json(boxer);
    } catch (err) {
      console.error(err.message);
      if (err.kind === 'ObjectId') {
        return res.status(404).json({ msg: '拳手不存在' });
      }
      res.status(500).send('服务器错误');
    }
  }
);

router.delete('/:id', auth, async (req, res) => {
  try {
    const boxer = await Boxer.findById(req.params.id);
    
    if (!boxer) {
      return res.status(404).json({ msg: '拳手不存在' });
    }
    
    await Boxer.findByIdAndRemove(req.params.id);
    res.json({ msg: '拳手已删除' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: '拳手不存在' });
    }
    res.status(500).send('服务器错误');
  }
});

module.exports = router;

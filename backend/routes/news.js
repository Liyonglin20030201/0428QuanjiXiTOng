const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const News = require('../models/News');
const User = require('../models/User');

const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    cb(null, 'news_' + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function(req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|webp/;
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
    const { category, isPublished, limit = 10, page = 1 } = req.query;
    let filter = {};
    
    if (category) {
      filter.category = category;
    }
    
    if (isPublished !== undefined) {
      filter.isPublished = isPublished === 'true';
    }
    
    const limitNum = parseInt(limit);
    const pageNum = parseInt(page);
    const skip = (pageNum - 1) * limitNum;
    
    const news = await News.find(filter)
      .populate('author', 'username')
      .populate('match', 'eventName date boxer1 boxer2')
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const total = await News.countDocuments(filter);
    
    res.json({
      news,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/latest', async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    const news = await News.find({ isPublished: true })
      .populate('author', 'username')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(parseInt(limit));
    
    res.json(news);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/:id', async (req, res) => {
  try {
    const news = await News.findById(req.params.id)
      .populate('author', 'username')
      .populate({
        path: 'match',
        populate: [
          { path: 'boxer1', select: 'name avatar' },
          { path: 'boxer2', select: 'name avatar' }
        ]
      });
    
    if (!news) {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    
    news.viewCount += 1;
    await news.save();
    
    res.json(news);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    res.status(500).send('服务器错误');
  }
});

router.post(
  '/',
  auth,
  upload.single('coverImage'),
  [
    check('title', '标题不能为空').not().isEmpty(),
    check('content', '内容不能为空').not().isEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { title, content, summary, category, isPinned, isPublished, match, tags } = req.body;
    
    try {
      const news = new News({
        title,
        content,
        summary: summary || (content.length > 200 ? content.substring(0, 200) + '...' : content),
        category: category || 'announcement',
        author: req.user.id,
        isPinned: isPinned === 'true',
        isPublished: isPublished !== undefined ? isPublished === 'true' : true,
        match: match || null,
        tags: tags ? tags.split(',').map(t => t.trim()) : [],
        coverImage: req.file ? `/uploads/${req.file.filename}` : ''
      });
      
      await news.save();
      
      const newNews = await News.findById(news._id)
        .populate('author', 'username')
        .populate('match', 'eventName date');
      
      res.json(newNews);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('服务器错误');
    }
  }
);

router.put(
  '/:id',
  auth,
  upload.single('coverImage'),
  async (req, res) => {
    const { title, content, summary, category, isPinned, isPublished, match, tags } = req.body;
    
    try {
      let news = await News.findById(req.params.id);
      
      if (!news) {
        return res.status(404).json({ msg: '新闻不存在' });
      }
      
      if (news.author.toString() !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ msg: '无权限编辑此新闻' });
      }
      
      const newsFields = {};
      if (title) newsFields.title = title;
      if (content) {
        newsFields.content = content;
        newsFields.summary = summary || (content.length > 200 ? content.substring(0, 200) + '...' : content);
      }
      if (summary) newsFields.summary = summary;
      if (category) newsFields.category = category;
      if (isPinned !== undefined) newsFields.isPinned = isPinned === 'true';
      if (isPublished !== undefined) newsFields.isPublished = isPublished === 'true';
      if (match) newsFields.match = match;
      if (tags) newsFields.tags = tags.split(',').map(t => t.trim());
      if (req.file) newsFields.coverImage = `/uploads/${req.file.filename}`;
      newsFields.updatedAt = Date.now();
      
      news = await News.findByIdAndUpdate(
        req.params.id,
        { $set: newsFields },
        { new: true }
      ).populate('author', 'username').populate('match', 'eventName date');
      
      res.json(news);
    } catch (err) {
      console.error(err.message);
      if (err.kind === 'ObjectId') {
        return res.status(404).json({ msg: '新闻不存在' });
      }
      res.status(500).send('服务器错误');
    }
  }
);

router.delete('/:id', auth, async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    
    if (!news) {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    
    if (news.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限删除此新闻' });
    }
    
    await News.findByIdAndRemove(req.params.id);
    res.json({ msg: '新闻已删除' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    res.status(500).send('服务器错误');
  }
});

router.get('/categories', (req, res) => {
  const categories = [
    { value: 'announcement', label: '公告通知' },
    { value: 'preview', label: '赛事预告' },
    { value: 'report', label: '赛事战报' },
    { value: 'interview', label: '拳手专访' }
  ];
  res.json(categories);
});

module.exports = router;

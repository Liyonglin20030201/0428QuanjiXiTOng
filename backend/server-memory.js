const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { users, boxers, matches, news, votes, weightClasses, newsCategories, generateId } = require('./data/inMemoryDB');

const app = express();
const JWT_SECRET = 'boxing-jwt-secret-key-2024';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    const prefix = file.fieldname === 'coverImage' ? 'news_' : 'boxer_';
    cb(null, prefix + Date.now() + path.extname(file.originalname));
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

const authMiddleware = (req, res, next) => {
  const token = req.header('x-auth-token') || req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ msg: '无token，授权失败' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token无效' });
  }
};

app.get('/', (req, res) => {
  res.send('拳击信息系统API服务正在运行 (内存数据库模式)...');
});

app.get('/api/auth', authMiddleware, async (req, res) => {
  const user = users.find(u => u._id === req.user.id);
  if (user) {
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } else {
    res.status(404).json({ msg: '用户不存在' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { username, email, password, role } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ errors: [{ msg: '请填写所有必填字段' }] });
  }
  
  if (password.length < 6) {
    return res.status(400).json({ errors: [{ msg: '密码至少6个字符' }] });
  }
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ errors: [{ msg: '邮箱已存在' }] });
  }
  
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ errors: [{ msg: '用户名已存在' }] });
  }
  
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  
  const newUser = {
    _id: generateId(),
    username,
    email,
    password: hashedPassword,
    role: role || 'user',
    createdAt: new Date()
  };
  
  users.push(newUser);
  
  const payload = {
    user: {
      id: newUser._id,
      username: newUser.username,
      role: newUser.role
    }
  };
  
  jwt.sign(
    payload,
    JWT_SECRET,
    { expiresIn: '7d' },
    (err, token) => {
      if (err) throw err;
      const { password, ...userWithoutPassword } = newUser;
      res.json({ token, user: userWithoutPassword });
    }
  );
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ errors: [{ msg: '请填写邮箱和密码' }] });
  }
  
  const user = users.find(u => u.email === email);
  if (!user) {
    return res.status(400).json({ errors: [{ msg: '用户不存在' }] });
  }
  
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(400).json({ errors: [{ msg: '密码错误' }] });
  }
  
  const payload = {
    user: {
      id: user._id,
      username: user.username,
      role: user.role
    }
  };
  
  jwt.sign(
    payload,
    JWT_SECRET,
    { expiresIn: '7d' },
    (err, token) => {
      if (err) throw err;
      const { password, ...userWithoutPassword } = user;
      res.json({ token, user: userWithoutPassword });
    }
  );
});

app.get('/api/boxers', (req, res) => {
  const { weightClass, active, search } = req.query;
  let result = [...boxers];
  
  if (weightClass) {
    result = result.filter(b => b.weightClass === weightClass);
  }
  
  if (active !== undefined) {
    const isActive = active === 'true';
    result = result.filter(b => b.active === isActive);
  }
  
  if (search) {
    result = result.filter(b => b.name.toLowerCase().includes(search.toLowerCase()));
  }
  
  result.sort((a, b) => b.points - a.points);
  res.json(result);
});

app.get('/api/boxers/:id', (req, res) => {
  const boxer = boxers.find(b => b._id === req.params.id);
  if (boxer) {
    res.json(boxer);
  } else {
    res.status(404).json({ msg: '拳手不存在' });
  }
});

app.post('/api/boxers', authMiddleware, upload.single('avatar'), (req, res) => {
  const { name, weightClass, nationality, birthDate, height, reach, stance, active, description, points } = req.body;
  
  if (!name || !weightClass || !nationality || !birthDate) {
    return res.status(400).json({ errors: [{ msg: '请填写所有必填字段' }] });
  }
  
  const newBoxer = {
    _id: generateId(),
    name,
    weightClass,
    nationality,
    birthDate: new Date(birthDate),
    height: height ? parseInt(height) : null,
    reach: reach ? parseInt(reach) : null,
    stance: stance || 'orthodox',
    active: active !== undefined ? active === 'true' : true,
    description: description || '',
    points: points ? parseInt(points) : 1000,
    avatar: req.file ? `/uploads/${req.file.filename}` : '',
    record: { wins: 0, losses: 0, draws: 0, kos: 0 },
    createdAt: new Date()
  };
  
  boxers.push(newBoxer);
  res.json(newBoxer);
});

app.put('/api/boxers/:id', authMiddleware, upload.single('avatar'), (req, res) => {
  const boxerIndex = boxers.findIndex(b => b._id === req.params.id);
  
  if (boxerIndex === -1) {
    return res.status(404).json({ msg: '拳手不存在' });
  }
  
  const { name, weightClass, nationality, birthDate, height, reach, stance, active, description, points } = req.body;
  
  if (name) boxers[boxerIndex].name = name;
  if (weightClass) boxers[boxerIndex].weightClass = weightClass;
  if (nationality) boxers[boxerIndex].nationality = nationality;
  if (birthDate) boxers[boxerIndex].birthDate = new Date(birthDate);
  if (height) boxers[boxerIndex].height = parseInt(height);
  if (reach) boxers[boxerIndex].reach = parseInt(reach);
  if (stance) boxers[boxerIndex].stance = stance;
  if (active !== undefined) boxers[boxerIndex].active = active === 'true';
  if (description) boxers[boxerIndex].description = description;
  if (points) boxers[boxerIndex].points = parseInt(points);
  if (req.file) boxers[boxerIndex].avatar = `/uploads/${req.file.filename}`;
  
  res.json(boxers[boxerIndex]);
});

app.delete('/api/boxers/:id', authMiddleware, (req, res) => {
  const boxerIndex = boxers.findIndex(b => b._id === req.params.id);
  
  if (boxerIndex === -1) {
    return res.status(404).json({ msg: '拳手不存在' });
  }
  
  boxers.splice(boxerIndex, 1);
  res.json({ msg: '拳手已删除' });
});

app.get('/api/matches', (req, res) => {
  const { status, weightClass, boxer } = req.query;
  let result = [...matches];
  
  if (status) {
    result = result.filter(m => m.status === status);
  }
  
  if (weightClass) {
    result = result.filter(m => m.weightClass === weightClass);
  }
  
  if (boxer) {
    result = result.filter(m => m.boxer1 === boxer || m.boxer2 === boxer);
  }
  
  result.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  const enrichedResult = result.map(match => {
    const b1 = boxers.find(b => b._id === match.boxer1);
    const b2 = boxers.find(b => b._id === match.boxer2);
    return {
      ...match,
      boxer1: b1,
      boxer2: b2
    };
  });
  
  res.json(enrichedResult);
});

app.get('/api/matches/:id', (req, res) => {
  const match = matches.find(m => m._id === req.params.id);
  
  if (match) {
    const b1 = boxers.find(b => b._id === match.boxer1);
    const b2 = boxers.find(b => b._id === match.boxer2);
    res.json({
      ...match,
      boxer1: b1,
      boxer2: b2
    });
  } else {
    res.status(404).json({ msg: '赛事不存在' });
  }
});

app.post('/api/matches', authMiddleware, (req, res) => {
  const { date, eventName, venue, weightClass, boxer1, boxer2, result, method, round, time, description, status } = req.body;
  
  if (!date || !eventName || !weightClass || !boxer1 || !boxer2) {
    return res.status(400).json({ errors: [{ msg: '请填写所有必填字段' }] });
  }
  
  if (boxer1 === boxer2) {
    return res.status(400).json({ errors: [{ msg: '两个拳手不能相同' }] });
  }
  
  const newMatch = {
    _id: generateId(),
    date: new Date(date),
    eventName,
    venue: venue || '',
    weightClass,
    boxer1,
    boxer2,
    result: result || 'pending',
    method: method || 'UD',
    round: round ? parseInt(round) : null,
    time: time || '',
    description: description || '',
    status: status || 'upcoming',
    createdAt: new Date()
  };
  
  matches.push(newMatch);
  
  const b1 = boxers.find(b => b._id === boxer1);
  const b2 = boxers.find(b => b._id === boxer2);
  
  res.json({
    ...newMatch,
    boxer1: b1,
    boxer2: b2
  });
});

app.put('/api/matches/:id', authMiddleware, (req, res) => {
  const matchIndex = matches.findIndex(m => m._id === req.params.id);
  
  if (matchIndex === -1) {
    return res.status(404).json({ msg: '赛事不存在' });
  }
  
  const { date, eventName, venue, weightClass, boxer1, boxer2, result, method, round, time, description, status } = req.body;
  
  const oldResult = matches[matchIndex].result;
  const oldStatus = matches[matchIndex].status;
  
  if (date) matches[matchIndex].date = new Date(date);
  if (eventName) matches[matchIndex].eventName = eventName;
  if (venue !== undefined) matches[matchIndex].venue = venue;
  if (weightClass) matches[matchIndex].weightClass = weightClass;
  if (boxer1) matches[matchIndex].boxer1 = boxer1;
  if (boxer2) matches[matchIndex].boxer2 = boxer2;
  if (result) matches[matchIndex].result = result;
  if (method) matches[matchIndex].method = method;
  if (round) matches[matchIndex].round = parseInt(round);
  if (time !== undefined) matches[matchIndex].time = time;
  if (description !== undefined) matches[matchIndex].description = description;
  if (status) matches[matchIndex].status = status;
  
  const isStatusChangedToCompleted = oldStatus !== 'completed' && status === 'completed';
  const isResultChangedFromPending = oldResult === 'pending' && result && result !== 'pending';
  
  if ((isStatusChangedToCompleted || isResultChangedFromPending) && result && result !== 'pending') {
    const b1Index = boxers.findIndex(b => b._id === matches[matchIndex].boxer1);
    const b2Index = boxers.findIndex(b => b._id === matches[matchIndex].boxer2);
    
    if (b1Index !== -1 && b2Index !== -1) {
      const pointsChange = 25;
      
      if (result === 'boxer1_win') {
        boxers[b1Index].record.wins += 1;
        boxers[b1Index].points += pointsChange;
        if (method === 'KO' || method === 'TKO') {
          boxers[b1Index].record.kos += 1;
        }
        boxers[b2Index].record.losses += 1;
        boxers[b2Index].points = Math.max(0, boxers[b2Index].points - pointsChange);
      } else if (result === 'boxer2_win') {
        boxers[b2Index].record.wins += 1;
        boxers[b2Index].points += pointsChange;
        if (method === 'KO' || method === 'TKO') {
          boxers[b2Index].record.kos += 1;
        }
        boxers[b1Index].record.losses += 1;
        boxers[b1Index].points = Math.max(0, boxers[b1Index].points - pointsChange);
      } else if (result === 'draw') {
        boxers[b1Index].record.draws += 1;
        boxers[b2Index].record.draws += 1;
      }
    }
  }
  
  const b1 = boxers.find(b => b._id === matches[matchIndex].boxer1);
  const b2 = boxers.find(b => b._id === matches[matchIndex].boxer2);
  
  res.json({
    ...matches[matchIndex],
    boxer1: b1,
    boxer2: b2
  });
});

app.delete('/api/matches/:id', authMiddleware, (req, res) => {
  const matchIndex = matches.findIndex(m => m._id === req.params.id);
  
  if (matchIndex === -1) {
    return res.status(404).json({ msg: '赛事不存在' });
  }
  
  matches.splice(matchIndex, 1);
  res.json({ msg: '赛事已删除' });
});

app.get('/api/rankings', (req, res) => {
  const { weightClass, limit = 10 } = req.query;
  let result = [...boxers].filter(b => b.active);
  
  if (weightClass) {
    result = result.filter(b => b.weightClass === weightClass);
  }
  
  result.sort((a, b) => b.points - a.points);
  result = result.slice(0, parseInt(limit));
  
  const rankings = result.map((boxer, index) => ({
    rank: index + 1,
    ...boxer
  }));
  
  res.json(rankings);
});

app.get('/api/rankings/by-weightclass', (req, res) => {
  const { limit = 10 } = req.query;
  const rankingsByClass = {};
  
  for (const wc of weightClasses) {
    const classBoxers = boxers
      .filter(b => b.weightClass === wc && b.active)
      .sort((a, b) => b.points - a.points)
      .slice(0, parseInt(limit))
      .map((boxer, index) => ({
        rank: index + 1,
        ...boxer
      }));
    
    rankingsByClass[wc] = classBoxers;
  }
  
  res.json(rankingsByClass);
});

app.get('/api/rankings/stats/wins-losses', (req, res) => {
  const stats = boxers
    .filter(b => b.active && (b.record.wins + b.record.losses + b.record.draws > 0))
    .map(boxer => ({
      name: boxer.name,
      wins: boxer.record.wins,
      losses: boxer.record.losses,
      draws: boxer.record.draws
    }));
  
  res.json(stats);
});

app.get('/api/rankings/stats/ko-rate', (req, res) => {
  const stats = boxers
    .filter(b => b.active && b.record.wins > 0)
    .map(boxer => {
      const koRate = (boxer.record.kos / boxer.record.wins) * 100;
      return {
        name: boxer.name,
        kos: boxer.record.kos,
        totalWins: boxer.record.wins,
        koRate: parseFloat(koRate.toFixed(2))
      };
    })
    .sort((a, b) => b.koRate - a.koRate);
  
  res.json(stats);
});

app.get('/api/rankings/stats/methods', (req, res) => {
  const completedMatches = matches.filter(m => 
    m.status === 'completed' && m.result !== 'pending' && m.result !== 'no_contest'
  );
  
  const methodCounts = {};
  const methodLabels = {
    'UD': '一致判定',
    'SD': '分歧判定',
    'MD': '多数判定',
    'KO': '击倒',
    'TKO': '技术击倒',
    'RTD': '角落弃权',
    'DQ': '取消资格',
    'TD': '技术判定',
    'NC': '无结果'
  };
  
  completedMatches.forEach(match => {
    if (match.method) {
      methodCounts[match.method] = (methodCounts[match.method] || 0) + 1;
    }
  });
  
  const stats = Object.keys(methodCounts).map(key => ({
    method: methodLabels[key] || key,
    count: methodCounts[key]
  }));
  
  res.json(stats);
});

app.get('/api/rankings/weightclasses', (req, res) => {
  res.json(weightClasses);
});

app.get('/api/rankings/boxer/:id/recent-matches', (req, res) => {
  try {
    const { id } = req.params;
    
    const boxer = boxers.find(b => b._id === id);
    if (!boxer) {
      return res.status(404).json({ msg: '拳手不存在' });
    }
    
    const boxerMatches = matches.filter(m => 
      (m.boxer1 === id || m.boxer2 === id) && m.status === 'completed'
    );
    
    boxerMatches.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    const recentMatches = boxerMatches.slice(0, 5);
    
    const result = recentMatches.map(match => {
      const isBoxer1 = match.boxer1 === id;
      const opponentId = isBoxer1 ? match.boxer2 : match.boxer1;
      const opponent = boxers.find(b => b._id === opponentId);
      
      let result = null;
      let isWin = false;
      
      if (match.result === 'draw') {
        result = 'draw';
      } else if (match.result === 'boxer1_win') {
        result = isBoxer1 ? 'win' : 'loss';
        isWin = isBoxer1;
      } else if (match.result === 'boxer2_win') {
        result = isBoxer1 ? 'loss' : 'win';
        isWin = !isBoxer1;
      }
      
      return {
        _id: match._id,
        date: match.date,
        eventName: match.eventName,
        opponent: opponent ? { _id: opponent._id, name: opponent.name } : { _id: opponentId, name: 'TBA' },
        result,
        isWin,
        method: match.method,
        round: match.round
      };
    });
    
    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.get('/api/news', (req, res) => {
  try {
    const { category, isPublished, limit = 10, page = 1 } = req.query;
    let result = [...news];
    
    if (category) {
      result = result.filter(n => n.category === category);
    }
    
    if (isPublished !== undefined) {
      result = result.filter(n => n.isPublished === (isPublished === 'true'));
    }
    
    const limitNum = parseInt(limit);
    const pageNum = parseInt(page);
    const skip = (pageNum - 1) * limitNum;
    
    result.sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    
    const paginatedNews = result.slice(skip, skip + limitNum);
    
    const enrichedNews = paginatedNews.map(item => {
      const author = users.find(u => u._id === item.author);
      const matchItem = item.match ? matches.find(m => m._id === item.match) : null;
      
      let enrichedMatch = null;
      if (matchItem) {
        const b1 = boxers.find(b => b._id === matchItem.boxer1);
        const b2 = boxers.find(b => b._id === matchItem.boxer2);
        enrichedMatch = {
          ...matchItem,
          boxer1: b1,
          boxer2: b2
        };
      }
      
      return {
        ...item,
        author: author ? { _id: author._id, username: author.username } : null,
        match: enrichedMatch
      };
    });
    
    res.json({
      news: enrichedNews,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: result.length,
        pages: Math.ceil(result.length / limitNum)
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.get('/api/news/latest', (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    let result = news.filter(n => n.isPublished);
    
    result.sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    
    const latestNews = result.slice(0, parseInt(limit)).map(item => {
      const author = users.find(u => u._id === item.author);
      return {
        ...item,
        author: author ? { _id: author._id, username: author.username } : null
      };
    });
    
    res.json(latestNews);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.get('/api/news/:id', (req, res) => {
  try {
    const newsIndex = news.findIndex(n => n._id === req.params.id);
    
    if (newsIndex === -1) {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    
    news[newsIndex].viewCount += 1;
    
    const newsItem = news[newsIndex];
    const author = users.find(u => u._id === newsItem.author);
    const matchItem = newsItem.match ? matches.find(m => m._id === newsItem.match) : null;
    
    let enrichedMatch = null;
    if (matchItem) {
      const b1 = boxers.find(b => b._id === matchItem.boxer1);
      const b2 = boxers.find(b => b._id === matchItem.boxer2);
      enrichedMatch = {
        ...matchItem,
        boxer1: b1,
        boxer2: b2
      };
    }
    
    res.json({
      ...newsItem,
      author: author ? { _id: author._id, username: author.username } : null,
      match: enrichedMatch
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.post('/api/news', authMiddleware, upload.single('coverImage'), (req, res) => {
  const { title, content, summary, category, isPinned, isPublished, match, tags } = req.body;
  
  if (!title || !content) {
    return res.status(400).json({ errors: [{ msg: '标题和内容不能为空' }] });
  }
  
  try {
    const newNews = {
      _id: generateId(),
      title,
      content,
      summary: summary || (content.length > 200 ? content.substring(0, 200) + '...' : content),
      category: category || 'announcement',
      author: req.user.id,
      isPinned: isPinned === 'true',
      isPublished: isPublished !== undefined ? isPublished === 'true' : true,
      viewCount: 0,
      match: match || null,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      coverImage: req.file ? `/uploads/${req.file.filename}` : '',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    news.push(newNews);
    
    const author = users.find(u => u._id === req.user.id);
    res.json({
      ...newNews,
      author: author ? { _id: author._id, username: author.username } : null
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.put('/api/news/:id', authMiddleware, upload.single('coverImage'), (req, res) => {
  const { title, content, summary, category, isPinned, isPublished, match, tags } = req.body;
  
  try {
    const newsIndex = news.findIndex(n => n._id === req.params.id);
    
    if (newsIndex === -1) {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    
    const newsItem = news[newsIndex];
    
    if (newsItem.author !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限编辑此新闻' });
    }
    
    if (title) newsItem.title = title;
    if (content) {
      newsItem.content = content;
      newsItem.summary = summary || (content.length > 200 ? content.substring(0, 200) + '...' : content);
    }
    if (summary) newsItem.summary = summary;
    if (category) newsItem.category = category;
    if (isPinned !== undefined) newsItem.isPinned = isPinned === 'true';
    if (isPublished !== undefined) newsItem.isPublished = isPublished === 'true';
    if (match) newsItem.match = match;
    if (tags) newsItem.tags = tags.split(',').map(t => t.trim());
    if (req.file) newsItem.coverImage = `/uploads/${req.file.filename}`;
    newsItem.updatedAt = new Date();
    
    const author = users.find(u => u._id === newsItem.author);
    res.json({
      ...newsItem,
      author: author ? { _id: author._id, username: author.username } : null
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.delete('/api/news/:id', authMiddleware, (req, res) => {
  try {
    const newsIndex = news.findIndex(n => n._id === req.params.id);
    
    if (newsIndex === -1) {
      return res.status(404).json({ msg: '新闻不存在' });
    }
    
    const newsItem = news[newsIndex];
    
    if (newsItem.author !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限删除此新闻' });
    }
    
    news.splice(newsIndex, 1);
    res.json({ msg: '新闻已删除' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.get('/api/news/categories', (req, res) => {
  res.json(newsCategories);
});

app.get('/api/votes/match/:matchId', (req, res) => {
  try {
    const { matchId } = req.params;
    const { userId } = req.query;
    
    const matchVotes = votes.filter(v => v.match === matchId);
    
    const total = matchVotes.length;
    const boxer1Votes = matchVotes.filter(v => v.prediction === 'boxer1_win').length;
    const boxer2Votes = matchVotes.filter(v => v.prediction === 'boxer2_win').length;
    const drawVotes = matchVotes.filter(v => v.prediction === 'draw').length;
    
    let userVote = null;
    let userVoteId = null;
    if (userId) {
      const userVoteDoc = matchVotes.find(v => v.user === userId);
      if (userVoteDoc) {
        userVote = userVoteDoc.prediction;
        userVoteId = userVoteDoc._id;
      }
    }
    
    res.json({
      total,
      boxer1Votes,
      boxer2Votes,
      drawVotes,
      boxer1Percentage: total > 0 ? ((boxer1Votes / total) * 100).toFixed(1) : '0.0',
      boxer2Percentage: total > 0 ? ((boxer2Votes / total) * 100).toFixed(1) : '0.0',
      drawPercentage: total > 0 ? ((drawVotes / total) * 100).toFixed(1) : '0.0',
      userVote,
      userVoteId
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.post('/api/votes', authMiddleware, (req, res) => {
  const { match: matchId, prediction } = req.body;
  const userId = req.user.id;
  
  if (!matchId || !prediction) {
    return res.status(400).json({ errors: [{ msg: '比赛ID和预测结果不能为空' }] });
  }
  
  if (!['boxer1_win', 'boxer2_win', 'draw'].includes(prediction)) {
    return res.status(400).json({ errors: [{ msg: '无效的预测结果' }] });
  }
  
  try {
    const matchItem = matches.find(m => m._id === matchId);
    if (!matchItem) {
      return res.status(404).json({ msg: '比赛不存在' });
    }
    
    if (matchItem.status === 'completed') {
      return res.status(400).json({ msg: '比赛已结束，无法投票' });
    }
    
    const existingVote = votes.find(v => v.match === matchId && v.user === userId);
    if (existingVote) {
      return res.status(400).json({ msg: '您已为此比赛投过票' });
    }
    
    const newVote = {
      _id: generateId(),
      match: matchId,
      user: userId,
      prediction,
      createdAt: new Date()
    };
    
    votes.push(newVote);
    
    const matchVotes = votes.filter(v => v.match === matchId);
    const total = matchVotes.length;
    const boxer1Votes = matchVotes.filter(v => v.prediction === 'boxer1_win').length;
    const boxer2Votes = matchVotes.filter(v => v.prediction === 'boxer2_win').length;
    const drawVotes = matchVotes.filter(v => v.prediction === 'draw').length;
    
    res.json({
      msg: '投票成功',
      total,
      boxer1Votes,
      boxer2Votes,
      drawVotes,
      boxer1Percentage: total > 0 ? ((boxer1Votes / total) * 100).toFixed(1) : '0.0',
      boxer2Percentage: total > 0 ? ((boxer2Votes / total) * 100).toFixed(1) : '0.0',
      drawPercentage: total > 0 ? ((drawVotes / total) * 100).toFixed(1) : '0.0',
      userVote: prediction,
      userVoteId: newVote._id
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.put('/api/votes/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const { prediction } = req.body;
    const userId = req.user.id;
    
    if (!prediction) {
      return res.status(400).json({ errors: [{ msg: '预测结果不能为空' }] });
    }
    
    if (!['boxer1_win', 'boxer2_win', 'draw'].includes(prediction)) {
      return res.status(400).json({ errors: [{ msg: '无效的预测结果' }] });
    }
    
    const voteIndex = votes.findIndex(v => v._id === id);
    if (voteIndex === -1) {
      return res.status(404).json({ msg: '投票不存在' });
    }
    
    const voteItem = votes[voteIndex];
    
    if (voteItem.user !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限修改此投票' });
    }
    
    const matchItem = matches.find(m => m._id === voteItem.match);
    if (matchItem && matchItem.status === 'completed') {
      return res.status(400).json({ msg: '比赛已结束，无法修改投票' });
    }
    
    voteItem.prediction = prediction;
    voteItem.updatedAt = new Date();
    
    const matchId = voteItem.match;
    const matchVotes = votes.filter(v => v.match === matchId);
    const total = matchVotes.length;
    const boxer1Votes = matchVotes.filter(v => v.prediction === 'boxer1_win').length;
    const boxer2Votes = matchVotes.filter(v => v.prediction === 'boxer2_win').length;
    const drawVotes = matchVotes.filter(v => v.prediction === 'draw').length;
    
    res.json({
      msg: '投票已更新',
      total,
      boxer1Votes,
      boxer2Votes,
      drawVotes,
      boxer1Percentage: total > 0 ? ((boxer1Votes / total) * 100).toFixed(1) : '0.0',
      boxer2Percentage: total > 0 ? ((boxer2Votes / total) * 100).toFixed(1) : '0.0',
      drawPercentage: total > 0 ? ((drawVotes / total) * 100).toFixed(1) : '0.0',
      userVote: prediction,
      userVoteId: voteItem._id
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.delete('/api/votes/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const voteIndex = votes.findIndex(v => v._id === id);
    if (voteIndex === -1) {
      return res.status(404).json({ msg: '投票不存在' });
    }
    
    const voteItem = votes[voteIndex];
    
    if (voteItem.user !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限取消此投票' });
    }
    
    const matchId = voteItem.match;
    votes.splice(voteIndex, 1);
    
    const matchVotes = votes.filter(v => v.match === matchId);
    const total = matchVotes.length;
    const boxer1Votes = matchVotes.filter(v => v.prediction === 'boxer1_win').length;
    const boxer2Votes = matchVotes.filter(v => v.prediction === 'boxer2_win').length;
    const drawVotes = matchVotes.filter(v => v.prediction === 'draw').length;
    
    res.json({
      msg: '投票已取消',
      total,
      boxer1Votes,
      boxer2Votes,
      drawVotes,
      boxer1Percentage: total > 0 ? ((boxer1Votes / total) * 100).toFixed(1) : '0.0',
      boxer2Percentage: total > 0 ? ((boxer2Votes / total) * 100).toFixed(1) : '0.0',
      drawPercentage: total > 0 ? ((drawVotes / total) * 100).toFixed(1) : '0.0',
      userVote: null
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

app.get('/api/votes/user/:userId', authMiddleware, (req, res) => {
  try {
    const { userId } = req.params;
    
    if (userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限查看此用户的投票记录' });
    }
    
    const userVotes = votes.filter(v => v.user === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const enrichedVotes = userVotes.map(vote => {
      const matchItem = matches.find(m => m._id === vote.match);
      let enrichedMatch = null;
      if (matchItem) {
        const b1 = boxers.find(b => b._id === matchItem.boxer1);
        const b2 = boxers.find(b => b._id === matchItem.boxer2);
        enrichedMatch = {
          ...matchItem,
          boxer1: b1,
          boxer2: b2
        };
      }
      return {
        ...vote,
        match: enrichedMatch
      };
    });
    
    res.json(enrichedVotes);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT} (内存数据库模式)`);
  console.log('测试账号: admin@boxing.com / 123456');
  console.log('测试账号: user@boxing.com / 123456');
});

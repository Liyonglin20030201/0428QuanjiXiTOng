const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { users, boxers, matches, weightClasses, generateId } = require('./data/inMemoryDB');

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

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT} (内存数据库模式)`);
  console.log('测试账号: admin@boxing.com / 123456');
  console.log('测试账号: user@boxing.com / 123456');
});

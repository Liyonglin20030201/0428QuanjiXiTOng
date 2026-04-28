const bcrypt = require('bcryptjs');

let users = [];
let boxers = [];
let matches = [];
let nextUserId = 1;
let nextBoxerId = 1;
let nextMatchId = 1;

const weightClasses = [
  '蝇量级', '雏量级', '羽量级', '轻量级', '超轻量级',
  '次中量级', '超次中量级', '中量级', '超中量级',
  '轻重量级', '重量级'
];

const generateId = () => {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const initSampleData = async () => {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('123456', salt);

  users.push({
    _id: generateId(),
    username: 'admin',
    email: 'admin@boxing.com',
    password: hashedPassword,
    role: 'admin',
    createdAt: new Date()
  });

  users.push({
    _id: generateId(),
    username: 'user',
    email: 'user@boxing.com',
    password: hashedPassword,
    role: 'user',
    createdAt: new Date()
  });

  const sampleBoxers = [
    {
      name: '张三',
      avatar: '',
      weightClass: '轻量级',
      nationality: '中国',
      birthDate: new Date('1995-05-15'),
      height: 175,
      reach: 180,
      stance: 'orthodox',
      record: { wins: 25, losses: 3, draws: 1, kos: 18 },
      points: 1450,
      active: true,
      description: '中国著名轻量级拳手，技术全面，重拳出色。'
    },
    {
      name: '李四',
      avatar: '',
      weightClass: '轻量级',
      nationality: '美国',
      birthDate: new Date('1993-08-22'),
      height: 178,
      reach: 185,
      stance: 'southpaw',
      record: { wins: 28, losses: 2, draws: 0, kos: 22 },
      points: 1520,
      active: true,
      description: '左撇子拳手，速度快，反击犀利。'
    },
    {
      name: '王五',
      avatar: '',
      weightClass: '中量级',
      nationality: '英国',
      birthDate: new Date('1990-12-10'),
      height: 185,
      reach: 192,
      stance: 'orthodox',
      record: { wins: 32, losses: 5, draws: 2, kos: 25 },
      points: 1380,
      active: true,
      description: '经验丰富的中量级老将。'
    },
    {
      name: '赵六',
      avatar: '',
      weightClass: '重量级',
      nationality: '俄罗斯',
      birthDate: new Date('1992-03-25'),
      height: 198,
      reach: 205,
      stance: 'orthodox',
      record: { wins: 40, losses: 2, draws: 0, kos: 35 },
      points: 1600,
      active: true,
      description: '重量级霸主，KO率极高。'
    },
    {
      name: '钱七',
      avatar: '',
      weightClass: '羽量级',
      nationality: '日本',
      birthDate: new Date('1998-07-08'),
      height: 168,
      reach: 170,
      stance: 'southpaw',
      record: { wins: 18, losses: 1, draws: 0, kos: 12 },
      points: 1320,
      active: true,
      description: '年轻的羽量级新星。'
    }
  ];

  sampleBoxers.forEach(boxer => {
    boxers.push({
      _id: generateId(),
      ...boxer,
      createdAt: new Date()
    });
  });

  matches.push({
    _id: generateId(),
    date: new Date('2024-01-15'),
    eventName: '世界拳击锦标赛',
    venue: '拉斯维加斯MGM大酒店',
    weightClass: '轻量级',
    boxer1: boxers[0]._id,
    boxer2: boxers[1]._id,
    result: 'boxer2_win',
    method: 'UD',
    round: 12,
    time: '',
    description: '一场精彩的轻量级对决，双方打满12回合。',
    status: 'completed',
    createdAt: new Date()
  });

  matches.push({
    _id: generateId(),
    date: new Date('2024-02-20'),
    eventName: '重量级争霸赛',
    venue: '纽约麦迪逊广场花园',
    weightClass: '重量级',
    boxer1: boxers[3]._id,
    boxer2: boxers[2]._id,
    result: 'boxer1_win',
    method: 'KO',
    round: 5,
    time: '2:35',
    description: '重量级冠军战，赵六在第5回合KO获胜。',
    status: 'completed',
    createdAt: new Date()
  });

  matches.push({
    _id: generateId(),
    date: new Date('2024-05-10'),
    eventName: '羽量级挑战权赛',
    venue: '东京巨蛋',
    weightClass: '羽量级',
    boxer1: boxers[4]._id,
    boxer2: boxers[0]._id,
    result: 'pending',
    method: 'UD',
    round: null,
    time: '',
    description: '羽量级新星挑战轻量级冠军的跨级别对决。',
    status: 'upcoming',
    createdAt: new Date()
  });
};

initSampleData();

module.exports = {
  users,
  boxers,
  matches,
  weightClasses,
  generateId
};

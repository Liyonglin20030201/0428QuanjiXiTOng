const bcrypt = require('bcryptjs');

let users = [];
let boxers = [];
let matches = [];
let news = [];
let votes = [];

const weightClasses = [
  '蝇量级', '雏量级', '羽量级', '轻量级', '超轻量级',
  '次中量级', '超次中量级', '中量级', '超中量级',
  '轻重量级', '重量级'
];

const newsCategories = [
  { value: 'announcement', label: '公告通知' },
  { value: 'preview', label: '赛事预告' },
  { value: 'report', label: '赛事战报' },
  { value: 'interview', label: '拳手专访' }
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

  const adminUser = users[0];
  
  news.push({
    _id: generateId(),
    title: '📢 2024世界拳击锦标赛即将开幕',
    content: '<p>各位拳迷朋友们，期待已久的<strong>2024世界拳击锦标赛</strong>即将于下月隆重开幕！</p><p>本届赛事将汇聚全球顶尖拳手，争夺各个级别的冠军头衔。</p><ul><li>轻量级：张三 vs 李四（卫冕战）</li><li>重量级：赵六 vs 挑战者</li><li>中量级：王五将出战</li></ul><p>敬请期待更多精彩对决！</p>',
    summary: '2024世界拳击锦标赛即将于下月隆重开幕，汇聚全球顶尖拳手！',
    coverImage: '',
    category: 'announcement',
    author: adminUser._id,
    isPinned: true,
    isPublished: true,
    viewCount: 1256,
    match: null,
    tags: ['锦标赛', '公告', '2024'],
    createdAt: new Date(Date.now() - 86400000 * 3),
    updatedAt: new Date(Date.now() - 86400000 * 3)
  });

  news.push({
    _id: generateId(),
    title: '📋 羽量级挑战权赛前瞻：钱七 vs 张三',
    content: '<p>即将在东京巨蛋举行的<strong>羽量级挑战权赛</strong>备受关注！</p><p><strong>钱七</strong>（18胜1负）作为日本羽量级新星，近年来表现出色，拥有12次KO记录。</p><p><strong>张三</strong>（25胜3负）作为轻量级冠军，这次降体重挑战羽量级，体型优势明显。</p><p><strong>对比数据：</strong></p><ul><li>钱七：168cm / 170cm臂展 / KO率67%</li><li>张三：175cm / 180cm臂展 / KO率72%</li></ul><p>这场跨级别对决必将火花四射！</p>',
    summary: '羽量级新星钱七将挑战轻量级冠军张三，这场跨级别对决备受瞩目！',
    coverImage: '',
    category: 'preview',
    author: adminUser._id,
    isPinned: false,
    isPublished: true,
    viewCount: 892,
    match: matches[2]._id,
    tags: ['赛事预告', '羽量级', '钱七', '张三'],
    createdAt: new Date(Date.now() - 86400000 * 1),
    updatedAt: new Date(Date.now() - 86400000 * 1)
  });

  news.push({
    _id: generateId(),
    title: '🔥 战报：赵六第5回合KO王五 成功卫冕重量级冠军',
    content: '<p>昨晚在纽约麦迪逊广场花园进行的<strong>重量级争霸赛</strong>中，俄罗斯拳手<strong>赵六</strong>展现了恐怖的统治力！</p><p>比赛前4回合，双方互有攻守，但赵六的重拳一直给对手施压。</p><p>第5回合，赵六抓住机会，一记精准的右手重拳击打在英国拳手<strong>王五</strong>的下巴上，直接KO获胜！</p><p>这是赵六职业生涯第35次KO获胜，KO率高达惊人的87.5%！</p><p>赛后赵六表示：\"我希望能挑战更多高手，成为无可争议的重量级霸主！\"</p>',
    summary: '重量级霸主赵六在第5回合以一记重拳KO挑战者王五，成功卫冕冠军头衔！',
    coverImage: '',
    category: 'report',
    author: adminUser._id,
    isPinned: false,
    isPublished: true,
    viewCount: 3456,
    match: matches[1]._id,
    tags: ['战报', '重量级', '赵六', 'KO'],
    createdAt: new Date(Date.now() - 86400000 * 10),
    updatedAt: new Date(Date.now() - 86400000 * 10)
  });

  news.push({
    _id: generateId(),
    title: '🎤 专访李四：我是最好的轻量级拳手',
    content: '<p>近日，美国轻量级拳手<strong>李四</strong>接受了我们的独家专访。</p><p><strong>记者：</strong>恭喜你在世界拳击锦标赛中战胜张三，你现在的感受如何？</p><p><strong>李四：</strong>非常兴奋！这是我职业生涯中最重要的胜利之一。我知道张三是一个非常强的对手，所以我做了充分的准备。</p><p><strong>记者：</strong>作为左撇子拳手，你觉得这给你带来什么优势？</p><p><strong>李四：</strong>确实，大多数拳手都习惯对阵正统式拳手。我的左撇子站姿让很多对手不适应，再加上我的速度优势，这就是我的制胜法宝。</p><p><strong>记者：</strong>接下来有什么计划？</p><p><strong>李四：</strong>我想统一所有轻量级拳王头衔，然后升级挑战更高的级别。我相信我是这个时代最好的轻量级拳手！</p>',
    summary: '美国轻量级冠军李四在独家专访中表示，他将统一所有轻量级拳王头衔！',
    coverImage: '',
    category: 'interview',
    author: adminUser._id,
    isPinned: false,
    isPublished: true,
    viewCount: 2145,
    match: null,
    tags: ['专访', '李四', '轻量级'],
    createdAt: new Date(Date.now() - 86400000 * 7),
    updatedAt: new Date(Date.now() - 86400000 * 7)
  });

  news.push({
    _id: generateId(),
    title: '⚡ 系统维护公告',
    content: '<p>尊敬的用户：</p><p>为了提供更好的服务体验，系统将于<strong>本周日凌晨2:00-4:00</strong>进行例行维护。</p><p>维护期间可能会出现：</p><ul><li>网站访问缓慢</li><li>部分功能暂时不可用</li><li>数据提交延迟</li></ul><p>请您合理安排使用时间。维护完成后，我们将带来更流畅的体验！</p><p>感谢您的支持与理解！</p>',
    summary: '系统将于本周日凌晨2:00-4:00进行例行维护，请合理安排使用时间。',
    coverImage: '',
    category: 'announcement',
    author: adminUser._id,
    isPinned: true,
    isPublished: true,
    viewCount: 567,
    match: null,
    tags: ['维护', '公告'],
    createdAt: new Date(Date.now() - 86400000 * 5),
    updatedAt: new Date(Date.now() - 86400000 * 5)
  });

  const upcomingMatch = matches[2];
  const regularUser = users[1];
  
  votes.push({
    _id: generateId(),
    match: upcomingMatch._id,
    user: regularUser._id,
    prediction: 'boxer1_win',
    createdAt: new Date(Date.now() - 3600000 * 12)
  });

  votes.push({
    _id: generateId(),
    match: upcomingMatch._id,
    user: generateId(),
    prediction: 'boxer1_win',
    createdAt: new Date(Date.now() - 3600000 * 10)
  });

  votes.push({
    _id: generateId(),
    match: upcomingMatch._id,
    user: generateId(),
    prediction: 'boxer1_win',
    createdAt: new Date(Date.now() - 3600000 * 8)
  });

  votes.push({
    _id: generateId(),
    match: upcomingMatch._id,
    user: generateId(),
    prediction: 'boxer2_win',
    createdAt: new Date(Date.now() - 3600000 * 6)
  });

  votes.push({
    _id: generateId(),
    match: upcomingMatch._id,
    user: generateId(),
    prediction: 'boxer2_win',
    createdAt: new Date(Date.now() - 3600000 * 4)
  });
};

initSampleData();

module.exports = {
  users,
  boxers,
  matches,
  news,
  votes,
  weightClasses,
  newsCategories,
  generateId
};

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const db = require('./config/db').mongoURI;
mongoose
  .connect(db)
  .then(() => console.log('MongoDB Connected Successfully'))
  .catch(err => console.log('MongoDB Connection Error:', err));

const authRoutes = require('./routes/auth');
const boxerRoutes = require('./routes/boxers');
const matchRoutes = require('./routes/matches');
const rankingRoutes = require('./routes/rankings');
const newsRoutes = require('./routes/news');
const voteRoutes = require('./routes/votes');

app.use('/api/auth', authRoutes);
app.use('/api/boxers', boxerRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/rankings', rankingRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/votes', voteRoutes);

app.get('/', (req, res) => {
  res.send('拳击信息系统API服务正在运行...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

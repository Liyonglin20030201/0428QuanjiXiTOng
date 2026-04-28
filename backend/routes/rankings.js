const express = require('express');
const router = express.Router();
const Boxer = require('../models/Boxer');
const Match = require('../models/Match');

const weightClasses = [
  '蝇量级', '雏量级', '羽量级', '轻量级', '超轻量级',
  '次中量级', '超次中量级', '中量级', '超中量级',
  '轻重量级', '重量级'
];

router.get('/', async (req, res) => {
  try {
    const { weightClass, limit = 10 } = req.query;
    let filter = { active: true };
    
    if (weightClass) {
      filter.weightClass = weightClass;
    }
    
    const boxers = await Boxer.find(filter)
      .sort({ points: -1 })
      .limit(parseInt(limit));
    
    const rankings = boxers.map((boxer, index) => ({
      rank: index + 1,
      ...boxer._doc
    }));
    
    res.json(rankings);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/by-weightclass', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const rankingsByClass = {};
    
    for (const wc of weightClasses) {
      const boxers = await Boxer.find({ 
        weightClass: wc, 
        active: true 
      })
        .sort({ points: -1 })
        .limit(parseInt(limit));
      
      rankingsByClass[wc] = boxers.map((boxer, index) => ({
        rank: index + 1,
        ...boxer._doc
      }));
    }
    
    res.json(rankingsByClass);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/stats/wins-losses', async (req, res) => {
  try {
    const boxers = await Boxer.find({ active: true }).select('name record');
    
    const stats = boxers.map(boxer => ({
      name: boxer.name,
      wins: boxer.record.wins,
      losses: boxer.record.losses,
      draws: boxer.record.draws
    })).filter(stat => stat.wins + stat.losses + stat.draws > 0);
    
    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/stats/ko-rate', async (req, res) => {
  try {
    const boxers = await Boxer.find({ active: true }).select('name record');
    
    const stats = boxers
      .map(boxer => {
        const totalFights = boxer.record.wins + boxer.record.losses + boxer.record.draws;
        const koRate = totalFights > 0 ? (boxer.record.kos / boxer.record.wins) * 100 : 0;
        return {
          name: boxer.name,
          kos: boxer.record.kos,
          totalWins: boxer.record.wins,
          koRate: parseFloat(koRate.toFixed(2))
        };
      })
      .filter(stat => stat.totalWins > 0)
      .sort((a, b) => b.koRate - a.koRate);
    
    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/stats/methods', async (req, res) => {
  try {
    const completedMatches = await Match.find({ 
      status: 'completed',
      result: { $nin: ['pending', 'no_contest'] }
    }).select('method');
    
    const methodCounts = {};
    completedMatches.forEach(match => {
      if (match.method) {
        methodCounts[match.method] = (methodCounts[match.method] || 0) + 1;
      }
    });
    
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
    
    const stats = Object.keys(methodCounts).map(key => ({
      method: methodLabels[key] || key,
      count: methodCounts[key]
    }));
    
    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/weightclasses', (req, res) => {
  res.json(weightClasses);
});

router.get('/boxer/:id/recent-matches', async (req, res) => {
  try {
    const { id } = req.params;
    
    const boxer = await Boxer.findById(id);
    if (!boxer) {
      return res.status(404).json({ msg: '拳手不存在' });
    }
    
    const boxerMatches = await Match.find({
      $or: [{ boxer1: id }, { boxer2: id }],
      status: 'completed'
    })
      .populate('boxer1', 'name avatar')
      .populate('boxer2', 'name avatar')
      .sort({ date: -1 })
      .limit(5);
    
    const result = boxerMatches.map(match => {
      const isBoxer1 = match.boxer1._id.toString() === id;
      const opponent = isBoxer1 ? match.boxer2 : match.boxer1;
      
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
        opponent: opponent ? { _id: opponent._id, name: opponent.name } : null,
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

module.exports = router;

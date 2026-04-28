const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Vote = require('../models/Vote');
const Match = require('../models/Match');

router.get('/match/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;
    const { userId } = req.query;
    
    const votes = await Vote.find({ match: matchId });
    
    const total = votes.length;
    const boxer1Votes = votes.filter(v => v.prediction === 'boxer1_win').length;
    const boxer2Votes = votes.filter(v => v.prediction === 'boxer2_win').length;
    const drawVotes = votes.filter(v => v.prediction === 'draw').length;
    
    let userVote = null;
    let userVoteId = null;
    if (userId) {
      const userVoteDoc = votes.find(v => v.user.toString() === userId);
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

router.post(
  '/',
  auth,
  [
    check('match', '比赛ID不能为空').not().isEmpty(),
    check('prediction', '预测结果不能为空').isIn(['boxer1_win', 'boxer2_win', 'draw'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { match: matchId, prediction } = req.body;
    const userId = req.user.id;
    
    try {
      const match = await Match.findById(matchId);
      if (!match) {
        return res.status(404).json({ msg: '比赛不存在' });
      }
      
      if (match.status === 'completed') {
        return res.status(400).json({ msg: '比赛已结束，无法投票' });
      }
      
      const existingVote = await Vote.findOne({ match: matchId, user: userId });
      if (existingVote) {
        return res.status(400).json({ msg: '您已为此比赛投过票' });
      }
      
      const vote = new Vote({
        match: matchId,
        user: userId,
        prediction
      });
      
      await vote.save();
      
      const votes = await Vote.find({ match: matchId });
      const total = votes.length;
      const boxer1Votes = votes.filter(v => v.prediction === 'boxer1_win').length;
      const boxer2Votes = votes.filter(v => v.prediction === 'boxer2_win').length;
      const drawVotes = votes.filter(v => v.prediction === 'draw').length;
      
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
        userVoteId: vote._id
      });
    } catch (err) {
      console.error(err.message);
      if (err.code === 11000) {
        return res.status(400).json({ msg: '您已为此比赛投过票' });
      }
      res.status(500).send('服务器错误');
    }
  }
);

router.put(
  '/:id',
  auth,
  [
    check('prediction', '预测结果不能为空').isIn(['boxer1_win', 'boxer2_win', 'draw'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { prediction } = req.body;
    const { id } = req.params;
    const userId = req.user.id;
    
    try {
      const vote = await Vote.findById(id);
      if (!vote) {
        return res.status(404).json({ msg: '投票不存在' });
      }
      
      if (vote.user.toString() !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ msg: '无权限修改此投票' });
      }
      
      const match = await Match.findById(vote.match);
      if (match && match.status === 'completed') {
        return res.status(400).json({ msg: '比赛已结束，无法修改投票' });
      }
      
      vote.prediction = prediction;
      await vote.save();
      
      const votes = await Vote.find({ match: vote.match });
      const total = votes.length;
      const boxer1Votes = votes.filter(v => v.prediction === 'boxer1_win').length;
      const boxer2Votes = votes.filter(v => v.prediction === 'boxer2_win').length;
      const drawVotes = votes.filter(v => v.prediction === 'draw').length;
      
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
        userVoteId: vote._id
      });
    } catch (err) {
      console.error(err.message);
      res.status(500).send('服务器错误');
    }
  }
);

router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const vote = await Vote.findById(id);
    if (!vote) {
      return res.status(404).json({ msg: '投票不存在' });
    }
    
    if (vote.user.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限删除此投票' });
    }
    
    const matchId = vote.match;
    await Vote.findByIdAndRemove(id);
    
    const votes = await Vote.find({ match: matchId });
    const total = votes.length;
    const boxer1Votes = votes.filter(v => v.prediction === 'boxer1_win').length;
    const boxer2Votes = votes.filter(v => v.prediction === 'boxer2_win').length;
    const drawVotes = votes.filter(v => v.prediction === 'draw').length;
    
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

router.get('/user/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ msg: '无权限查看此用户的投票记录' });
    }
    
    const votes = await Vote.find({ user: userId })
      .populate({
        path: 'match',
        populate: [
          { path: 'boxer1', select: 'name avatar' },
          { path: 'boxer2', select: 'name avatar' }
        ]
      })
      .sort({ createdAt: -1 });
    
    res.json(votes);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

module.exports = router;

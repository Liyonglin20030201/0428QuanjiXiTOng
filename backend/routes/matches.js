const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Match = require('../models/Match');
const Boxer = require('../models/Boxer');

router.get('/', async (req, res) => {
  try {
    const { status, weightClass, boxer } = req.query;
    let filter = {};
    
    if (status) {
      filter.status = status;
    }
    
    if (weightClass) {
      filter.weightClass = weightClass;
    }
    
    if (boxer) {
      filter.$or = [{ boxer1: boxer }, { boxer2: boxer }];
    }
    
    const matches = await Match.find(filter)
      .populate('boxer1', 'name avatar record points')
      .populate('boxer2', 'name avatar record points')
      .sort({ date: -1 });
    
    res.json(matches);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.get('/:id', async (req, res) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('boxer1', 'name avatar record points weightClass nationality')
      .populate('boxer2', 'name avatar record points weightClass nationality');
    
    if (!match) {
      return res.status(404).json({ msg: '赛事不存在' });
    }
    
    res.json(match);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: '赛事不存在' });
    }
    res.status(500).send('服务器错误');
  }
});

router.post(
  '/',
  auth,
  [
    check('date', '比赛日期不能为空').not().isEmpty(),
    check('eventName', '赛事名称不能为空').not().isEmpty(),
    check('weightClass', '体重级别不能为空').not().isEmpty(),
    check('boxer1', '拳手1不能为空').not().isEmpty(),
    check('boxer2', '拳手2不能为空').not().isEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { date, eventName, venue, weightClass, boxer1, boxer2, result, method, round, time, description, status } = req.body;
    
    try {
      const b1 = await Boxer.findById(boxer1);
      const b2 = await Boxer.findById(boxer2);
      
      if (!b1 || !b2) {
        return res.status(404).json({ msg: '拳手不存在' });
      }
      
      const match = new Match({
        date,
        eventName,
        venue,
        weightClass,
        boxer1,
        boxer2,
        result,
        method,
        round,
        time,
        description,
        status
      });
      
      await match.save();
      
      const newMatch = await Match.findById(match._id)
        .populate('boxer1', 'name avatar record points')
        .populate('boxer2', 'name avatar record points');
      
      res.json(newMatch);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('服务器错误');
    }
  }
);

router.put(
  '/:id',
  auth,
  async (req, res) => {
    const { date, eventName, venue, weightClass, boxer1, boxer2, result, method, round, time, description, status } = req.body;
    
    const matchFields = {};
    if (date) matchFields.date = date;
    if (eventName) matchFields.eventName = eventName;
    if (venue) matchFields.venue = venue;
    if (weightClass) matchFields.weightClass = weightClass;
    if (boxer1) matchFields.boxer1 = boxer1;
    if (boxer2) matchFields.boxer2 = boxer2;
    if (result) matchFields.result = result;
    if (method) matchFields.method = method;
    if (round) matchFields.round = round;
    if (time) matchFields.time = time;
    if (description) matchFields.description = description;
    if (status) matchFields.status = status;
    
    try {
      let match = await Match.findById(req.params.id);
      
      if (!match) {
        return res.status(404).json({ msg: '赛事不存在' });
      }
      
      const oldResult = match.result;
      const oldStatus = match.status;
      
      match = await Match.findByIdAndUpdate(
        req.params.id,
        { $set: matchFields },
        { new: true }
      );
      
      const isStatusChangedToCompleted = oldStatus !== 'completed' && status === 'completed';
      const isResultChangedFromPending = oldResult === 'pending' && result && result !== 'pending';
      
      if ((isStatusChangedToCompleted || isResultChangedFromPending) && result && result !== 'pending') {
        const boxer1Obj = await Boxer.findById(match.boxer1);
        const boxer2Obj = await Boxer.findById(match.boxer2);
        
        if (boxer1Obj && boxer2Obj) {
          const pointsChange = 25;
          
          if (result === 'boxer1_win') {
            boxer1Obj.record.wins += 1;
            boxer1Obj.points += pointsChange;
            if (method === 'KO' || method === 'TKO') {
              boxer1Obj.record.kos += 1;
            }
            boxer2Obj.record.losses += 1;
            boxer2Obj.points = Math.max(0, boxer2Obj.points - pointsChange);
          } else if (result === 'boxer2_win') {
            boxer2Obj.record.wins += 1;
            boxer2Obj.points += pointsChange;
            if (method === 'KO' || method === 'TKO') {
              boxer2Obj.record.kos += 1;
            }
            boxer1Obj.record.losses += 1;
            boxer1Obj.points = Math.max(0, boxer1Obj.points - pointsChange);
          } else if (result === 'draw') {
            boxer1Obj.record.draws += 1;
            boxer2Obj.record.draws += 1;
          }
          
          await boxer1Obj.save();
          await boxer2Obj.save();
        }
      }
      
      const updatedMatch = await Match.findById(match._id)
        .populate('boxer1', 'name avatar record points')
        .populate('boxer2', 'name avatar record points');
      
      res.json(updatedMatch);
    } catch (err) {
      console.error(err.message);
      if (err.kind === 'ObjectId') {
        return res.status(404).json({ msg: '赛事不存在' });
      }
      res.status(500).send('服务器错误');
    }
  }
);

router.delete('/:id', auth, async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    
    if (!match) {
      return res.status(404).json({ msg: '赛事不存在' });
    }
    
    await Match.findByIdAndRemove(req.params.id);
    res.json({ msg: '赛事已删除' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: '赛事不存在' });
    }
    res.status(500).send('服务器错误');
  }
});

module.exports = router;

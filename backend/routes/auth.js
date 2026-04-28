const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const config = require('../config/db');
const auth = require('../middleware/auth');
const User = require('../models/User');

router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('服务器错误');
  }
});

router.post(
  '/register',
  [
    check('username', '用户名不能为空').not().isEmpty(),
    check('email', '请输入有效的邮箱地址').isEmail(),
    check('password', '密码至少6个字符').isLength({ min: 6 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { username, email, password, role } = req.body;
    
    try {
      let user = await User.findOne({ email });
      if (user) {
        return res.status(400).json({ errors: [{ msg: '用户已存在' }] });
      }
      
      user = await User.findOne({ username });
      if (user) {
        return res.status(400).json({ errors: [{ msg: '用户名已存在' }] });
      }
      
      user = new User({
        username,
        email,
        password,
        role: role || 'user'
      });
      
      await user.save();
      
      const payload = {
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      };
      
      jwt.sign(
        payload,
        config.jwtSecret,
        { expiresIn: '7d' },
        (err, token) => {
          if (err) throw err;
          res.json({ 
            token, 
            user: { 
              id: user.id, 
              username: user.username, 
              email: user.email, 
              role: user.role 
            } 
          });
        }
      );
    } catch (err) {
      console.error(err.message);
      res.status(500).send('服务器错误');
    }
  }
);

router.post(
  '/login',
  [
    check('email', '请输入有效的邮箱地址').isEmail(),
    check('password', '密码不能为空').exists()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { email, password } = req.body;
    
    try {
      let user = await User.findOne({ email });
      if (!user) {
        return res.status(400).json({ errors: [{ msg: '用户不存在' }] });
      }
      
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(400).json({ errors: [{ msg: '密码错误' }] });
      }
      
      const payload = {
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      };
      
      jwt.sign(
        payload,
        config.jwtSecret,
        { expiresIn: '7d' },
        (err, token) => {
          if (err) throw err;
          res.json({ 
            token, 
            user: { 
              id: user.id, 
              username: user.username, 
              email: user.email, 
              role: user.role 
            } 
          });
        }
      );
    } catch (err) {
      console.error(err.message);
      res.status(500).send('服务器错误');
    }
  }
);

module.exports = router;

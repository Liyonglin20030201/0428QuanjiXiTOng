import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

function AddMatch({ user }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    date: '',
    eventName: '',
    venue: '',
    weightClass: '',
    boxer1: '',
    boxer2: '',
    result: 'pending',
    method: 'UD',
    round: '',
    time: '',
    description: '',
    status: 'upcoming'
  });
  const [boxers, setBoxers] = useState([]);
  const [weightClasses, setWeightClasses] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const weightClassOptions = [
    '蝇量级', '雏量级', '羽量级', '轻量级', '超轻量级',
    '次中量级', '超次中量级', '中量级', '超中量级',
    '轻重量级', '重量级'
  ];

  const resultOptions = [
    { value: 'pending', label: '待定' },
    { value: 'boxer1_win', label: '拳手1获胜' },
    { value: 'boxer2_win', label: '拳手2获胜' },
    { value: 'draw', label: '平局' },
    { value: 'no_contest', label: '无结果' }
  ];

  const methodOptions = [
    { value: 'UD', label: '一致判定 (UD)' },
    { value: 'SD', label: '分歧判定 (SD)' },
    { value: 'MD', label: '多数判定 (MD)' },
    { value: 'KO', label: '击倒 (KO)' },
    { value: 'TKO', label: '技术击倒 (TKO)' },
    { value: 'RTD', label: '角落弃权 (RTD)' },
    { value: 'DQ', label: '取消资格 (DQ)' },
    { value: 'TD', label: '技术判定 (TD)' },
    { value: 'NC', label: '无结果 (NC)' }
  ];

  const statusOptions = [
    { value: 'upcoming', label: '即将进行' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' }
  ];

  useEffect(() => {
    fetchBoxers();
  }, []);

  const fetchBoxers = async () => {
    try {
      const res = await axios.get('/api/boxers');
      setBoxers(res.data);
    } catch (err) {
      console.error('获取拳手列表失败:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.eventName.trim()) {
      setError('请输入赛事名称');
      return;
    }
    if (!formData.date) {
      setError('请选择比赛日期');
      return;
    }
    if (!formData.weightClass) {
      setError('请选择体重级别');
      return;
    }
    if (!formData.boxer1) {
      setError('请选择拳手1');
      return;
    }
    if (!formData.boxer2) {
      setError('请选择拳手2');
      return;
    }
    if (formData.boxer1 === formData.boxer2) {
      setError('两个拳手不能相同');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const submitData = { ...formData };
      
      if (!submitData.round) delete submitData.round;
      if (!submitData.time) delete submitData.time;
      if (!submitData.venue) delete submitData.venue;
      if (!submitData.description) delete submitData.description;

      const res = await axios.post('/api/matches', submitData);
      navigate(`/matches/${res.data._id}`);
    } catch (err) {
      console.error('保存赛事失败:', err);
      if (err.response && err.response.data && err.response.data.errors) {
        setError(err.response.data.errors[0].msg);
      } else {
        setError('保存失败，请重试');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <Link to="/matches" className="btn btn-secondary btn-small">← 返回</Link>
          <h2 className="card-title" style={{ margin: 0 }}>添加赛事</h2>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">赛事名称 *</label>
            <input
              type="text"
              name="eventName"
              className="form-input"
              value={formData.eventName}
              onChange={handleChange}
              placeholder="请输入赛事名称"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">比赛日期 *</label>
            <input
              type="datetime-local"
              name="date"
              className="form-input"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">比赛地点</label>
            <input
              type="text"
              name="venue"
              className="form-input"
              value={formData.venue}
              onChange={handleChange}
              placeholder="请输入比赛地点"
            />
          </div>

          <div className="form-group">
            <label className="form-label">体重级别 *</label>
            <select
              name="weightClass"
              className="form-select"
              value={formData.weightClass}
              onChange={handleChange}
              required
            >
              <option value="">请选择体重级别</option>
              {weightClassOptions.map(wc => (
                <option key={wc} value={wc}>{wc}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">拳手1 *</label>
            <select
              name="boxer1"
              className="form-select"
              value={formData.boxer1}
              onChange={handleChange}
              required
            >
              <option value="">请选择拳手1</option>
              {boxers.map(boxer => (
                <option key={boxer._id} value={boxer._id}>
                  {boxer.name} ({boxer.weightClass})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">拳手2 *</label>
            <select
              name="boxer2"
              className="form-select"
              value={formData.boxer2}
              onChange={handleChange}
              required
            >
              <option value="">请选择拳手2</option>
              {boxers.map(boxer => (
                <option key={boxer._id} value={boxer._id}>
                  {boxer.name} ({boxer.weightClass})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">赛事状态</label>
            <select
              name="status"
              className="form-select"
              value={formData.status}
              onChange={handleChange}
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '15px', color: '#1a1a2e', fontSize: '1.1rem' }}>比赛结果（如果已完成）</h3>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">比赛结果</label>
              <select
                name="result"
                className="form-select"
                value={formData.result}
                onChange={handleChange}
              >
                {resultOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">获胜方式</label>
              <select
                name="method"
                className="form-select"
                value={formData.method}
                onChange={handleChange}
              >
                {methodOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">回合数</label>
              <input
                type="number"
                name="round"
                className="form-input"
                value={formData.round}
                onChange={handleChange}
                placeholder="如: 5"
                min="1"
                max="12"
              />
            </div>

            <div className="form-group">
              <label className="form-label">时间</label>
              <input
                type="text"
                name="time"
                className="form-input"
                value={formData.time}
                onChange={handleChange}
                placeholder="如: 2:35"
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">赛事描述</label>
          <textarea
            name="description"
            className="form-textarea"
            value={formData.description}
            onChange={handleChange}
            placeholder="请输入赛事描述..."
          />
        </div>

        <div style={{ display: 'flex', gap: '15px' }}>
          <button
            type="submit"
            className="btn btn-primary btn-large"
            disabled={loading}
          >
            {loading ? '保存中...' : '添加赛事'}
          </button>
          <Link to="/matches" className="btn btn-secondary btn-large">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}

export default AddMatch;

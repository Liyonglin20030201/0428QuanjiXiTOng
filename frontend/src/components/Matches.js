import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

function Matches({ user }) {
  const [matches, setMatches] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    weightClass: ''
  });
  const [weightClasses, setWeightClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWeightClasses();
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [filters]);

  const fetchWeightClasses = async () => {
    try {
      const res = await axios.get('/api/rankings/weightclasses');
      setWeightClasses(res.data);
    } catch (err) {
      console.error('获取体重级别失败:', err);
    }
  };

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.weightClass) params.weightClass = filters.weightClass;

      const res = await axios.get('/api/matches', { params });
      setMatches(res.data);
    } catch (err) {
      console.error('获取赛事列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      upcoming: { text: '即将进行', class: 'badge-warning' },
      completed: { text: '已完成', class: 'badge-success' },
      cancelled: { text: '已取消', class: 'badge-danger' }
    };
    return badges[status] || { text: status, class: 'badge-info' };
  };

  const getResultText = (match) => {
    if (match.status !== 'completed' || match.result === 'pending') {
      return null;
    }
    
    const resultTexts = {
      boxer1_win: `${match.boxer1?.name} 获胜`,
      boxer2_win: `${match.boxer2?.name} 获胜`,
      draw: '平局',
      no_contest: '无结果'
    };
    
    let text = resultTexts[match.result] || '';
    if (match.method) {
      text += ` (${match.method})`;
    }
    if (match.round) {
      text += ` 第${match.round}回合`;
    }
    return text;
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">📅 赛事列表</h2>
          {user && (
            <Link to="/matches/add" className="btn btn-primary">
              + 添加赛事
            </Link>
          )}
        </div>

        <div className="filter-container">
          <div className="filter-item">
            <label>赛事状态</label>
            <select
              name="status"
              className="form-select"
              value={filters.status}
              onChange={handleFilterChange}
            >
              <option value="">全部状态</option>
              <option value="upcoming">即将进行</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
            </select>
          </div>
          <div className="filter-item">
            <label>体重级别</label>
            <select
              name="weightClass"
              className="form-select"
              value={filters.weightClass}
              onChange={handleFilterChange}
            >
              <option value="">全部级别</option>
              {weightClasses.map(wc => (
                <option key={wc} value={wc}>{wc}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-container" style={{ padding: '40px' }}>
            <div className="loading">加载中...</div>
          </div>
        ) : matches.length > 0 ? (
          matches.map((match) => {
            const statusBadge = getStatusBadge(match.status);
            return (
              <Link
                key={match._id}
                to={`/matches/${match._id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="match-card">
                  <div className="match-header">
                    <div className="match-info">
                      <span className={`badge ${statusBadge.class}`}>{statusBadge.text}</span>
                      <span className="badge badge-primary">{match.eventName}</span>
                      <span>{formatDate(match.date)}</span>
                    </div>
                    <span className="badge badge-info">{match.weightClass}</span>
                  </div>
                  <div className="match-boxers">
                    <div className="match-boxer left">
                      <div className="boxer-avatar" style={{ width: 50, height: 50, borderRadius: '50%', fontSize: '1.5rem' }}>
                        {match.boxer1?.avatar ? (
                          <img src={match.boxer1.avatar} alt={match.boxer1.name} />
                        ) : (
                          <span>🥊</span>
                        )}
                      </div>
                      <div>
                        <div style={{ 
                          fontWeight: 'bold',
                          color: match.result === 'boxer1_win' ? '#28a745' : 
                                 match.result === 'boxer2_win' ? '#dc3545' : '#333'
                        }}>
                          {match.boxer1?.name || 'TBA'}
                          {match.result === 'boxer1_win' && ' 🏆'}
                        </div>
                        <div style={{ fontSize: 12, color: '#666' }}>
                          {match.boxer1?.record ? `${match.boxer1.record.wins}-${match.boxer1.record.losses}-${match.boxer1.record.draws}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="match-vs">VS</div>
                    <div className="match-boxer right">
                      <div>
                        <div style={{ 
                          fontWeight: 'bold',
                          color: match.result === 'boxer2_win' ? '#28a745' : 
                                 match.result === 'boxer1_win' ? '#dc3545' : '#333'
                        }}>
                          {match.boxer2?.name || 'TBA'}
                          {match.result === 'boxer2_win' && ' 🏆'}
                        </div>
                        <div style={{ fontSize: 12, color: '#666' }}>
                          {match.boxer2?.record ? `${match.boxer2.record.wins}-${match.boxer2.record.losses}-${match.boxer2.record.draws}` : ''}
                        </div>
                      </div>
                      <div className="boxer-avatar" style={{ width: 50, height: 50, borderRadius: '50%', fontSize: '1.5rem' }}>
                        {match.boxer2?.avatar ? (
                          <img src={match.boxer2.avatar} alt={match.boxer2.name} />
                        ) : (
                          <span>🥊</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {getResultText(match) && (
                    <div className="match-result">
                      <span style={{ fontWeight: 'bold' }}>{getResultText(match)}</span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })
        ) : (
          <div className="alert alert-info">暂无赛事数据</div>
        )}
      </div>
    </div>
  );
}

export default Matches;

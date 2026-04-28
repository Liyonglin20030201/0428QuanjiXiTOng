import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

function Boxers({ user }) {
  const [boxers, setBoxers] = useState([]);
  const [weightClasses, setWeightClasses] = useState([]);
  const [filters, setFilters] = useState({
    weightClass: '',
    active: '',
    search: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWeightClasses();
  }, []);

  useEffect(() => {
    fetchBoxers();
  }, [filters]);

  const fetchWeightClasses = async () => {
    try {
      const res = await axios.get('/api/rankings/weightclasses');
      setWeightClasses(res.data);
    } catch (err) {
      console.error('获取体重级别失败:', err);
    }
  };

  const fetchBoxers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.weightClass) params.weightClass = filters.weightClass;
      if (filters.active !== '') params.active = filters.active;
      if (filters.search) params.search = filters.search;

      const res = await axios.get('/api/boxers', { params });
      setBoxers(res.data);
    } catch (err) {
      console.error('获取拳手列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">🥊 拳手列表</h2>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Link to="/compare" className="btn btn-outline" style={{ color: '#e94560', borderColor: '#e94560' }}>
              ⚔️ 拳手对比
            </Link>
            {user && (
              <Link to="/boxers/add" className="btn btn-primary">
                + 添加拳手
              </Link>
            )}
          </div>
        </div>

        <div className="filter-container">
          <div className="filter-item">
            <label>搜索拳手</label>
            <input
              type="text"
              name="search"
              className="form-input"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="输入拳手姓名..."
            />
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
          <div className="filter-item">
            <label>状态</label>
            <select
              name="active"
              className="form-select"
              value={filters.active}
              onChange={handleFilterChange}
            >
              <option value="">全部状态</option>
              <option value="true">现役</option>
              <option value="false">退役</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-container" style={{ padding: '40px' }}>
            <div className="loading">加载中...</div>
          </div>
        ) : boxers.length > 0 ? (
          <div className="boxers-grid">
            {boxers.map((boxer) => (
              <Link
                key={boxer._id}
                to={`/boxers/${boxer._id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="boxer-card">
                  <div className="boxer-avatar">
                    {boxer.avatar ? (
                      <img src={boxer.avatar} alt={boxer.name} />
                    ) : (
                      <span>🥊</span>
                    )}
                  </div>
                  <div className="boxer-info">
                    <h3 className="boxer-name">{boxer.name}</h3>
                    <div className="boxer-meta">
                      <span className="badge badge-info">{boxer.weightClass}</span>
                      <span className="badge badge-warning">{boxer.points} 积分</span>
                      <span className={`badge ${boxer.active ? 'badge-success' : 'badge-danger'}`}>
                        {boxer.active ? '现役' : '退役'}
                      </span>
                    </div>
                    <div className="boxer-record">
                      <div className="record-item">
                        <span className="record-value wins-color">{boxer.record.wins}</span>
                        <span className="record-label">胜</span>
                      </div>
                      <div className="record-item">
                        <span className="record-value losses-color">{boxer.record.losses}</span>
                        <span className="record-label">负</span>
                      </div>
                      <div className="record-item">
                        <span className="record-value draws-color">{boxer.record.draws}</span>
                        <span className="record-label">平</span>
                      </div>
                      <div className="record-item">
                        <span className="record-value kos-color">{boxer.record.kos}</span>
                        <span className="record-label">KO</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="alert alert-info">暂无拳手数据</div>
        )}
      </div>
    </div>
  );
}

export default Boxers;

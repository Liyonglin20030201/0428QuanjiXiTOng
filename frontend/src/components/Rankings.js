import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

function Rankings() {
  const [rankingsByClass, setRankingsByClass] = useState({});
  const [selectedClass, setSelectedClass] = useState('');
  const [weightClasses, setWeightClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWeightClasses();
    fetchRankings();
  }, []);

  const fetchWeightClasses = async () => {
    try {
      const res = await axios.get('/api/rankings/weightclasses');
      setWeightClasses(res.data);
    } catch (err) {
      console.error('获取体重级别失败:', err);
    }
  };

  const fetchRankings = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/rankings/by-weightclass?limit=10');
      setRankingsByClass(res.data);
    } catch (err) {
      console.error('获取排名数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRankingNumberClass = (rank) => {
    if (rank === 1) return 'gold';
    if (rank === 2) return 'silver';
    if (rank === 3) return 'bronze';
    return 'default';
  };

  const filteredClasses = selectedClass 
    ? [selectedClass] 
    : weightClasses.filter(wc => rankingsByClass[wc]?.length > 0);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">🏆 积分排名</h2>
          <div style={{ display: 'flex', gap: '10px' }}>
            <select
              className="form-select"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              style={{ minWidth: '200px' }}
            >
              <option value="">全部级别</option>
              {weightClasses.map(wc => (
                <option key={wc} value={wc}>{wc}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="rankings-container">
          {filteredClasses.map(weightClass => {
            const rankings = rankingsByClass[weightClass] || [];
            if (rankings.length === 0) return null;

            return (
              <div key={weightClass} className="ranking-card">
                <div className="ranking-card-header">
                  <h3 style={{ fontSize: '1.1rem', color: '#1a1a2e', margin: 0 }}>
                    {weightClass}
                  </h3>
                  <span className="badge badge-info">{rankings.length} 位拳手</span>
                </div>

                {rankings.map((boxer) => (
                  <Link
                    key={boxer._id}
                    to={`/boxers/${boxer._id}`}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div className="ranking-item">
                      <div className={`ranking-number ${getRankingNumberClass(boxer.rank)}`}>
                        {boxer.rank}
                      </div>
                      <div className="boxer-avatar" style={{ 
                        width: 40, height: 40, borderRadius: '50%', fontSize: '1rem', marginRight: '12px'
                      }}>
                        {boxer.avatar ? (
                          <img src={boxer.avatar} alt={boxer.name} />
                        ) : (
                          <span>🥊</span>
                        )}
                      </div>
                      <div className="ranking-info">
                        <div className="ranking-name">{boxer.name}</div>
                        <div className="ranking-points">
                          {boxer.record.wins}胜-{boxer.record.losses}负-{boxer.record.draws}平 | 
                          <span style={{ color: '#e94560', fontWeight: 'bold', marginLeft: '5px' }}>
                            {boxer.points} 积分
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            );
          })}
        </div>

        {filteredClasses.length === 0 && (
          <div className="alert alert-info">暂无排名数据</div>
        )}
      </div>
    </div>
  );
}

export default Rankings;

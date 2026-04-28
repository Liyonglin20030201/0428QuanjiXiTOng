import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

function BoxerDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [boxer, setBoxer] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    fetchBoxer();
  }, [id]);

  const fetchBoxer = async () => {
    try {
      setLoading(true);
      const boxerRes = await axios.get(`/api/boxers/${id}`);
      setBoxer(boxerRes.data);

      const matchesRes = await axios.get(`/api/matches?boxer=${id}`);
      setMatches(matchesRes.data);
    } catch (err) {
      console.error('获取拳手详情失败:', err);
      setError('拳手不存在');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/boxers/${id}`);
      navigate('/boxers');
    } catch (err) {
      console.error('删除拳手失败:', err);
      setError('删除失败，请重试');
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const calculateAge = (birthDate) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const getStanceText = (stance) => {
    const stances = {
      orthodox: '正统式',
      southpaw: '左撇子',
      switch: '双架'
    };
    return stances[stance] || stance;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  if (error || !boxer) {
    return (
      <div className="card">
        <div className="alert alert-danger">{error || '拳手不存在'}</div>
        <Link to="/boxers" className="btn btn-primary">返回拳手列表</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <Link to="/boxers" className="btn btn-secondary btn-small">← 返回</Link>
            <h2 className="card-title" style={{ margin: 0 }}>拳手详情</h2>
          </div>
          {user && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <Link to={`/boxers/edit/${boxer._id}`} className="btn btn-primary btn-small">
                编辑
              </Link>
              <button
                className="btn btn-danger btn-small"
                onClick={() => setDeleteConfirm(true)}
              >
                删除
              </button>
            </div>
          )}
        </div>

        {deleteConfirm && (
          <div className="alert alert-danger">
            <p>确定要删除该拳手吗？此操作不可撤销。</p>
            <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
              <button className="btn btn-danger btn-small" onClick={handleDelete}>
                确认删除
              </button>
              <button className="btn btn-secondary btn-small" onClick={() => setDeleteConfirm(false)}>
                取消
              </button>
            </div>
          </div>
        )}

        <div className="boxer-detail-header">
          <div className="boxer-detail-avatar">
            {boxer.avatar ? (
              <img src={boxer.avatar} alt={boxer.name} />
            ) : (
              <span>🥊</span>
            )}
          </div>

          <div className="boxer-detail-info">
            <h1 className="boxer-detail-title">{boxer.name}</h1>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <span className="badge badge-info">{boxer.weightClass}</span>
              <span className="badge badge-warning">{boxer.points} 积分</span>
              <span className={`badge ${boxer.active ? 'badge-success' : 'badge-danger'}`}>
                {boxer.active ? '现役' : '退役'}
              </span>
            </div>

            <div className="boxer-detail-meta">
              <div className="meta-item">
                <span className="meta-label">国籍</span>
                <span className="meta-value">{boxer.nationality}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">出生日期</span>
                <span className="meta-value">{formatDate(boxer.birthDate)}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">年龄</span>
                <span className="meta-value">{calculateAge(boxer.birthDate)} 岁</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">身高</span>
                <span className="meta-value">{boxer.height || '-'} cm</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">臂展</span>
                <span className="meta-value">{boxer.reach || '-'} cm</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">站姿</span>
                <span className="meta-value">{getStanceText(boxer.stance)}</span>
              </div>
            </div>

            <div className="boxer-detail-record">
              <div className="record-detail-item">
                <div className="record-detail-value wins-color">{boxer.record.wins}</div>
                <div className="record-detail-label">胜</div>
              </div>
              <div className="record-detail-item">
                <div className="record-detail-value losses-color">{boxer.record.losses}</div>
                <div className="record-detail-label">负</div>
              </div>
              <div className="record-detail-item">
                <div className="record-detail-value draws-color">{boxer.record.draws}</div>
                <div className="record-detail-label">平</div>
              </div>
              <div className="record-detail-item">
                <div className="record-detail-value kos-color">{boxer.record.kos}</div>
                <div className="record-detail-label">KO</div>
              </div>
            </div>

            {boxer.description && (
              <div style={{ marginTop: '20px' }}>
                <h3 style={{ marginBottom: '10px', color: '#1a1a2e' }}>简介</h3>
                <p style={{ color: '#666' }}>{boxer.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">📋 比赛记录</h2>
        </div>
        {matches.length > 0 ? (
          matches.map((match) => (
            <Link
              key={match._id}
              to={`/matches/${match._id}`}
              style={{ textDecoration: 'none' }}
            >
              <div className="match-card">
                <div className="match-header">
                  <div className="match-info">
                    <span className={`badge ${match.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                      {match.eventName}
                    </span>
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
                        {match.boxer1?.name}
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
                        {match.boxer2?.name}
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
                {match.status === 'completed' && match.result !== 'pending' && (
                  <div className="match-result">
                    <span style={{ fontWeight: 'bold' }}>
                      {match.result === 'boxer1_win' ? `${match.boxer1?.name} 获胜` :
                       match.result === 'boxer2_win' ? `${match.boxer2?.name} 获胜` :
                       match.result === 'draw' ? '平局' : '无结果'}
                    </span>
                    {match.method && (
                      <span style={{ marginLeft: '10px', color: '#666' }}>
                        ({match.method})
                      </span>
                    )}
                    {match.round && (
                      <span style={{ marginLeft: '10px', color: '#666' }}>
                        第 {match.round} 回合
                      </span>
                    )}
                  </div>
                )}
              </div>
            </Link>
          ))
        ) : (
          <div className="alert alert-info">暂无比赛记录</div>
        )}
      </div>
    </div>
  );
}

export default BoxerDetail;

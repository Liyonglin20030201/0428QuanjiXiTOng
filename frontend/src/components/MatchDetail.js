import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import VoteWidget from './VoteWidget';

function MatchDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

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

  const resultLabels = {
    'pending': '待定',
    'boxer1_win': '拳手1获胜',
    'boxer2_win': '拳手2获胜',
    'draw': '平局',
    'no_contest': '无结果'
  };

  const statusLabels = {
    'upcoming': '即将进行',
    'completed': '已完成',
    'cancelled': '已取消'
  };

  useEffect(() => {
    fetchMatch();
  }, [id]);

  const fetchMatch = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/matches/${id}`);
      setMatch(res.data);
    } catch (err) {
      console.error('获取赛事详情失败:', err);
      setError('赛事不存在');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/matches/${id}`);
      navigate('/matches');
    } catch (err) {
      console.error('删除赛事失败:', err);
      setError('删除失败，请重试');
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="card">
        <div className="alert alert-danger">{error || '赛事不存在'}</div>
        <Link to="/matches" className="btn btn-primary">返回赛事列表</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <Link to="/matches" className="btn btn-secondary btn-small">← 返回</Link>
            <h2 className="card-title" style={{ margin: 0 }}>赛事详情</h2>
          </div>
          {user && (
            <button
              className="btn btn-danger btn-small"
              onClick={() => setDeleteConfirm(true)}
            >
              删除赛事
            </button>
          )}
        </div>

        {deleteConfirm && (
          <div className="alert alert-danger">
            <p>确定要删除该赛事吗？此操作不可撤销。</p>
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

        <div className="match-card" style={{ boxShadow: 'none', padding: 0 }}>
          <div className="match-header" style={{ marginBottom: '25px', paddingBottom: '15px', borderBottom: '1px solid #eee' }}>
            <div className="match-info" style={{ gap: '15px' }}>
              <h2 style={{ fontSize: '1.5rem', color: '#1a1a2e' }}>{match.eventName}</h2>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <span className="badge badge-info">{match.weightClass}</span>
              <span className={`badge ${match.status === 'completed' ? 'badge-success' : match.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                {statusLabels[match.status]}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '25px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.1rem', color: '#666', marginBottom: '10px' }}>
              📅 {formatDate(match.date)}
            </div>
            {match.venue && (
              <div style={{ color: '#666' }}>
                📍 {match.venue}
              </div>
            )}
          </div>

          <div className="match-boxers" style={{ marginBottom: '25px', alignItems: 'stretch' }}>
            <Link
              to={`/boxers/${match.boxer1?._id}`}
              style={{ textDecoration: 'none', flex: 1 }}
            >
              <div className="match-boxer left" style={{ 
                background: match.result === 'boxer1_win' ? 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)' : '#f8f9fa',
                padding: '20px',
                borderRadius: '8px',
                flex: 1
              }}>
                <div className="boxer-avatar" style={{ width: 80, height: 80, borderRadius: '50%', fontSize: '2rem', marginRight: '15px' }}>
                  {match.boxer1?.avatar ? (
                    <img src={match.boxer1.avatar} alt={match.boxer1.name} />
                  ) : (
                    <span>🥊</span>
                  )}
                </div>
                <div>
                  <div style={{ 
                    fontSize: '1.3rem',
                    fontWeight: 'bold',
                    color: match.result === 'boxer1_win' ? '#155724' : '#1a1a2e'
                  }}>
                    {match.boxer1?.name || 'TBA'}
                    {match.result === 'boxer1_win' && ' 🏆'}
                  </div>
                  {match.boxer1?.record && (
                    <div style={{ fontSize: '1rem', color: '#666', marginTop: '5px' }}>
                      战绩: {match.boxer1.record.wins}胜 - {match.boxer1.record.losses}负 - {match.boxer1.record.draws}平
                    </div>
                  )}
                  {match.boxer1?.nationality && (
                    <div style={{ fontSize: '0.9rem', color: '#888', marginTop: '3px' }}>
                      {match.boxer1.nationality}
                    </div>
                  )}
                </div>
              </div>
            </Link>

            <div className="match-vs" style={{ 
              alignSelf: 'center',
              margin: '0 30px',
              fontSize: '2rem'
            }}>
              VS
            </div>

            <Link
              to={`/boxers/${match.boxer2?._id}`}
              style={{ textDecoration: 'none', flex: 1 }}
            >
              <div className="match-boxer right" style={{ 
                background: match.result === 'boxer2_win' ? 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)' : '#f8f9fa',
                padding: '20px',
                borderRadius: '8px',
                flex: 1
              }}>
                <div style={{ marginRight: '15px', textAlign: 'right' }}>
                  <div style={{ 
                    fontSize: '1.3rem',
                    fontWeight: 'bold',
                    color: match.result === 'boxer2_win' ? '#155724' : '#1a1a2e'
                  }}>
                    {match.boxer2?.name || 'TBA'}
                    {match.result === 'boxer2_win' && ' 🏆'}
                  </div>
                  {match.boxer2?.record && (
                    <div style={{ fontSize: '1rem', color: '#666', marginTop: '5px' }}>
                      战绩: {match.boxer2.record.wins}胜 - {match.boxer2.record.losses}负 - {match.boxer2.record.draws}平
                    </div>
                  )}
                  {match.boxer2?.nationality && (
                    <div style={{ fontSize: '0.9rem', color: '#888', marginTop: '3px' }}>
                      {match.boxer2.nationality}
                    </div>
                  )}
                </div>
                <div className="boxer-avatar" style={{ width: 80, height: 80, borderRadius: '50%', fontSize: '2rem' }}>
                  {match.boxer2?.avatar ? (
                    <img src={match.boxer2.avatar} alt={match.boxer2.name} />
                  ) : (
                    <span>🥊</span>
                  )}
                </div>
              </div>
            </Link>
          </div>

          {match.status === 'completed' && match.result !== 'pending' && (
            <div className="match-result" style={{ 
              padding: '20px',
              background: '#f8f9fa',
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '10px' }}>
                {resultLabels[match.result]}
              </div>
              {match.method && (
                <div style={{ color: '#666' }}>
                  获胜方式: {methodLabels[match.method] || match.method}
                </div>
              )}
              {match.round && (
                <div style={{ color: '#666' }}>
                  第 {match.round} 回合
                  {match.time && ` (${match.time})`}
                </div>
              )}
            </div>
          )}

          {match.description && (
            <div style={{ marginTop: '25px', paddingTop: '25px', borderTop: '1px solid #eee' }}>
              <h3 style={{ marginBottom: '10px', color: '#1a1a2e' }}>赛事描述</h3>
              <p style={{ color: '#666', lineHeight: '1.8' }}>{match.description}</p>
            </div>
          )}
        </div>
      </div>

      {match.status === 'upcoming' && (
        <VoteWidget match={match} user={user} />
      )}
    </div>
  );
}

export default MatchDetail;

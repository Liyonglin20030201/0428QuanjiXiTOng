import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

function NewsDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [news, setNews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    fetchNews();
  }, [id]);

  const fetchNews = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/news/${id}`);
      setNews(res.data);
    } catch (err) {
      console.error('获取新闻详情失败:', err);
      setError('新闻不存在');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/news/${id}`);
      navigate('/news');
    } catch (err) {
      console.error('删除新闻失败:', err);
      setError('删除失败，请重试');
    }
  };

  const getCategoryLabel = (value) => {
    const categories = {
      'announcement': '公告通知',
      'preview': '赛事预告',
      'report': '赛事战报',
      'interview': '拳手专访'
    };
    return categories[value] || value;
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

  if (error || !news) {
    return (
      <div className="card">
        <div className="alert alert-danger">{error || '新闻不存在'}</div>
        <Link to="/news" className="btn btn-primary">返回新闻列表</Link>
      </div>
    );
  }

  const canEdit = user && (user.role === 'admin' || user.id === news.author?._id);

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <Link to="/news" className="btn btn-secondary btn-small">← 返回</Link>
            <div>
              <span className="badge badge-info" style={{ marginRight: '10px' }}>
                {getCategoryLabel(news.category)}
              </span>
              {news.isPinned && <span className="badge badge-danger">📌 置顶</span>}
            </div>
          </div>
          {canEdit && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <Link to={`/news/edit/${news._id}`} className="btn btn-primary btn-small">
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
            <p>确定要删除这篇新闻吗？此操作不可撤销。</p>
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

        <div className="news-detail">
          <h1 style={{ 
            fontSize: '1.8rem', 
            color: '#1a1a2e', 
            marginBottom: '15px',
            lineHeight: '1.4'
          }}>
            {news.title}
          </h1>

          <div style={{ 
            display: 'flex', 
            gap: '20px', 
            marginBottom: '20px',
            paddingBottom: '20px',
            borderBottom: '1px solid #eee',
            color: '#888',
            fontSize: '0.9rem'
          }}>
            <span>✍️ {news.author?.username || '管理员'}</span>
            <span>📅 {formatDate(news.createdAt)}</span>
            <span>👁️ {news.viewCount} 阅读</span>
            {news.tags && news.tags.length > 0 && (
              <span>
                🏷️ {news.tags.join(', ')}
              </span>
            )}
          </div>

          {news.match && (
            <div style={{ 
              padding: '15px',
              background: '#f8f9fa',
              borderRadius: '8px',
              marginBottom: '20px'
            }}>
              <div style={{ color: '#666', marginBottom: '8px', fontSize: '0.9rem' }}>
                🎯 关联赛事
              </div>
              <Link 
                to={`/matches/${news.match._id}`}
                style={{ 
                  textDecoration: 'none',
                  color: '#e94560',
                  fontWeight: 'bold'
                }}
              >
                {news.match.eventName}
              </Link>
            </div>
          )}

          {news.coverImage && (
            <div style={{ 
              marginBottom: '25px',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <img 
                src={news.coverImage} 
                alt={news.title}
                style={{ 
                  width: '100%', 
                  maxHeight: '400px',
                  objectFit: 'cover'
                }}
              />
            </div>
          )}

          <div 
            className="news-content"
            style={{ 
              lineHeight: '1.8',
              color: '#333',
              fontSize: '1rem'
            }}
            dangerouslySetInnerHTML={{ __html: news.content }}
          />
        </div>
      </div>
    </div>
  );
}

export default NewsDetail;

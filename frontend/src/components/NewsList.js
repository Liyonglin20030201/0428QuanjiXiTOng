import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

function NewsList({ user }) {
  const [news, setNews] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    category: ''
  });
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchNews();
  }, [filters, pagination.page]);

  const fetchCategories = async () => {
    try {
      const res = await axios.get('/api/news/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('获取分类失败:', err);
    }
  };

  const fetchNews = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };
      if (filters.category) {
        params.category = filters.category;
      }

      const res = await axios.get('/api/news', { params });
      setNews(res.data.news);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('获取新闻列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters(prev => ({ ...prev, category: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const getCategoryLabel = (value) => {
    const cat = categories.find(c => c.value === value);
    return cat ? cat.label : value;
  };

  const getCategoryBadgeClass = (category) => {
    const classes = {
      'announcement': 'badge-info',
      'preview': 'badge-warning',
      'report': 'badge-success',
      'interview': 'badge-primary'
    };
    return classes[category] || 'badge-info';
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">📰 新闻公告</h2>
          {user && (
            <Link to="/news/add" className="btn btn-primary">
              + 发布新闻
            </Link>
          )}
        </div>

        <div className="filter-container">
          <div className="filter-item">
            <label>新闻分类</label>
            <select
              className="form-select"
              value={filters.category}
              onChange={handleFilterChange}
            >
              <option value="">全部分类</option>
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-container" style={{ padding: '40px' }}>
            <div className="loading">加载中...</div>
          </div>
        ) : news.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {news.map(item => (
              <Link
                key={item._id}
                to={`/news/${item._id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="match-card">
                  <div style={{ display: 'flex', gap: '20px' }}>
                    {item.coverImage && (
                      <div style={{ 
                        width: '120px', 
                        height: '80px', 
                        borderRadius: '8px',
                        overflow: 'hidden',
                        flexShrink: 0
                      }}>
                        <img 
                          src={item.coverImage} 
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                        {item.isPinned && (
                          <span className="badge badge-danger">📌 置顶</span>
                        )}
                        <span className={`badge ${getCategoryBadgeClass(item.category)}`}>
                          {getCategoryLabel(item.category)}
                        </span>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1a1a2e' }}>
                          {item.title}
                        </h3>
                      </div>
                      <p style={{ 
                        margin: '8px 0', 
                        color: '#666', 
                        fontSize: '0.9rem',
                        lineHeight: '1.6',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {item.summary}
                      </p>
                      <div style={{ display: 'flex', gap: '15px', fontSize: '0.85rem', color: '#888' }}>
                        <span>📅 {formatDate(item.createdAt)}</span>
                        <span>✍️ {item.author?.username || '管理员'}</span>
                        <span>👁️ {item.viewCount} 阅读</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="alert alert-info">暂无新闻数据</div>
        )}

        {pagination.pages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '10px', 
            marginTop: '20px' 
          }}>
            <button
              className="btn btn-secondary"
              disabled={pagination.page === 1}
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            >
              上一页
            </button>
            <span style={{ 
              display: 'flex', 
              alignItems: 'center', 
              padding: '0 15px' 
            }}>
              第 {pagination.page} 页 / 共 {pagination.pages} 页
            </span>
            <button
              className="btn btn-secondary"
              disabled={pagination.page === pagination.pages}
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            >
              下一页
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default NewsList;

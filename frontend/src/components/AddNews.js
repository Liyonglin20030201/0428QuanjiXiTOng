import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';

function AddNews({ user, isEdit = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    summary: '',
    category: 'announcement',
    isPinned: false,
    isPublished: true,
    match: '',
    tags: ''
  });
  const [coverImage, setCoverImage] = useState(null);
  const [coverImagePreview, setCoverImagePreview] = useState('');
  const [categories, setCategories] = useState([]);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);

  useEffect(() => {
    fetchCategories();
    fetchMatches();
    if (isEdit && id) {
      fetchNews();
    }
  }, [isEdit, id]);

  const fetchCategories = async () => {
    try {
      const res = await axios.get('/api/news/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('获取分类失败:', err);
    }
  };

  const fetchMatches = async () => {
    try {
      const res = await axios.get('/api/matches');
      setMatches(res.data);
    } catch (err) {
      console.error('获取赛事列表失败:', err);
    }
  };

  const fetchNews = async () => {
    try {
      setInitialLoading(true);
      const res = await axios.get(`/api/news/${id}`);
      const news = res.data;
      setFormData({
        title: news.title || '',
        content: news.content || '',
        summary: news.summary || '',
        category: news.category || 'announcement',
        isPinned: news.isPinned || false,
        isPublished: news.isPublished !== undefined ? news.isPublished : true,
        match: news.match?._id || '',
        tags: news.tags ? news.tags.join(', ') : ''
      });
      if (news.coverImage) {
        setCoverImagePreview(news.coverImage);
      }
    } catch (err) {
      console.error('获取新闻详情失败:', err);
      setError('获取新闻详情失败');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('图片大小不能超过5MB');
        return;
      }
      setCoverImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCoverImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      setError('请输入新闻标题');
      return;
    }
    if (!formData.content.trim()) {
      setError('请输入新闻内容');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const submitData = new FormData();
      submitData.append('title', formData.title.trim());
      submitData.append('content', formData.content);
      submitData.append('category', formData.category);
      submitData.append('isPinned', formData.isPinned);
      submitData.append('isPublished', formData.isPublished);
      
      if (formData.summary) submitData.append('summary', formData.summary);
      if (formData.match) submitData.append('match', formData.match);
      if (formData.tags) submitData.append('tags', formData.tags);
      if (coverImage) submitData.append('coverImage', coverImage);

      let response;
      if (isEdit && id) {
        response = await axios.put(`/api/news/${id}`, submitData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      } else {
        response = await axios.post('/api/news', submitData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      navigate(`/news/${response.data._id}`);
    } catch (err) {
      console.error('保存新闻失败:', err);
      if (err.response && err.response.data && err.response.data.errors) {
        setError(err.response.data.errors[0].msg);
      } else {
        setError('保存失败，请重试');
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <Link to="/news" className="btn btn-secondary btn-small">← 返回</Link>
          <h2 className="card-title" style={{ margin: 0 }}>
            {isEdit ? '编辑新闻' : '发布新闻'}
          </h2>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">新闻标题 *</label>
          <input
            type="text"
            name="title"
            className="form-input"
            value={formData.title}
            onChange={handleChange}
            placeholder="请输入新闻标题"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">新闻分类</label>
            <select
              name="category"
              className="form-select"
              value={formData.category}
              onChange={handleChange}
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">关联赛事</label>
            <select
              name="match"
              className="form-select"
              value={formData.match}
              onChange={handleChange}
            >
              <option value="">无关联赛事</option>
              {matches.map(match => (
                <option key={match._id} value={match._id}>
                  {match.eventName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">封面图片</label>
          <div className="avatar-upload-container">
            <div className="avatar-preview" style={{ width: '150px', height: '100px', borderRadius: '8px' }}>
              {coverImagePreview ? (
                <img src={coverImagePreview} alt="封面预览" />
              ) : (
                <span className="avatar-placeholder" style={{ fontSize: '2rem' }}>🖼️</span>
              )}
            </div>
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ marginBottom: '10px' }}
              />
              <div style={{ fontSize: '12px', color: '#666' }}>
                支持 JPG、PNG、GIF、WebP 格式，最大 5MB
              </div>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">新闻摘要</label>
          <textarea
            name="summary"
            className="form-textarea"
            value={formData.summary}
            onChange={handleChange}
            placeholder="请输入新闻摘要（留空则自动截取内容前200字）"
            style={{ minHeight: '60px' }}
          />
        </div>

        <div className="form-group">
          <label className="form-label">新闻内容 * (支持HTML格式)</label>
          <textarea
            name="content"
            className="form-textarea"
            value={formData.content}
            onChange={handleChange}
            placeholder="请输入新闻内容，支持HTML标签如 <p>, <strong>, <ul>, <li> 等"
            style={{ minHeight: '300px', fontFamily: 'monospace', fontSize: '14px' }}
          />
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
            提示：可以使用 HTML 标签进行图文混排，如：
            <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: '4px', margin: '0 4px' }}>&lt;p&gt;段落&lt;/p&gt;</code>
            <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: '4px', margin: '0 4px' }}>&lt;strong&gt;粗体&lt;/strong&gt;</code>
            <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: '4px', margin: '0 4px' }}>&lt;ul&gt;&lt;li&gt;列表&lt;/li&gt;&lt;/ul&gt;</code>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">标签</label>
          <input
            type="text"
            name="tags"
            className="form-input"
            value={formData.tags}
            onChange={handleChange}
            placeholder="多个标签用逗号分隔，如：比赛,预告,KO"
          />
        </div>

        <div style={{ 
          display: 'flex', 
          gap: '20px', 
          marginBottom: '20px',
          padding: '15px',
          background: '#f8f9fa',
          borderRadius: '8px'
        }}>
          <label style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            cursor: 'pointer',
            margin: 0
          }}>
            <input
              type="checkbox"
              name="isPinned"
              checked={formData.isPinned}
              onChange={handleChange}
              style={{ width: 'auto', margin: 0 }}
            />
            <span>📌 置顶显示</span>
          </label>
          <label style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            cursor: 'pointer',
            margin: 0
          }}>
            <input
              type="checkbox"
              name="isPublished"
              checked={formData.isPublished}
              onChange={handleChange}
              style={{ width: 'auto', margin: 0 }}
            />
            <span>立即发布</span>
          </label>
        </div>

        <div style={{ display: 'flex', gap: '15px' }}>
          <button
            type="submit"
            className="btn btn-primary btn-large"
            disabled={loading}
          >
            {loading ? '保存中...' : (isEdit ? '保存修改' : '发布新闻')}
          </button>
          <Link to="/news" className="btn btn-secondary btn-large">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}

export default AddNews;

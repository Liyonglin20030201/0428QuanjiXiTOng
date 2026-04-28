import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

function AddBoxer({ user, isEdit = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    weightClass: '',
    nationality: '',
    birthDate: '',
    height: '',
    reach: '',
    stance: 'orthodox',
    active: true,
    description: '',
    points: '1000'
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [weightClasses, setWeightClasses] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);

  const weightClassOptions = [
    '蝇量级', '雏量级', '羽量级', '轻量级', '超轻量级',
    '次中量级', '超次中量级', '中量级', '超中量级',
    '轻重量级', '重量级'
  ];

  const stanceOptions = [
    { value: 'orthodox', label: '正统式' },
    { value: 'southpaw', label: '左撇子' },
    { value: 'switch', label: '双架' }
  ];

  useEffect(() => {
    if (isEdit && id) {
      fetchBoxer();
    }
  }, [isEdit, id]);

  const fetchBoxer = async () => {
    try {
      setInitialLoading(true);
      const res = await axios.get(`/api/boxers/${id}`);
      const boxer = res.data;
      setFormData({
        name: boxer.name || '',
        weightClass: boxer.weightClass || '',
        nationality: boxer.nationality || '',
        birthDate: boxer.birthDate ? boxer.birthDate.split('T')[0] : '',
        height: boxer.height || '',
        reach: boxer.reach || '',
        stance: boxer.stance || 'orthodox',
        active: boxer.active !== false,
        description: boxer.description || '',
        points: boxer.points || '1000'
      });
      if (boxer.avatar) {
        setAvatarPreview(boxer.avatar);
      }
    } catch (err) {
      console.error('获取拳手信息失败:', err);
      setError('获取拳手信息失败');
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

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('图片大小不能超过5MB');
        return;
      }
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('请输入拳手姓名');
      return;
    }
    if (!formData.weightClass) {
      setError('请选择体重级别');
      return;
    }
    if (!formData.nationality.trim()) {
      setError('请输入国籍');
      return;
    }
    if (!formData.birthDate) {
      setError('请选择出生日期');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const submitData = new FormData();
      submitData.append('name', formData.name.trim());
      submitData.append('weightClass', formData.weightClass);
      submitData.append('nationality', formData.nationality.trim());
      submitData.append('birthDate', formData.birthDate);
      submitData.append('active', formData.active);
      
      if (formData.height) submitData.append('height', formData.height);
      if (formData.reach) submitData.append('reach', formData.reach);
      if (formData.stance) submitData.append('stance', formData.stance);
      if (formData.description) submitData.append('description', formData.description);
      if (formData.points) submitData.append('points', formData.points);
      
      if (avatarFile) {
        submitData.append('avatar', avatarFile);
      }

      let response;
      if (isEdit && id) {
        response = await axios.put(`/api/boxers/${id}`, submitData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      } else {
        response = await axios.post('/api/boxers', submitData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      navigate(`/boxers/${response.data._id}`);
    } catch (err) {
      console.error('保存拳手失败:', err);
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
          <Link to="/boxers" className="btn btn-secondary btn-small">← 返回</Link>
          <h2 className="card-title" style={{ margin: 0 }}>
            {isEdit ? '编辑拳手' : '添加拳手'}
          </h2>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '20px' }}>
          <label className="form-label">头像</label>
          <div className="avatar-upload-container">
            <div className="avatar-preview">
              {avatarPreview ? (
                <img src={avatarPreview} alt="头像预览" />
              ) : (
                <span className="avatar-placeholder">🥊</span>
              )}
            </div>
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                style={{ marginBottom: '10px' }}
              />
              <div style={{ fontSize: '12px', color: '#666' }}>
                支持 JPG、PNG、GIF 格式，最大 5MB
              </div>
            </div>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">姓名 *</label>
            <input
              type="text"
              name="name"
              className="form-input"
              value={formData.name}
              onChange={handleChange}
              placeholder="请输入拳手姓名"
              required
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

          <div className="form-group">
            <label className="form-label">国籍 *</label>
            <input
              type="text"
              name="nationality"
              className="form-input"
              value={formData.nationality}
              onChange={handleChange}
              placeholder="请输入国籍"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">出生日期 *</label>
            <input
              type="date"
              name="birthDate"
              className="form-input"
              value={formData.birthDate}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">身高 (cm)</label>
            <input
              type="number"
              name="height"
              className="form-input"
              value={formData.height}
              onChange={handleChange}
              placeholder="请输入身高"
              min="100"
              max="250"
            />
          </div>

          <div className="form-group">
            <label className="form-label">臂展 (cm)</label>
            <input
              type="number"
              name="reach"
              className="form-input"
              value={formData.reach}
              onChange={handleChange}
              placeholder="请输入臂展"
              min="100"
              max="280"
            />
          </div>

          <div className="form-group">
            <label className="form-label">站姿</label>
            <select
              name="stance"
              className="form-select"
              value={formData.stance}
              onChange={handleChange}
            >
              {stanceOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">积分</label>
            <input
              type="number"
              name="points"
              className="form-input"
              value={formData.points}
              onChange={handleChange}
              placeholder="请输入积分"
              min="0"
            />
          </div>
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              name="active"
              checked={formData.active}
              onChange={handleChange}
              style={{ width: 'auto' }}
            />
            <span>现役拳手</span>
          </label>
        </div>

        <div className="form-group">
          <label className="form-label">简介</label>
          <textarea
            name="description"
            className="form-textarea"
            value={formData.description}
            onChange={handleChange}
            placeholder="请输入拳手简介..."
          />
        </div>

        <div style={{ display: 'flex', gap: '15px' }}>
          <button
            type="submit"
            className="btn btn-primary btn-large"
            disabled={loading}
          >
            {loading ? '保存中...' : (isEdit ? '保存修改' : '添加拳手')}
          </button>
          <Link to="/boxers" className="btn btn-secondary btn-large">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}

export default AddBoxer;

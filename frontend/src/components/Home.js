import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

function Home({ user }) {
  const [stats, setStats] = useState({
    boxers: 0,
    matches: 0,
    completed: 0,
    upcoming: 0
  });
  const [topBoxers, setTopBoxers] = useState([]);
  const [upcomingMatches, setUpcomingMatches] = useState([]);
  const [latestNews, setLatestNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [boxersRes, matchesRes, rankingsRes, newsRes] = await Promise.all([
          axios.get('/api/boxers'),
          axios.get('/api/matches'),
          axios.get('/api/rankings?limit=6'),
          axios.get('/api/news/latest')
        ]);

        const completed = matchesRes.data.filter(m => m.status === 'completed').length;
        const upcoming = matchesRes.data.filter(m => m.status === 'upcoming').length;

        setStats({
          boxers: boxersRes.data.length,
          matches: matchesRes.data.length,
          completed,
          upcoming
        });

        setTopBoxers(rankingsRes.data);
        setLatestNews(newsRes.data);

        const nextMatches = matchesRes.data
          .filter(m => m.status === 'upcoming')
          .sort((a, b) => new Date(a.date) - new Date(b.date))
          .slice(0, 5);
        setUpcomingMatches(nextMatches);
      } catch (err) {
        console.error('获取首页数据失败:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getCategoryText = (category) => {
    const categories = {
      announcement: '公告',
      preview: '赛事预告',
      report: '战报',
      interview: '专访'
    };
    return categories[category] || category;
  };

  const getCategoryBadgeClass = (category) => {
    const classes = {
      announcement: 'badge-danger',
      preview: 'badge-info',
      report: 'badge-success',
      interview: 'badge-warning'
    };
    return classes[category] || 'badge-secondary';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  return (
    <div className="home-container">
      <div className="hero-section">
        <h1>🥊 拳击信息系统</h1>
        <p>专业的拳手信息、赛事管理与数据分析平台</p>
        <div className="hero-buttons">
          <Link to="/boxers" className="btn btn-primary btn-large">
            浏览拳手
          </Link>
          <Link to="/rankings" className="btn btn-outline btn-large">
            查看排名
          </Link>
          {user && (
            <Link to="/boxers/add" className="btn btn-success btn-large">
              添加拳手
            </Link>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.boxers}</div>
          <div className="stat-label">注册拳手</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.matches}</div>
          <div className="stat-label">总赛事数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completed}</div>
          <div className="stat-label">已完成</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.upcoming}</div>
          <div className="stat-label">即将进行</div>
        </div>
      </div>

      <div className="featured-section">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">🏆 积分排名</h2>
            <Link to="/rankings" className="btn btn-primary btn-small">
              查看全部
            </Link>
          </div>
          <div className="boxers-grid">
            {topBoxers.length > 0 ? (
              topBoxers.map((boxer) => (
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
                      <h3 className="boxer-name">
                        <span className="badge badge-primary">#{boxer.rank}</span> {boxer.name}
                      </h3>
                      <div className="boxer-meta">
                        <span className="badge badge-info">{boxer.weightClass}</span>
                        <span className="badge badge-warning">{boxer.points} 积分</span>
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
              ))
            ) : (
              <div className="alert alert-info">暂无拳手数据</div>
            )}
          </div>
        </div>
      </div>

      {upcomingMatches.length > 0 && (
        <div className="featured-section">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">📅 即将进行的赛事</h2>
              <Link to="/matches" className="btn btn-primary btn-small">
                查看全部
              </Link>
            </div>
            {upcomingMatches.map((match) => (
              <Link
                key={match._id}
                to={`/matches/${match._id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="match-card">
                  <div className="match-header">
                    <div className="match-info">
                      <span className="badge badge-warning">{match.eventName}</span>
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
                        <div style={{ fontWeight: 'bold' }}>{match.boxer1?.name || 'TBA'}</div>
                        <div style={{ fontSize: 12, color: '#666' }}>
                          {match.boxer1?.record ? `${match.boxer1.record.wins}-${match.boxer1.record.losses}-${match.boxer1.record.draws}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="match-vs">VS</div>
                    <div className="match-boxer right">
                      <div>
                        <div style={{ fontWeight: 'bold' }}>{match.boxer2?.name || 'TBA'}</div>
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
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {latestNews.length > 0 && (
        <div className="featured-section">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">📰 最新新闻公告</h2>
              <Link to="/news" className="btn btn-primary btn-small">
                查看全部
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', padding: '15px 0' }}>
              {latestNews.map((news) => (
                <Link
                  key={news._id}
                  to={`/news/${news._id}`}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  <div style={{
                    display: 'flex',
                    gap: '15px',
                    padding: '15px',
                    borderRadius: '8px',
                    transition: 'all 0.3s ease',
                    border: '1px solid #e9ecef'
                  }}
                  className="match-card"
                  >
                    {news.coverImage ? (
                      <div style={{
                        width: '150px',
                        height: '100px',
                        borderRadius: '4px',
                        overflow: 'hidden',
                        flexShrink: 0
                      }}>
                        <img 
                          src={news.coverImage} 
                          alt={news.title}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      </div>
                    ) : (
                      <div style={{
                        width: '150px',
                        height: '100px',
                        borderRadius: '4px',
                        background: 'linear-gradient(135deg, #e94560 0%, #ff6b6b 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: '2rem'
                      }}>
                        📰
                      </div>
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                        {news.isPinned && (
                          <span className="badge badge-danger">置顶</span>
                        )}
                        <span className={`badge ${getCategoryBadgeClass(news.category)}`}>
                          {getCategoryText(news.category)}
                        </span>
                      </div>
                      <h3 style={{
                        margin: '0 0 8px 0',
                        fontSize: '1.1rem',
                        color: '#1a1a2e',
                        fontWeight: '600',
                        display: '-webkit-box',
                        WebkitLineClamp: 1,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {news.title}
                      </h3>
                      <div style={{
                        fontSize: '0.9rem',
                        color: '#666',
                        marginBottom: '8px',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                      dangerouslySetInnerHTML={{
                        __html: news.content?.replace(/<[^>]*>/g, '').substring(0, 100) || ''
                      }}
                      />
                      <div style={{
                        fontSize: '0.8rem',
                        color: '#888',
                        display: 'flex',
                        gap: '15px'
                      }}>
                        <span>📅 {formatDate(news.createdAt)}</span>
                        {news.author?.name && <span>👤 {news.author.name}</span>}
                        <span>👁️ {news.viewCount || 0} 阅读</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;

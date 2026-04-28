import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

function Navbar({ user, onLogout }) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <span className="navbar-brand-icon">🥊</span>
          <span>拳击信息系统</span>
        </Link>

        <button
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        <div className={`navbar-links ${mobileMenuOpen ? 'active' : ''}`}>
          <Link to="/" className={`navbar-link ${isActive('/')}`}>首页</Link>
          <Link to="/news" className={`navbar-link ${isActive('/news') || location.pathname.startsWith('/news/') ? 'active' : ''}`}>新闻公告</Link>
          <Link to="/boxers" className={`navbar-link ${isActive('/boxers')}`}>拳手</Link>
          <Link to="/compare" className={`navbar-link ${isActive('/compare')}`}>对比</Link>
          <Link to="/matches" className={`navbar-link ${isActive('/matches')}`}>赛事</Link>
          <Link to="/rankings" className={`navbar-link ${isActive('/rankings')}`}>排名</Link>
          <Link to="/statistics" className={`navbar-link ${isActive('/statistics')}`}>统计</Link>
          
          {user ? (
            <div className="navbar-user">
              <div className="navbar-user-info">
                <span className="navbar-username">{user.username}</span>
                <span className="navbar-role">{user.role === 'admin' ? '管理员' : '用户'}</span>
              </div>
              <button className="btn btn-secondary" onClick={onLogout}>退出</button>
            </div>
          ) : (
            <>
              <Link to="/login" className={`navbar-link ${isActive('/login')}`}>登录</Link>
              <Link to="/register" className="btn btn-primary btn-small">注册</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

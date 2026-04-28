import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import Home from './components/Home';
import Boxers from './components/Boxers';
import BoxerDetail from './components/BoxerDetail';
import AddBoxer from './components/AddBoxer';
import BoxerCompare from './components/BoxerCompare';
import Matches from './components/Matches';
import MatchDetail from './components/MatchDetail';
import AddMatch from './components/AddMatch';
import Rankings from './components/Rankings';
import Statistics from './components/Statistics';
import NewsList from './components/NewsList';
import NewsDetail from './components/NewsDetail';
import AddNews from './components/AddNews';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['x-auth-token'] = token;
      axios.get('/api/auth')
        .then(res => {
          setUser(res.data);
        })
        .catch(() => {
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['x-auth-token'];
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    axios.defaults.headers.common['x-auth-token'] = token;
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['x-auth-token'];
    setUser(null);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <Navbar user={user} onLogout={logout} />
      <div className="main-content">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={login} />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Register onLogin={login} />} />
          <Route path="/boxers" element={<Boxers user={user} />} />
          <Route path="/boxers/:id" element={<BoxerDetail user={user} />} />
          <Route path="/boxers/add" element={user ? <AddBoxer user={user} /> : <Navigate to="/login" />} />
          <Route path="/boxers/edit/:id" element={user ? <AddBoxer user={user} isEdit={true} /> : <Navigate to="/login" />} />
          <Route path="/compare" element={<BoxerCompare />} />
          <Route path="/matches" element={<Matches user={user} />} />
          <Route path="/matches/:id" element={<MatchDetail user={user} />} />
          <Route path="/matches/add" element={user ? <AddMatch user={user} /> : <Navigate to="/login" />} />
          <Route path="/rankings" element={<Rankings />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/news" element={<NewsList user={user} />} />
          <Route path="/news/:id" element={<NewsDetail />} />
          <Route path="/news/add" element={user ? <AddNews user={user} /> : <Navigate to="/login" />} />
          <Route path="/news/edit/:id" element={user ? <AddNews user={user} isEdit={true} /> : <Navigate to="/login" />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;

import React, { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import axios from 'axios';

function VoteWidget({ match, user, onVoteSubmitted }) {
  const [voteData, setVoteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (match) {
      fetchVoteData();
    }
  }, [match, user]);

  const fetchVoteData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (user) {
        params.userId = user.id;
      }
      
      const res = await axios.get(`/api/votes/match/${match._id}`, { params });
      setVoteData(res.data);
    } catch (err) {
      console.error('获取投票数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (prediction) => {
    if (!user) {
      setError('请先登录后再投票');
      return;
    }

    if (voteData?.userVote) {
      setError('您已为此比赛投过票，请点击"修改投票"按钮');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      const res = await axios.post('/api/votes', {
        match: match._id,
        prediction
      });
      
      setVoteData(res.data);
      
      if (onVoteSubmitted) {
        onVoteSubmitted(res.data);
      }
    } catch (err) {
      console.error('投票失败:', err);
      if (err.response && err.response.data) {
        setError(err.response.data.msg || '投票失败');
      } else {
        setError('投票失败，请重试');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateVote = async (prediction) => {
    if (!user || !voteData?.userVoteId) {
      setError('无法修改投票');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      const res = await axios.put(`/api/votes/${voteData.userVoteId}`, {
        prediction
      });
      
      setVoteData(res.data);
      setIsEditing(false);
      
      if (onVoteSubmitted) {
        onVoteSubmitted(res.data);
      }
    } catch (err) {
      console.error('修改投票失败:', err);
      if (err.response && err.response.data) {
        setError(err.response.data.msg || '修改投票失败');
      } else {
        setError('修改投票失败，请重试');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelVote = async () => {
    if (!user || !voteData?.userVoteId) {
      setError('无法取消投票');
      return;
    }

    if (!window.confirm('确定要取消投票吗？')) {
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      
      const res = await axios.delete(`/api/votes/${voteData.userVoteId}`);
      
      setVoteData(res.data);
      setIsEditing(false);
      
    } catch (err) {
      console.error('取消投票失败:', err);
      if (err.response && err.response.data) {
        setError(err.response.data.msg || '取消投票失败');
      } else {
        setError('取消投票失败，请重试');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getChartOption = () => {
    if (!voteData) return null;

    const total = voteData.total || 1;

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params) => {
          const data = params[0];
          const percent = ((data.value / total) * 100).toFixed(1);
          return `${data.name}: ${data.value} 票 (${percent}%)`;
        }
      },
      grid: {
        left: '3%',
        right: '15%',
        bottom: '3%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        min: 0,
        axisLabel: {
          formatter: '{value} 票',
          color: '#666'
        }
      },
      yAxis: {
        type: 'category',
        data: ['平局', match.boxer2?.name || '拳手2', match.boxer1?.name || '拳手1'],
        axisLabel: {
          color: '#333',
          fontWeight: '500'
        }
      },
      series: [
        {
          type: 'bar',
          data: [
            {
              value: voteData.drawVotes,
              itemStyle: { color: '#ffc107' },
              percent: voteData.drawPercentage
            },
            {
              value: voteData.boxer2Votes,
              itemStyle: { color: '#007bff' },
              percent: voteData.boxer2Percentage
            },
            {
              value: voteData.boxer1Votes,
              itemStyle: { color: '#e94560' },
              percent: voteData.boxer1Percentage
            }
          ],
          barWidth: '60%',
          label: {
            show: true,
            position: 'right',
            formatter: (params) => {
              const percent = params.data?.percent || '0.0';
              return `${params.value} 票 (${percent}%)`;
            },
            fontWeight: 'bold',
            color: '#333'
          }
        }
      ]
    };
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div className="loading">加载投票数据中...</div>
      </div>
    );
  }

  const hasVoted = voteData?.userVote;
  const userVoteId = voteData?.userVoteId;
  const totalVotes = voteData?.total || 0;

  const renderVoteButtons = (isEditMode = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <button
        className="btn btn-outline"
        style={{ 
          padding: '15px', 
          justifyContent: 'flex-start',
          textAlign: 'left',
          borderColor: '#e94560',
          color: '#e94560'
        }}
        onClick={() => isEditMode ? handleUpdateVote('boxer1_win') : handleVote('boxer1_win')}
        disabled={submitting}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="boxer-avatar" style={{ 
            width: 40, height: 40, borderRadius: '50%', fontSize: '1rem', flexShrink: 0
          }}>
            {match.boxer1?.avatar ? (
              <img src={match.boxer1.avatar} alt={match.boxer1?.name} />
            ) : (
              <span>🥊</span>
            )}
          </div>
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>
              {match.boxer1?.name || '拳手1'}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>
              {match.boxer1?.record 
                ? `${match.boxer1.record.wins}胜-${match.boxer1.record.losses}负-${match.boxer1.record.draws}平` 
                : ''}
            </div>
          </div>
        </div>
      </button>

      <button
        className="btn btn-outline"
        style={{ 
          padding: '15px', 
          justifyContent: 'flex-start',
          textAlign: 'left',
          borderColor: '#007bff',
          color: '#007bff'
        }}
        onClick={() => isEditMode ? handleUpdateVote('boxer2_win') : handleVote('boxer2_win')}
        disabled={submitting}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="boxer-avatar" style={{ 
            width: 40, height: 40, borderRadius: '50%', fontSize: '1rem', flexShrink: 0
          }}>
            {match.boxer2?.avatar ? (
              <img src={match.boxer2.avatar} alt={match.boxer2?.name} />
            ) : (
              <span>🥊</span>
            )}
          </div>
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>
              {match.boxer2?.name || '拳手2'}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>
              {match.boxer2?.record 
                ? `${match.boxer2.record.wins}胜-${match.boxer2.record.losses}负-${match.boxer2.record.draws}平` 
                : ''}
            </div>
          </div>
        </div>
      </button>

      <button
        className="btn btn-outline"
        style={{ 
          padding: '15px', 
          justifyContent: 'flex-start',
          textAlign: 'left',
          borderColor: '#ffc107',
          color: '#ffc107'
        }}
        onClick={() => isEditMode ? handleUpdateVote('draw') : handleVote('draw')}
        disabled={submitting}
      >
        <div style={{ fontWeight: 'bold' }}>🤝 平局</div>
      </button>
    </div>
  );

  return (
    <div className="card" style={{ marginTop: '20px' }}>
      <div className="card-header">
        <h3 className="card-title" style={{ margin: 0 }}>
          🗳️ 比赛预测投票
          {totalVotes > 0 && (
            <span style={{ marginLeft: '10px', fontSize: '0.9rem', color: '#666' }}>
              共 {totalVotes} 人参与
            </span>
          )}
        </h3>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ margin: '15px' }}>
          {error}
        </div>
      )}

      {!hasVoted ? (
        <div style={{ padding: '15px' }}>
          <h4 style={{ marginBottom: '15px', color: '#1a1a2e' }}>你预测谁会获胜？</h4>
          {renderVoteButtons(false)}

          {!user && (
            <div style={{ 
              marginTop: '15px', 
              padding: '10px', 
              background: '#f8f9fa', 
              borderRadius: '4px',
              fontSize: '0.9rem',
              color: '#666'
            }}>
              💡 请先登录后再投票
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding: '15px' }}>
          {!isEditing ? (
            <>
              <div style={{ 
                marginBottom: '15px', 
                padding: '10px', 
                background: '#d4edda', 
                color: '#155724',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>✅</span>
                  <span>
                    您已投票：
                    <strong style={{ marginLeft: '5px' }}>
                      {voteData.userVote === 'boxer1_win' 
                        ? match.boxer1?.name + ' 获胜' 
                        : voteData.userVote === 'boxer2_win' 
                          ? match.boxer2?.name + ' 获胜' 
                          : '平局'}
                    </strong>
                  </span>
                </div>
                {userVoteId && (
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="btn btn-primary btn-small"
                      onClick={() => setIsEditing(true)}
                      disabled={submitting}
                      style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                    >
                      ✏️ 修改投票
                    </button>
                    <button
                      className="btn btn-danger btn-small"
                      onClick={handleCancelVote}
                      disabled={submitting}
                      style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                    >
                      🗑️ 取消投票
                    </button>
                  </div>
                )}
              </div>

              <div>
                <h4 style={{ marginBottom: '10px', color: '#1a1a2e' }}>当前投票统计</h4>
                {voteData && totalVotes > 0 ? (
                  <>
                    <ReactECharts 
                      option={getChartOption()} 
                      style={{ height: '200px' }} 
                    />
                    
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(3, 1fr)', 
                      gap: '10px',
                      marginTop: '15px'
                    }}>
                      <div style={{ 
                        padding: '10px', 
                        textAlign: 'center',
                        background: '#fff5f5',
                        borderRadius: '4px',
                        borderLeft: '3px solid #e94560'
                      }}>
                        <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '5px' }}>
                          {match.boxer1?.name || '拳手1'}
                        </div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#e94560' }}>
                          {voteData.boxer1Votes} 票
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#888' }}>
                          {voteData.boxer1Percentage}%
                        </div>
                      </div>
                      <div style={{ 
                        padding: '10px', 
                        textAlign: 'center',
                        background: '#f0f7ff',
                        borderRadius: '4px',
                        borderLeft: '3px solid #007bff'
                      }}>
                        <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '5px' }}>
                          {match.boxer2?.name || '拳手2'}
                        </div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#007bff' }}>
                          {voteData.boxer2Votes} 票
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#888' }}>
                          {voteData.boxer2Percentage}%
                        </div>
                      </div>
                      <div style={{ 
                        padding: '10px', 
                        textAlign: 'center',
                        background: '#fffbf0',
                        borderRadius: '4px',
                        borderLeft: '3px solid #ffc107'
                      }}>
                        <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '5px' }}>
                          平局
                        </div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#ffc107' }}>
                          {voteData.drawVotes} 票
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#888' }}>
                          {voteData.drawPercentage}%
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="alert alert-info">
                    暂无投票数据，成为第一个投票的人吧！
                  </div>
                )}
              </div>
            </>
          ) : (
            <div>
              <div style={{ 
                marginBottom: '15px', 
                padding: '10px', 
                background: '#fff3cd', 
                color: '#856404',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>✏️</span>
                  <span>请选择新的投票结果</span>
                </div>
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => setIsEditing(false)}
                  disabled={submitting}
                >
                  取消
                </button>
              </div>
              
              {renderVoteButtons(true)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default VoteWidget;

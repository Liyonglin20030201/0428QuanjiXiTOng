import React, { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import axios from 'axios';

function VoteWidget({ match, user, onVoteSubmitted }) {
  const [voteData, setVoteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
      setError('您已为此比赛投过票');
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

  const getChartOption = () => {
    if (!voteData) return null;

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params) => {
          const data = params[0];
          return `${data.name}: ${data.value} 票 (${data.percent || '0.0'}%)`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        max: 100,
        axisLabel: {
          formatter: '{value}%',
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
              value: parseFloat(voteData.drawPercentage),
              itemStyle: { color: '#ffc107' },
              percent: voteData.drawPercentage
            },
            {
              value: parseFloat(voteData.boxer2Percentage),
              itemStyle: { color: '#007bff' },
              percent: voteData.boxer2Percentage
            },
            {
              value: parseFloat(voteData.boxer1Percentage),
              itemStyle: { color: '#e94560' },
              percent: voteData.boxer1Percentage
            }
          ],
          barWidth: '60%',
          label: {
            show: true,
            position: 'right',
            formatter: '{c}%',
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
  const totalVotes = voteData?.total || 0;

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
              onClick={() => handleVote('boxer1_win')}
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
              onClick={() => handleVote('boxer2_win')}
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
              onClick={() => handleVote('draw')}
              disabled={submitting}
            >
              <div style={{ fontWeight: 'bold' }}>🤝 平局</div>
            </button>
          </div>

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
          <div style={{ 
            marginBottom: '15px', 
            padding: '10px', 
            background: '#d4edda', 
            color: '#155724',
            borderRadius: '4px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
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
                      {voteData.boxer1Percentage}%
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#888' }}>
                      {voteData.boxer1Votes} 票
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
                      {voteData.boxer2Percentage}%
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#888' }}>
                      {voteData.boxer2Votes} 票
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
                      {voteData.drawPercentage}%
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#888' }}>
                      {voteData.drawVotes} 票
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
        </div>
      )}
    </div>
  );
}

export default VoteWidget;

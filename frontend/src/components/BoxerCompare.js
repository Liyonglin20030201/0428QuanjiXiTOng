import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import axios from 'axios';

function BoxerCompare() {
  const [boxers, setBoxers] = useState([]);
  const [selectedBoxer1, setSelectedBoxer1] = useState(null);
  const [selectedBoxer2, setSelectedBoxer2] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBoxers();
  }, []);

  const fetchBoxers = async () => {
    try {
      const res = await axios.get('/api/boxers');
      setBoxers(res.data);
    } catch (err) {
      console.error('获取拳手列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStanceText = (stance) => {
    const stances = {
      orthodox: '正统式',
      southpaw: '左撇子',
      switch: '双架'
    };
    return stances[stance] || stance;
  };

  const getKORate = (boxer) => {
    if (!boxer || boxer.record.wins === 0) return '0%';
    return ((boxer.record.kos / boxer.record.wins) * 100).toFixed(1) + '%';
  };

  const getTotalFights = (boxer) => {
    if (!boxer) return 0;
    return boxer.record.wins + boxer.record.losses + boxer.record.draws;
  };

  const getWinRate = (boxer) => {
    if (!boxer) return '0%';
    const total = getTotalFights(boxer);
    if (total === 0) return '0%';
    return ((boxer.record.wins / total) * 100).toFixed(1) + '%';
  };

  const getTrendChartOption = (boxerData, boxerName) => {
    const mockData = generateMockTrendData();
    
    return {
      title: {
        text: `${boxerName} 近期比赛走势`,
        left: 'center',
        textStyle: {
          fontSize: 14,
          color: '#1a1a2e'
        }
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const data = params[0];
          return `${data.name}<br/>结果: ${data.value === 3 ? '胜利' : data.value === 1 ? '失败' : '平局'}`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '20%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: ['5场前', '4场前', '3场前', '2场前', '1场前'],
        axisLabel: {
          color: '#666'
        }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 4,
        axisLabel: {
          formatter: (value) => {
            const labels = { 0: '', 1: '失败', 2: '平局', 3: '胜利' };
            return labels[value] || '';
          },
          color: '#666'
        }
      },
      series: [
        {
          data: mockData,
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 10,
          lineStyle: {
            color: '#e94560',
            width: 3
          },
          itemStyle: {
            color: (params) => {
              const value = params.value;
              if (value === 3) return '#28a745';
              if (value === 1) return '#dc3545';
              return '#ffc107';
            }
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(233, 69, 96, 0.3)' },
                { offset: 1, color: 'rgba(233, 69, 96, 0.05)' }
              ]
            }
          }
        }
      ]
    };
  };

  const generateMockTrendData = () => {
    const results = [3, 1, 3, 3, 2];
    return results.sort(() => Math.random() - 0.5);
  };

  const compareAttribute = (attr1, attr2, higherIsBetter = true) => {
    if (attr1 === attr2) return { class1: '', class2: '' };
    if (higherIsBetter) {
      return attr1 > attr2 
        ? { class1: ' wins-color', class2: ' losses-color' }
        : { class1: ' losses-color', class2: ' wins-color' };
    }
    return attr1 < attr2 
      ? { class1: ' wins-color', class2: ' losses-color' }
      : { class1: ' losses-color', class2: ' wins-color' };
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  const canCompare = selectedBoxer1 && selectedBoxer2 && selectedBoxer1._id !== selectedBoxer2._id;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">⚔️ 拳手对比</h2>
        </div>

        <div className="filter-container" style={{ marginBottom: '30px' }}>
          <div className="filter-item" style={{ flex: 1 }}>
            <label>选择拳手1</label>
            <select
              className="form-select"
              value={selectedBoxer1?._id || ''}
              onChange={(e) => {
                const boxer = boxers.find(b => b._id === e.target.value);
                setSelectedBoxer1(boxer || null);
              }}
            >
              <option value="">请选择拳手1</option>
              {boxers.map(boxer => (
                <option 
                  key={boxer._id} 
                  value={boxer._id}
                  disabled={selectedBoxer2?._id === boxer._id}
                >
                  {boxer.name} ({boxer.weightClass})
                </option>
              ))}
            </select>
          </div>

          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontSize: '2rem',
            color: '#e94560',
            fontWeight: 'bold',
            padding: '0 20px'
          }}>
            VS
          </div>

          <div className="filter-item" style={{ flex: 1 }}>
            <label>选择拳手2</label>
            <select
              className="form-select"
              value={selectedBoxer2?._id || ''}
              onChange={(e) => {
                const boxer = boxers.find(b => b._id === e.target.value);
                setSelectedBoxer2(boxer || null);
              }}
            >
              <option value="">请选择拳手2</option>
              {boxers.map(boxer => (
                <option 
                  key={boxer._id} 
                  value={boxer._id}
                  disabled={selectedBoxer1?._id === boxer._id}
                >
                  {boxer.name} ({boxer.weightClass})
                </option>
              ))}
            </select>
          </div>
        </div>

        {canCompare ? (
          <div>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: '20px',
              marginBottom: '30px'
            }}>
              <Link 
                to={`/boxers/${selectedBoxer1._id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="boxer-card">
                  <div className="boxer-avatar" style={{ height: '200px' }}>
                    {selectedBoxer1.avatar ? (
                      <img src={selectedBoxer1.avatar} alt={selectedBoxer1.name} />
                    ) : (
                      <span>🥊</span>
                    )}
                  </div>
                  <div className="boxer-info">
                    <h3 className="boxer-name">{selectedBoxer1.name}</h3>
                    <div className="boxer-meta">
                      <span className="badge badge-info">{selectedBoxer1.weightClass}</span>
                      <span className="badge badge-warning">{selectedBoxer1.points} 积分</span>
                    </div>
                  </div>
                </div>
              </Link>

              <Link 
                to={`/boxers/${selectedBoxer2._id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="boxer-card">
                  <div className="boxer-avatar" style={{ height: '200px' }}>
                    {selectedBoxer2.avatar ? (
                      <img src={selectedBoxer2.avatar} alt={selectedBoxer2.name} />
                    ) : (
                      <span>🥊</span>
                    )}
                  </div>
                  <div className="boxer-info">
                    <h3 className="boxer-name">{selectedBoxer2.name}</h3>
                    <div className="boxer-meta">
                      <span className="badge badge-info">{selectedBoxer2.weightClass}</span>
                      <span className="badge badge-warning">{selectedBoxer2.points} 积分</span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            <div className="card" style={{ marginBottom: '20px' }}>
              <div className="card-header">
                <h3 className="card-title">📊 详细数据对比</h3>
              </div>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center', width: '40%' }}>
                        {selectedBoxer1.name}
                      </th>
                      <th style={{ textAlign: 'center', width: '20%' }}>对比项</th>
                      <th style={{ textAlign: 'center', width: '40%' }}>
                        {selectedBoxer2.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                        {selectedBoxer1.nationality}
                      </td>
                      <td style={{ textAlign: 'center', background: '#f8f9fa' }}>国籍</td>
                      <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                        {selectedBoxer2.nationality}
                      </td>
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.height, selectedBoxer2.height, false);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{selectedBoxer1.height} cm</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>身高</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{selectedBoxer2.height} cm</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.reach, selectedBoxer2.reach);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{selectedBoxer1.reach} cm</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>臂展</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{selectedBoxer2.reach} cm</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                        {getStanceText(selectedBoxer1.stance)}
                      </td>
                      <td style={{ textAlign: 'center', background: '#f8f9fa' }}>站姿</td>
                      <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                        {getStanceText(selectedBoxer2.stance)}
                      </td>
                    </tr>
                    <tr style={{ background: '#f8f9fa' }}>
                      <td colSpan="3" style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '1.1rem' }}>
                        战绩对比
                      </td>
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.record.wins, selectedBoxer2.record.wins);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{selectedBoxer1.record.wins}</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>胜场</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{selectedBoxer2.record.wins}</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.record.losses, selectedBoxer2.record.losses, false);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{selectedBoxer1.record.losses}</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>负场</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{selectedBoxer2.record.losses}</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.record.draws, selectedBoxer2.record.draws);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              {selectedBoxer1.record.draws}
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>平局</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              {selectedBoxer2.record.draws}
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.record.kos, selectedBoxer2.record.kos);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{selectedBoxer1.record.kos}</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>KO数</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{selectedBoxer2.record.kos}</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const rate1 = getTotalFights(selectedBoxer1) > 0 
                          ? selectedBoxer1.record.wins / getTotalFights(selectedBoxer1) 
                          : 0;
                        const rate2 = getTotalFights(selectedBoxer2) > 0 
                          ? selectedBoxer2.record.wins / getTotalFights(selectedBoxer2) 
                          : 0;
                        const cmp = compareAttribute(rate1, rate2);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{getWinRate(selectedBoxer1)}</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>胜率</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{getWinRate(selectedBoxer2)}</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const koRate1 = selectedBoxer1.record.wins > 0 
                          ? selectedBoxer1.record.kos / selectedBoxer1.record.wins 
                          : 0;
                        const koRate2 = selectedBoxer2.record.wins > 0 
                          ? selectedBoxer2.record.kos / selectedBoxer2.record.wins 
                          : 0;
                        const cmp = compareAttribute(koRate1, koRate2);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{getKORate(selectedBoxer1)}</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>KO率</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{getKORate(selectedBoxer2)}</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                    <tr>
                      {(() => {
                        const cmp = compareAttribute(selectedBoxer1.points, selectedBoxer2.points);
                        return (
                          <>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class1}>{selectedBoxer1.points}</span>
                            </td>
                            <td style={{ textAlign: 'center', background: '#f8f9fa' }}>积分</td>
                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
                              <span className={cmp.class2}>{selectedBoxer2.points}</span>
                            </td>
                          </>
                        );
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', 
              gap: '20px' 
            }}>
              <div className="chart-card">
                <ReactECharts 
                  option={getTrendChartOption(selectedBoxer1, selectedBoxer1.name)} 
                  style={{ height: '300px' }} 
                />
              </div>
              <div className="chart-card">
                <ReactECharts 
                  option={getTrendChartOption(selectedBoxer2, selectedBoxer2.name)} 
                  style={{ height: '300px' }} 
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="alert alert-info">
            请选择两位不同的拳手进行对比
          </div>
        )}
      </div>
    </div>
  );
}

export default BoxerCompare;

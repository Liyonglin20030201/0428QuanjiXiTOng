import React, { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import axios from 'axios';

function Statistics() {
  const [winsLossesData, setWinsLossesData] = useState([]);
  const [koRateData, setKoRateData] = useState([]);
  const [methodsData, setMethodsData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const [winsRes, koRateRes, methodsRes] = await Promise.all([
        axios.get('/api/rankings/stats/wins-losses'),
        axios.get('/api/rankings/stats/ko-rate'),
        axios.get('/api/rankings/stats/methods')
      ]);

      setWinsLossesData(winsRes.data);
      setKoRateData(koRateRes.data);
      setMethodsData(methodsRes.data);
    } catch (err) {
      console.error('获取统计数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const getWinsLossesChart = () => {
    const data = winsLossesData.slice(0, 10);
    
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      legend: {
        data: ['胜', '负', '平'],
        top: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '50px',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.map(d => d.name),
        axisLabel: {
          rotate: 30,
          interval: 0
        }
      },
      yAxis: {
        type: 'value',
        name: '场次'
      },
      series: [
        {
          name: '胜',
          type: 'bar',
          stack: 'total',
          data: data.map(d => d.wins),
          itemStyle: { color: '#28a745' }
        },
        {
          name: '负',
          type: 'bar',
          stack: 'total',
          data: data.map(d => d.losses),
          itemStyle: { color: '#dc3545' }
        },
        {
          name: '平',
          type: 'bar',
          stack: 'total',
          data: data.map(d => d.draws),
          itemStyle: { color: '#ffc107' }
        }
      ]
    };
  };

  const getKoRateChart = () => {
    const data = koRateData.slice(0, 10);
    
    return {
      tooltip: {
        trigger: 'axis',
        formatter: '{b}: {c}% KO率'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.map(d => d.name),
        axisLabel: {
          rotate: 30,
          interval: 0
        }
      },
      yAxis: {
        type: 'value',
        name: 'KO率 (%)',
        max: 100
      },
      series: [
        {
          type: 'bar',
          data: data.map(d => d.koRate),
          itemStyle: {
            color: function(params) {
              const value = params.value;
              if (value >= 60) return '#e94560';
              if (value >= 40) return '#ff7f50';
              if (value >= 20) return '#ffc107';
              return '#6c757d';
            }
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c}%'
          }
        }
      ]
    };
  };

  const getMethodsChart = () => {
    if (methodsData.length === 0) return null;

    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}场 ({d}%)'
      },
      legend: {
        orient: 'vertical',
        right: '5%',
        top: 'center'
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['35%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: false,
            position: 'center'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          labelLine: {
            show: false
          },
          data: methodsData.map(d => ({
            name: d.method,
            value: d.count,
            itemStyle: {
              color: getMethodColor(d.method)
            }
          }))
        }
      ]
    };
  };

  const getMethodColor = (method) => {
    const colors = {
      '一致判定': '#28a745',
      '分歧判定': '#17a2b8',
      '多数判定': '#20c997',
      '击倒': '#e94560',
      '技术击倒': '#dc3545',
      '角落弃权': '#ff7f50',
      '取消资格': '#6c757d',
      '技术判定': '#007bff',
      '无结果': '#adb5bd'
    };
    return colors[method] || '#6c757d';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading">加载中...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">📊 数据统计</h2>
        </div>

        <div className="stats-grid" style={{ marginBottom: '30px' }}>
          <div className="stat-card">
            <div className="stat-value">{winsLossesData.length}</div>
            <div className="stat-label">有战绩拳手</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {koRateData.length > 0 
                ? (koRateData.reduce((sum, d) => sum + d.koRate, 0) / koRateData.length).toFixed(1)
                : '0'}%
            </div>
            <div className="stat-label">平均KO率</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {methodsData.reduce((sum, d) => sum + d.count, 0)}
            </div>
            <div className="stat-label">已统计赛事</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#e94560' }}>
              {koRateData.length > 0 ? koRateData[0]?.name || '-' : '-'}
            </div>
            <div className="stat-label">KO率最高拳手</div>
          </div>
        </div>
      </div>

      <div className="charts-container">
        {winsLossesData.length > 0 && (
          <div className="chart-card">
            <h3 className="chart-title">🥊 拳手胜负统计 (Top 10)</h3>
            <ReactECharts 
              option={getWinsLossesChart()} 
              style={{ height: '400px' }} 
            />
          </div>
        )}

        {koRateData.length > 0 && (
          <div className="chart-card">
            <h3 className="chart-title">💥 拳手KO率趋势 (Top 10)</h3>
            <ReactECharts 
              option={getKoRateChart()} 
              style={{ height: '400px' }} 
            />
          </div>
        )}

        {methodsData.length > 0 && (
          <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
            <h3 className="chart-title">🎯 比赛获胜方式分布</h3>
            <ReactECharts 
              option={getMethodsChart()} 
              style={{ height: '400px' }} 
            />
          </div>
        )}

        {winsLossesData.length === 0 && koRateData.length === 0 && methodsData.length === 0 && (
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="alert alert-info">暂无统计数据，请先添加拳手和赛事记录</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Statistics;

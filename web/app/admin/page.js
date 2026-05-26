'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];

      // 统计
      const { count: totalUsers } = await supabase.from('users')
        .select('*', { count: 'exact', head: true });

      const { count: todayUsers } = await supabase.from('users')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today);

      const { count: paidUsers } = await supabase.from('users')
        .select('*', { count: 'exact', head: true })
        .eq('is_paid', true);

      // 今日订单
      const { data: todayOrders } = await supabase.from('orders')
        .select('*')
        .gte('created_at', today)
        .eq('status', 'paid');

      const todayRevenue = todayOrders?.reduce((sum, o) => sum + Number(o.amount), 0) || 0;
      const todayOrderCount = todayOrders?.length || 0;

      // 累计收入
      const { data: allOrders } = await supabase.from('orders')
        .select('amount')
        .eq('status', 'paid');

      const totalRevenue = allOrders?.reduce((sum, o) => sum + Number(o.amount), 0) || 0;

      setStats({
        totalUsers: totalUsers || 0,
        todayUsers: todayUsers || 0,
        paidUsers: paidUsers || 0,
        todayOrderCount,
        todayRevenue,
        totalRevenue,
        totalOrders: allOrders?.length || 0
      });

      // 用户列表
      const { data: userList } = await supabase.from('users')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      setUsers(userList || []);
    } catch (e) {
      console.error('Admin load error:', e);
    }
    setLoading(false);
  }

  async function exportExcel() {
    try {
      const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false });
      if (!data || data.length === 0) return alert('无数据可导出');

      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(data.map(u => ({
        ID: u.id,
        ChromeID: u.chrome_id,
        付费状态: u.is_paid ? '已付费' : '免费',
        付费类型: u.paid_type || '-',
        到期时间: u.paid_until ? new Date(u.paid_until).toLocaleDateString() : '-',
        今日次数: u.daily_count || 0,
        注册时间: new Date(u.created_at).toLocaleString()
      })));

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '用户列表');
      XLSX.writeFile(wb, `流量雷达_用户数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (e) {
      alert('导出失败: ' + e.message);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: '#555' }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 4px', letterSpacing: '-0.5px' }}>📡 流量雷达</h1>
          <p style={{ color: '#555', fontSize: '13px', margin: 0 }}>管理后台</p>
        </div>
        <button onClick={exportExcel} style={{
          padding: '8px 16px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
          background: '#fff', color: '#000', border: 'none', cursor: 'pointer'
        }}>
          导出Excel
        </button>
      </div>

      {/* 统计卡片 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '32px' }}>
        <StatCard label="今日新增用户" value={stats?.todayUsers} unit="人" />
        <StatCard label="今日付费订单" value={stats?.todayOrderCount} unit="笔" highlight />
        <StatCard label="今日收入" value={`¥${(stats?.todayRevenue || 0).toFixed(2)}`} highlight />
        <StatCard label="累计用户" value={stats?.totalUsers} unit="人" />
        <StatCard label="付费用户" value={stats?.paidUsers} unit="人" highlight />
        <StatCard label="累计收入" value={`¥${(stats?.totalRevenue || 0).toFixed(2)}`} highlight />
      </div>

      {/* 用户列表 */}
      <div style={{
        background: '#0a0a0a', border: '1px solid #1c1c1c', borderRadius: '8px',
        overflow: 'hidden'
      }}>
        <div style={{
          padding: '14px 20px', borderBottom: '1px solid #1c1c1c',
          fontSize: '14px', fontWeight: 700
        }}>
          用户列表 (最近50条)
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1c1c1c' }}>
                <th style={thStyle}>Chrome ID</th>
                <th style={thStyle}>状态</th>
                <th style={thStyle}>类型</th>
                <th style={thStyle}>到期时间</th>
                <th style={thStyle}>今日次数</th>
                <th style={thStyle}>注册时间</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} style={{ borderBottom: '1px solid #111' }}>
                  <td style={tdStyle}>
                    <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#888' }}>
                      {user.chrome_id?.slice(0, 20)}...
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{
                      padding: '2px 8px', borderRadius: '3px', fontSize: '10px', fontWeight: 700,
                      background: user.is_paid ? 'rgba(245,158,11,0.15)' : '#1c1c1c',
                      color: user.is_paid ? '#f59e0b' : '#555'
                    }}>
                      {user.is_paid ? '已付费' : '免费'}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, color: '#888' }}>{user.paid_type || '-'}</td>
                  <td style={{ ...tdStyle, color: '#888' }}>
                    {user.paid_until ? new Date(user.paid_until).toLocaleDateString() : '-'}
                  </td>
                  <td style={tdStyle}>{user.daily_count || 0}</td>
                  <td style={{ ...tdStyle, color: '#888' }}>
                    {user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ ...tdStyle, textAlign: 'center', color: '#555' }}>
                    暂无用户数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, unit, highlight }) {
  return (
    <div style={{
      background: '#0a0a0a', border: '1px solid #1c1c1c', borderRadius: '8px', padding: '16px'
    }}>
      <div style={{ fontSize: '10px', color: '#555', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
        {label}
      </div>
      <div style={{
        fontSize: '28px', fontWeight: 800, fontFamily: "'SF Mono','Cascadia Code','Consolas',monospace",
        color: highlight ? '#00d4aa' : '#fff', letterSpacing: '-1px'
      }}>
        {value ?? '--'}
      </div>
      {unit && <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{unit}</div>}
    </div>
  );
}

const thStyle = {
  textAlign: 'left', padding: '10px 20px', color: '#555', fontWeight: 600, fontSize: '11px',
  textTransform: 'uppercase', letterSpacing: '0.5px'
};

const tdStyle = {
  padding: '10px 20px', color: '#ccc', whiteSpace: 'nowrap'
};

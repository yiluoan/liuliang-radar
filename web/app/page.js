export default function Home() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', padding: '24px', textAlign: 'center'
    }}>
      <div style={{ fontSize: '48px', marginBottom: '16px' }}>📡</div>
      <h1 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 8px', letterSpacing: '-1px' }}>
        流量雷达
      </h1>
      <p style={{ color: '#8b8b8b', fontSize: '16px', margin: '0 0 8px' }}>
        自媒体数据分析助手
      </p>
      <p style={{ color: '#555', fontSize: '13px', margin: '0 0 32px' }}>
        支持小红书 · B站 · 抖音 · 微博
      </p>

      <div style={{
        display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center'
      }}>
        <a href="/admin" style={{
          padding: '10px 24px', borderRadius: '6px', fontSize: '14px', fontWeight: 600,
          background: '#fff', color: '#000', textDecoration: 'none', display: 'inline-block'
        }}>
          管理后台 →
        </a>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer" style={{
          padding: '10px 24px', borderRadius: '6px', fontSize: '14px', fontWeight: 600,
          background: '#111', color: '#fff', textDecoration: 'none', border: '1px solid #1c1c1c', display: 'inline-block'
        }}>
          GitHub
        </a>
      </div>

      <div style={{ marginTop: '48px', fontSize: '12px', color: '#333' }}>
        Chrome插件 + Next.js API · Deploy on Vercel
      </div>
    </div>
  );
}

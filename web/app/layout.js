export const metadata = {
  title: '流量雷达 - 自媒体数据分析',
  description: '支持小红书/B站/抖音/微博的AI数据分析工具',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body style={{
        margin: 0,
        padding: 0,
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
        background: '#000',
        color: '#fff'
      }}>
        {children}
      </body>
    </html>
  );
}

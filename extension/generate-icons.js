// 用Node.js生成简易图标（纯色+文字）
// 运行: node generate-icons.js
// 需要: npm install canvas (或直接使用在线工具生成)

const fs = require('fs');
const path = require('path');

// 简单的SVG图标（雷达风格）
const svgIcon = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size/5}" fill="#000000"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.38}" fill="none" stroke="#00d4aa" stroke-width="${size*0.06}"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.22}" fill="none" stroke="#00d4aa" stroke-width="${size*0.04}" opacity="0.6"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.08}" fill="#00d4aa"/>
  <line x1="${size/2}" y1="${size*0.12}" x2="${size/2}" y2="${size*0.88}" stroke="#00d4aa" stroke-width="${size*0.02}" opacity="0.3"/>
  <line x1="${size*0.12}" y1="${size/2}" x2="${size*0.88}" y2="${size/2}" stroke="#00d4aa" stroke-width="${size*0.02}" opacity="0.3"/>
</svg>
`;

const sizes = [16, 48, 128];
const outDir = path.join(__dirname, 'assets', 'icons');

sizes.forEach(size => {
  const svg = svgIcon(size);
  fs.writeFileSync(path.join(outDir, `icon${size}.svg`), svg);
  console.log(`Created icon${size}.svg`);
});

console.log('\n请将SVG文件转换为PNG（推荐使用在线工具或Chrome扩展管理的图标转换器）');
console.log('Chrome要求PNG格式的图标，SVG文件仅作为源文件保留。');

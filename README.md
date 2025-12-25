# 头像遮罩工具 (Avatar Mask Tool)

一个简单易用的在线头像合成工具，支持上传图片并与遮罩（彩环）合成圆形头像，支持GIF动画导出。

## ✨ 功能特性

- 🖼️ **图片上传** - 支持上传PNG、JPG、GIF等常见图片格式
- 🎭 **自定义遮罩** - 可更换外圈彩环遮罩图片
- 🔄 **动画效果** - 支持外圈彩环旋转动画
- ↩️ **旋转方向** - 可选择顺时针或逆时针旋转
- ⚡ **速度控制** - 可调节外圈旋转速度（1-10档）
- 🔍 **自由缩放** - 支持10%-500%的图片缩放
- 🖱️ **拖拽定位** - 可拖拽调整图片位置
- 📥 **多格式导出** - 支持PNG和GIF格式下载
- 🎬 **GIF动画支持** - 上传GIF可保留动画效果

## 🚀 快速开始

### 本地运行

```bash
# 克隆项目
git clone https://github.com/muqing-kg/Avatar_Mask_Tool.git

# 进入目录
cd avatar-mask-tool

# 使用Python启动本地服务器
python -m http.server 8080

# 访问 http://localhost:8080
```

### Docker部署

```bash
# 拉取镜像
docker pull muqingw/avatar-mask-tool:latest

# 运行容器
docker run -d -p 80:80 --name avatar-tool muqingw/avatar-mask-tool:latest
```

### Docker Compose

```yaml
version: '3'
services:
  avatar-tool:
    image: muqingw/avatar-mask-tool:latest
    ports:
      - "80:80"
    restart: always
```

## 📖 使用说明

### 基本操作

1. **选择图片** - 点击"选择图片"按钮上传头像图片
2. **调整位置** - 拖拽图片调整位置，使用滚轮或滑块调整缩放
3. **更换遮罩** - 可选择上传自定义遮罩图片（需透明PNG）
4. **下载图片** - 点击下载按钮保存结果

### 动画模式

1. 开启"动画模式"开关
2. 选择旋转方向（顺时针/逆时针）
3. 调节旋转速度滑块
4. 下载将自动导出为GIF格式

### 下载格式说明

| 动画模式 | 上传静态图片 | 上传GIF |
|---------|-------------|---------|
| 关闭 | 下载PNG（静态） | 下载GIF（用户GIF动，外圈不动） |
| 开启 | 下载GIF（外圈旋转） | 下载GIF（用户GIF + 外圈同时旋转） |

## 🛠️ 技术栈

- **HTML5 Canvas** - 图片渲染和合成
- **gif.js** - GIF动画生成
- **omggif.js** - GIF帧解析
- **Nginx** - 静态文件服务（Docker部署）

## 📁 项目结构

```
AvatarMaskTool/
├── index.html      # 主页面
├── app.js          # 核心逻辑
├── style.css       # 样式文件
├── GoogleOne.png   # 默认遮罩图片
├── gif.worker.js   # GIF生成Worker
├── omggif.js       # GIF解析库
├── Dockerfile      # Docker构建文件
├── nginx.conf      # Nginx配置
└── README.md       # 说明文档
```

## 📄 License

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！

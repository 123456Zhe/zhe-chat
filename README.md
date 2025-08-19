# 聊天室应用

一个基于Flask和Socket.IO的实时聊天应用，支持用户注册登录、多房间聊天、Markdown消息格式和LaTeX数学公式渲染。

## 功能特性

- ✅ 用户注册和登录系统
- ✅ 实时消息传输（WebSocket）
- ✅ 多房间聊天支持
- ✅ Markdown消息格式支持
- ✅ LaTeX数学公式渲染
- ✅ 响应式设计，支持移动端
- ✅ 会话持久化（自动登录）
- ✅ 消息历史记录

## 技术栈

### 后端
- **Flask** - Web框架
- **Flask-SocketIO** - WebSocket支持
- **Flask-CORS** - 跨域请求处理
- **Markdown** - Markdown解析
- **latex2mathml** - LaTeX公式转换

### 前端
- **原生JavaScript** - 前端逻辑
- **Socket.IO客户端** - 实时通信
- **Marked.js** - Markdown渲染
- **MathJax** - 数学公式渲染
- **Font Awesome** - 图标库

## 安装步骤

### 环境要求
- Python 3.8+
- Node.js（用于前端依赖）

### 1. 克隆项目
```bash
git clone <repository-url>
cd zhe-chat
```

### 2. 安装Python依赖
```bash
pip install -r requirements.txt
```

### 3. 启动应用
```bash
cd backend
python app.py
```

应用将在 `http://localhost:5000` 启动。

## 使用说明

### 1. 注册账号
- 打开应用首页
- 点击"立即注册"链接
- 输入用户名和密码
- 点击"注册"按钮

### 2. 登录系统
- 使用注册的用户名和密码登录
- 登录成功后会自动跳转到聊天界面

### 3. 创建房间
- 在左侧边栏的房间创建区域输入房间名称
- 点击"+"按钮创建新房间

### 4. 加入房间
- 点击房间列表中的任意房间名称
- 系统会自动加入房间并显示历史消息

### 5. 发送消息
- 在底部输入框中输入消息内容
- 支持以下格式：
  - **Markdown**: `**粗体**`, `*斜体*`, `[链接](url)`, `代码`
  - **LaTeX公式**: `$行内公式$`, `$$块级公式$$`
- 点击发送按钮或按Enter键发送消息

### 6. 离开房间
- 点击顶部"离开房间"按钮
- 可以加入其他房间或创建新房间

## 项目结构

```
zhe-chat/
├── backend/                 # 后端代码
│   ├── app.py              # Flask应用主文件
│   ├── storage.py          # 数据存储模块
│   └── data/               # 数据存储目录
│       ├── auth_users.json # 用户认证数据
│       ├── chat_rooms.json # 聊天房间数据
│       ├── online_users.json # 在线用户数据
│       └── sessions.json   # 会话数据
├── frontend/               # 前端代码
│   ├── index.html         # 主页面
│   ├── app.js             # 前端JavaScript逻辑
│   └── styles.css         # 样式文件
└── requirements.txt       # Python依赖
```

## 数据存储

应用使用JSON文件存储数据，所有数据都保存在 `backend/data/` 目录下：

- `auth_users.json`: 用户账号信息（密码经过哈希处理）
- `chat_rooms.json`: 聊天房间和消息历史
- `online_users.json`: 当前在线用户状态
- `sessions.json`: 用户会话信息

## 开发说明

### 添加新功能
1. 后端功能修改 `backend/app.py`
2. 前端功能修改 `frontend/app.js`
3. 样式修改 `frontend/styles.css`

### 调试模式
应用默认以调试模式启动，可以在控制台查看详细的日志信息。

### 生产环境部署
在生产环境中，建议：
1. 设置环境变量 `FLASK_ENV=production`
2. 使用更安全的SECRET_KEY
3. 配置反向代理（如Nginx）
4. 使用WSGI服务器（如Gunicorn）

## 常见问题

### Q: 无法连接到服务器
A: 请确保后端服务正在运行，检查端口5000是否被占用。

### Q: LaTeX公式不显示
A: 确保网络连接正常，MathJax需要从CDN加载。

### Q: 消息发送失败
A: 检查是否已登录并加入了房间。

## 许可证

本项目采用MIT许可证。

## 贡献

欢迎提交Issue和Pull Request！

## 联系方式

如有问题或建议，请通过以下方式联系：
- 提交Issue
- 发送邮件

---

**注意**: 这是一个开发中的项目，功能可能不完整，请谨慎在生产环境中使用。
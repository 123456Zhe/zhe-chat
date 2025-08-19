document.addEventListener('DOMContentLoaded', () => {
    // DOM 元素 - 认证相关
    const authContainer = document.getElementById('auth-container');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginUsername = document.getElementById('login-username');
    const loginPassword = document.getElementById('login-password');
    const registerUsername = document.getElementById('register-username');
    const registerPassword = document.getElementById('register-password');
    const registerConfirmPassword = document.getElementById('register-confirm-password');
    const loginBtn = document.getElementById('login-btn');
    const registerBtn = document.getElementById('register-btn');
    const authError = document.getElementById('auth-error');
    
    // DOM 元素 - 聊天相关
    const chatContainer = document.getElementById('chat-container');
    const roomsContainer = document.getElementById('rooms-container');
    const newRoomNameInput = document.getElementById('new-room-name');
    const createRoomBtn = document.getElementById('create-room-btn');
    const currentRoomName = document.getElementById('current-room-name');
    const leaveRoomBtn = document.getElementById('leave-room-btn');
    const chatMessages = document.getElementById('chat-messages');
    const messageInput = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    const usernameDisplay = document.getElementById('username-display');
    const logoutBtn = document.getElementById('logout-btn');
    const nameModal = document.getElementById('name-modal');
    const newUsernameInput = document.getElementById('new-username');
    const confirmNameBtn = document.getElementById('confirm-name-btn');
    const closeBtn = document.querySelector('.close-btn');
    const chatMain = document.getElementById('chat-main');

    // 状态变量
    let currentRoom = null;
    let username = '';
    let userId = '';  // 固定用户ID
    let socket = null;
    let authenticated = false;

    // 获取Cookie值
    function getCookie(name) {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    }

    // 初始化应用
    function init() {
        // 检查是否有会话
        checkSession();
    }

    // 检查会话
    function checkSession() {
        // 检查是否有已认证用户的会话
        fetch('/api/check_session', {
            method: 'GET',
            credentials: 'include'
        })
        .then(response => {
            if (response.ok) {
                return response.json();
            }
            throw new Error('会话不存在或已过期');
        })
        .then(data => {
            if (data.authenticated && data.username) {
                // 有有效的会话，直接登录
                username = data.username;
                userId = data.user_id;  // 存储固定用户ID
                authenticated = true;
                showChatUI();
            } else {
                // 没有有效的会话，显示登录页面
                showAuthUI();
            }
        })
        .catch(error => {
            console.log('会话检查失败，显示登录界面:', error);
            showAuthUI();
        });
    }

    // 显示认证界面
    function showAuthUI() {
        authContainer.classList.remove('hidden');
        chatContainer.classList.add('hidden');
        document.body.classList.add('auth-mode');
        authenticated = false;
        if (socket) {
            socket.disconnect();
            socket = null;
        }
    }

    // 显示聊天界面
    function showChatUI() {
        authContainer.classList.add('hidden');
        chatContainer.classList.remove('hidden');
        document.body.classList.remove('auth-mode');
        authenticated = true;
        usernameDisplay.textContent = username;
        
        // 初始化WebSocket连接
        initSocket();
        
        // 初始化房间列表
        initRooms();
    }

    // 切换到登录表单
    function showLoginForm() {
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
        clearAuthError();
    }

    // 切换到注册表单
    function showRegisterForm() {
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
        clearAuthError();
    }

    // 显示认证错误
    function showAuthError(message) {
        authError.textContent = message;
        authError.classList.add('show');
    }

    // 清除认证错误
    function clearAuthError() {
        authError.textContent = '';
        authError.classList.remove('show');
    }

    // 登录
    function login() {
        const username = loginUsername.value.trim();
        const password = loginPassword.value.trim();
        
        if (!username || !password) {
            showAuthError('请输入用户名和密码');
            return;
        }
        
        fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        })
        .then(response => {
            if (response.ok) {
                return response.json();
            }
            return response.json().then(errorData => {
                throw new Error(errorData.message || '登录失败');
            });
        })
        .then(data => {
            if (data.success) {
                // 登录成功
                window.username = username;
                userId = data.user_id;  // 存储固定用户ID
                authenticated = true;
                loginUsername.value = '';
                loginPassword.value = '';
                showChatUI();
            }
        })
        .catch(error => {
            showAuthError(error.message);
        });
    }

    // 注册
    function register() {
        const username = registerUsername.value.trim();
        const password = registerPassword.value.trim();
        const confirmPassword = registerConfirmPassword.value.trim();
        
        if (!username || !password) {
            showAuthError('请输入用户名和密码');
            return;
        }
        
        if (password !== confirmPassword) {
            showAuthError('两次输入的密码不一致');
            return;
        }
        
        fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        })
        .then(response => {
            if (response.ok) {
                return response.json();
            }
            return response.json().then(errorData => {
                throw new Error(errorData.message || '注册失败');
            });
        })
        .then(data => {
            if (data.success) {
                // 注册成功后自动登录
                registerUsername.value = '';
                registerPassword.value = '';
                registerConfirmPassword.value = '';
                showLoginForm();
                showAuthError('注册成功，请登录');
            }
        })
        .catch(error => {
            showAuthError(error.message);
        });
    }

    // 退出登录
    function logout() {
        fetch('/api/logout', {
            method: 'POST',
            credentials: 'include'
        })
        .then(() => {
            // 断开WebSocket连接
            if (socket) {
                socket.disconnect();
                socket = null;
            }
            
            // 重置状态
            currentRoom = null;
            username = '';
            authenticated = false;
            
            // 显示登录页面
            showAuthUI();
        })
        .catch(error => {
            console.error('退出登录失败:', error);
            showAuthUI();
        });
    }

    // 初始化WebSocket连接
    function initSocket() {
        // 连接到后端Socket.IO服务器
        try {
            // 确保连接到正确的服务器地址，并携带凭证
            socket = io(window.location.origin, { 
                withCredentials: true 
            });
            console.log('Attempting to connect to:', window.location.origin);
            console.log('当前认证状态:', authenticated);
            console.log('当前用户名:', username);

            // 监听连接事件
            socket.on('connect', () => {
                console.log('Connected to server with ID:', socket.id);
                
                // 检查会话 - 只在未认证状态下发送check_session事件
                if (!authenticated) {
                    const sessionId = getCookie('session_id');
                    console.log('从cookie获取的session_id:', sessionId);
                    if (sessionId) {
                        console.log('发送check_session事件，session_id:', sessionId);
                        // 确保socket已经连接，重试机制
                        if (socket.connected) {
                            socket.emit('check_session', { session_id: sessionId });
                            // 添加确认接收机制
                            setTimeout(() => {
                                if (socket && socket.connected && !authenticated) {
                                    console.log('重发check_session事件，确保认证状态同步');
                                    socket.emit('check_session', { session_id: sessionId });
                                }
                            }, 500);
                        }
                    } else {
                        console.log('No session_id found in cookies');
                        showAuthUI();
                    }
                } else {
                    console.log('用户已认证，跳过WebSocket会话检查');
                }
            });

            // 会话检查结果
            socket.on('session_checked', (data) => {
                console.log('收到session_checked事件:', data);
                if (data.authenticated) {
                    console.log('会话验证成功，用户名:', data.username, '用户ID:', data.user_id);
                    // 更新用户名和用户ID
                    if (data.username !== username) {
                        username = data.username;
                        usernameDisplay.textContent = username;
                    }
                    // 设置用户ID
                    userId = data.user_id;
                    authenticated = true;
                    // 切换到聊天界面
                    showChatUI();
                } else {
                    console.log('会话验证失败，检查当前认证状态');
                    // 只有在当前没有认证状态时才显示登录界面
                    // 避免WebSocket重连时覆盖已有的认证状态
                    if (!authenticated) {
                        username = '';
                        showAuthUI();
                    } else {
                        console.log('保持当前认证状态，忽略WebSocket会话验证失败');
                    }
                }
            });

            // 添加错误处理
            socket.on('connect_error', (error) => {
                console.error('Connection error:', error);
                if (authenticated) {
                    alert('无法连接到服务器，请检查服务器是否正在运行。');
                }
            });

            socket.on('disconnect', () => {
                console.log('Disconnected from server');
                socket = null;
                // 如果已经认证，1秒后尝试重连
                if (authenticated) {
                    setTimeout(() => {
                        initSocket();
                    }, 1000);
                }
            });
        } catch (error) {
            console.error('Socket initialization error:', error);
            if (authenticated) {
                alert('初始化连接失败，请刷新页面重试。');
            }
        }

        // 监听用户连接事件
        socket.on('user_connected', (data) => {
            if (currentRoom) {
                addSystemMessage(`${data.user.name} 加入了聊天室`);
            }
        });

        // 监听用户离开事件
        socket.on('user_left', (data) => {
            if (currentRoom) {
                addSystemMessage(`${data.user.name} 离开了聊天室`);
            }
        });

        // 监听房间加入事件
        socket.on('room_joined', (data) => {
            currentRoom = data.room;
            currentRoomName.textContent = `房间: ${currentRoom}`;
            leaveRoomBtn.classList.remove('hidden');

            // 清空聊天记录
            chatMessages.innerHTML = '';

            // 添加欢迎消息
            addSystemMessage(`欢迎加入房间: ${currentRoom}`);

            // 加载历史消息
            if (data.messages && data.messages.length > 0) {
                data.messages.forEach(message => {
                    addMessage(message);
                });
            }

            // 滚动到最新消息
            scrollToBottom();
        });

        // 监听房间离开事件
        socket.on('room_left', (data) => {
            currentRoom = null;
            currentRoomName.textContent = '请选择或创建房间';
            leaveRoomBtn.classList.add('hidden');
            chatMessages.innerHTML = '';
        });

        // 监听新消息事件
        socket.on('new_message', (message) => {
            addMessage(message);
            scrollToBottom();
        });

        // 监听消息错误事件
        socket.on('message_error', (data) => {
            alert(data.error);
        });

        // 监听房间加入错误事件
        socket.on('room_join_error', (data) => {
            alert(data.error);
        });
    }

    // 初始化房间列表
    function initRooms() {
        fetch('/api/rooms')
            .then(response => response.json())
            .then(rooms => {
                roomsContainer.innerHTML = '';
                rooms.forEach(room => {
                    addRoomToUI(room);
                });
            })
            .catch(error => {
                console.error('Error fetching rooms:', error);
                // 如果认证失败，重定向到登录页面
                if (error.message && error.message.includes('Unauthorized')) {
                    showAuthUI();
                }
            });
    }

    // 添加房间到UI
    function addRoomToUI(roomName) {
        const roomItem = document.createElement('li');
        roomItem.classList.add('room-item');
        roomItem.textContent = roomName;
        roomItem.addEventListener('click', () => joinRoom(roomName));

        // 如果是当前房间，添加active类
        if (roomName === currentRoom) {
            roomItem.classList.add('active');
        }

        roomsContainer.appendChild(roomItem);
    }

    // 创建房间
    function createRoom() {
        const roomName = newRoomNameInput.value.trim();
        if (!roomName) return;

        fetch('/api/create_room', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ room_name: roomName })
        })
            .then(response => {
                if (response.ok) {
                    return response.json();
                }
                throw new Error('创建房间失败');
            })
            .then(data => {
                newRoomNameInput.value = '';
                addRoomToUI(data.room_name);
                joinRoom(data.room_name);
            })
            .catch(error => {
                console.error('Error creating room:', error);
                alert(error.message);
            });
    }

    // 加入房间
    function joinRoom(roomName) {
        if (!roomName) {
            console.error('Room name cannot be empty');
            return;
        }
        
        if (!socket) {
            console.error('Socket not initialized');
            alert('无法加入房间：连接尚未初始化，请刷新页面重试。');
            return;
        }

        if (socket.connected) {
            console.log('Attempting to join room:', roomName);
            socket.emit('join_room', {
                room_name: roomName
            });

            // 更新房间列表UI
            document.querySelectorAll('.room-item').forEach(item => {
                item.classList.remove('active');
                if (item.textContent === roomName) {
                    item.classList.add('active');
                }
            });
        } else {
            console.error('Socket not connected');
            alert('无法加入房间：连接已断开，请刷新页面重试。');
        }
    }

    // 离开房间
    function leaveRoom() {
        if (socket && currentRoom) {
            socket.emit('leave_room');
            currentRoom = null;

            // 更新房间列表UI
            document.querySelectorAll('.room-item').forEach(item => {
                item.classList.remove('active');
            });
        }
    }

    // 发送消息
    function sendMessage() {
        const message = messageInput.value.trim();
        
        if (!message) {
            console.error('Message cannot be empty');
            return;
        }
        
        if (!currentRoom) {
            console.error('No room selected');
            alert('请先选择或创建一个房间。');
            return;
        }
        
        if (!socket) {
            console.error('Socket not initialized');
            alert('无法发送消息：连接尚未初始化，请刷新页面重试。');
            return;
        }

        if (socket.connected) {
            console.log('Sending message to room:', currentRoom);
            socket.emit('send_message', { message });
            messageInput.value = '';
        } else {
            console.error('Socket not connected');
            alert('无法发送消息：连接已断开，请刷新页面重试。');
        }
    }

    // 添加消息到UI
    function addMessage(message) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message');

        // 如果是当前用户发送的消息，添加user-message类
        // 使用固定用户ID而不是socket.id来判断消息归属
        if (message.user.id === userId) {
            messageDiv.classList.add('user-message');
        }

        // 消息信息
        const messageInfo = document.createElement('div');
        messageInfo.classList.add('message-info');

        // 头像
        const avatar = document.createElement('div');
        avatar.classList.add('message-avatar');
        avatar.textContent = message.user.name.charAt(0).toUpperCase();
        messageInfo.appendChild(avatar);

        // 用户名
        const usernameSpan = document.createElement('span');
        usernameSpan.classList.add('message-username');
        usernameSpan.textContent = message.user.name;
        messageInfo.appendChild(usernameSpan);

        // 时间
        const timeSpan = document.createElement('span');
        timeSpan.classList.add('message-time');
        const date = new Date(message.timestamp);
        timeSpan.textContent = `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
        messageInfo.appendChild(timeSpan);

        messageDiv.appendChild(messageInfo);

        // 消息内容
        const contentDiv = document.createElement('div');
        contentDiv.classList.add('message-content');
        contentDiv.innerHTML = message.processed_content;
        messageDiv.appendChild(contentDiv);

        chatMessages.appendChild(messageDiv);

        // 重新渲染MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([contentDiv]);
        }
    }

    // 添加系统消息
    function addSystemMessage(text) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', 'system-message');
        messageDiv.style.textAlign = 'center';
        messageDiv.style.backgroundColor = 'rgba(74, 110, 169, 0.1)';
        messageDiv.style.color = '#4a6ea9';
        messageDiv.style.fontStyle = 'italic';
        messageDiv.style.maxWidth = '100%';
        messageDiv.textContent = text;
        chatMessages.appendChild(messageDiv);
    }

    // 滚动到最新消息
    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // 格式化文本
    function formatText(format) {
        const start = messageInput.selectionStart;
        const end = messageInput.selectionEnd;
        const selectedText = messageInput.value.substring(start, end);

        if (selectedText) {
            const replacement = format.replace('文本', selectedText).replace('公式', selectedText).replace('url', 'https://example.com');
            messageInput.value = messageInput.value.substring(0, start) + replacement + messageInput.value.substring(end);
            messageInput.selectionStart = start + replacement.length;
            messageInput.selectionEnd = start + replacement.length;
        } else {
            messageInput.value = messageInput.value.substring(0, start) + format + messageInput.value.substring(end);
            messageInput.selectionStart = start + format.indexOf('文本');
            messageInput.selectionEnd = start + format.indexOf('文本') + '文本'.length;
        }

        messageInput.focus();
    }

    // 事件监听器
    loginBtn.addEventListener('click', login);
    registerBtn.addEventListener('click', register);
    createRoomBtn.addEventListener('click', createRoom);
    leaveRoomBtn.addEventListener('click', leaveRoom);
    sendBtn.addEventListener('click', sendMessage);
    logoutBtn.addEventListener('click', logout);
    
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    closeBtn.addEventListener('click', () => {
        nameModal.style.display = 'none';
    });

    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === nameModal) {
            nameModal.style.display = 'none';
        }
    });

    // 暴露formatText函数给全局使用
    window.formatText = formatText;
    window.showLoginForm = showLoginForm;
    window.showRegisterForm = showRegisterForm;

    // 初始化
    init();
});
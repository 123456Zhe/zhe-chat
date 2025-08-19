from flask import Flask, render_template, request, jsonify, send_from_directory
from flask_socketio import SocketIO, emit, join_room, leave_room
from flask_cors import CORS
import os
import markdown
import datetime
from latex2mathml.converter import convert
from storage import (
    load_chat_rooms, save_chat_rooms,
    load_online_users, save_online_users,
    register_user, authenticate_user,
    load_sessions, save_sessions
)

app = Flask(__name__)
app.config['SECRET_KEY'] = 'secret!'  # 生产环境应该使用环境变量设置
app.config['STATIC_FOLDER'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../frontend')
CORS(app)

socketio = SocketIO(app, cors_allowed_origins="*")

# 从文件加载数据
chat_rooms = load_chat_rooms()
online_users = load_online_users()  # 当前在线用户
sessions = load_sessions()  # 用户会话数据

@app.route('/')
def index():
    return send_from_directory(app.config['STATIC_FOLDER'], 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory(app.config['STATIC_FOLDER'], filename)

@app.route('/api/rooms')
def get_rooms():
    return jsonify(list(chat_rooms.keys()))

@app.route('/api/create_room', methods=['POST'])
def create_room():
    room_name = request.json.get('room_name')
    if room_name and room_name not in chat_rooms:
        chat_rooms[room_name] = []
        save_chat_rooms(chat_rooms)
        return jsonify({'success': True, 'room_name': room_name})
    return jsonify({'success': False, 'message': 'Room already exists or invalid name'})

@socketio.on('connect')
def handle_connect():
    user_id = request.sid
    # 检查是否有有效的会话cookie
    session_id = request.cookies.get('session_id')
    authenticated = False
    username = f'User_{user_id[:5]}'
    user_data = {'id': user_id, 'name': username, 'room': None, 'authenticated': False}
    
    # 如果有会话ID且有效，则更新用户信息
    if session_id and session_id in sessions:
        session_data = sessions[session_id]
        username = session_data['username']
        user_data['name'] = username
        user_data['authenticated'] = True
        authenticated = True
    
    online_users[user_id] = user_data
    save_online_users(online_users)
    emit('user_connected', {'user': online_users[user_id]})

@socketio.on('check_session')
def handle_check_session(data):
    print(f"收到check_session请求: {data}")
    session_id = data.get('session_id') if data else None
    print(f"从数据中获取的session_id: {session_id}")
    
    # 如果没有提供session_id，尝试从cookie中获取
    if not session_id:
        session_id = request.cookies.get('session_id')
        print(f"从cookie中获取的session_id: {session_id}")
    
    user_id = request.sid
    print(f"用户ID: {user_id}")
    print(f"当前会话列表: {list(sessions.keys())}")
    
    if session_id and session_id in sessions:
        # 会话有效，恢复用户登录状态
        session_data = sessions[session_id]
        username = session_data['username']
        fixed_user_id = session_data['user_id']
        print(f"会话验证成功，用户名: {username}")
        
        # 更新socket.io会话ID对应的用户信息
        if user_id in online_users:
            online_users[user_id]['name'] = username
            online_users[user_id]['authenticated'] = True
            online_users[user_id]['user_id'] = fixed_user_id
            save_online_users(online_users)
            emit('session_checked', {'authenticated': True, 'username': username, 'user_id': fixed_user_id})
            print(f"用户 {username} 会话验证完成")
        else:
            print(f"用户 {user_id} 不在在线用户列表中")
            emit('session_checked', {'authenticated': False})
    else:
        print(f"会话验证失败，session_id: {session_id}")
        emit('session_checked', {'authenticated': False})

@socketio.on('disconnect')
def handle_disconnect():
    user_id = request.sid
    if user_id in online_users:
        user = online_users[user_id]
        if user['room'] and user['room'] in chat_rooms:
            leave_room(user['room'])
            emit('user_left', {'user': user}, room=user['room'])
        del online_users[user_id]
        save_online_users(online_users)

# 用户注册API
@app.route('/api/register', methods=['POST'])
def api_register():
    username = request.json.get('username')
    password = request.json.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': '用户名和密码不能为空'})
    
    success, message = register_user(username, password)
    return jsonify({'success': success, 'message': message})

# 用户登录API
@app.route('/api/login', methods=['POST'])
def api_login():
    username = request.json.get('username')
    password = request.json.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': '用户名和密码不能为空'})
    
    success, session_id, message, user_id = authenticate_user(username, password)
    if success:
        # 保存会话，包含用户名和固定用户ID
        sessions[session_id] = {'username': username, 'user_id': user_id}
        save_sessions(sessions)
        
        # 设置Cookie，过期时间为7天
        response = jsonify({'success': True, 'message': message, 'session_id': session_id, 'user_id': user_id})
        response.set_cookie('session_id', session_id, max_age=7*24*60*60, secure=False, httponly=True)
        return response
    
    return jsonify({'success': False, 'message': message})

# 用户登出API
@app.route('/api/logout', methods=['POST'])
def api_logout():
    session_id = request.cookies.get('session_id')
    if session_id and session_id in sessions:
        del sessions[session_id]
        save_sessions(sessions)
    response = jsonify({'success': True, 'message': '已成功登出'})
    response.set_cookie('session_id', '', expires=0)
    return response

# 检查会话状态API
@app.route('/api/check_session', methods=['GET'])
def check_session():
    session_id = request.cookies.get('session_id')
    if session_id and session_id in sessions:
        session_data = sessions[session_id]
        return jsonify({'authenticated': True, 'username': session_data['username'], 'user_id': session_data['user_id']})
    return jsonify({'authenticated': False}), 401

@socketio.on('join_room')
def handle_join_room(data):
    print(f"收到join_room请求: {data}")
    user_id = request.sid
    room_name = data.get('room_name')

    if not user_id in online_users:
        print(f"join_room失败: 用户不存在")
        emit('room_join_error', {
            'error': '用户不存在'
        })
        return

    if not room_name or room_name not in chat_rooms:
        print(f"join_room失败: 房间不存在或名称无效")
        emit('room_join_error', {
            'error': '房间不存在或名称无效'
        })
        return

    # 检查用户是否已认证
    if not online_users[user_id]['authenticated']:
        print(f"join_room失败: 用户未认证")
        emit('room_join_error', {
            'error': '请先登录后再加入房间'
        })
        return

    try:
        # 离开当前房间（如果有）
        current_room = online_users[user_id]['room']
        if current_room:
            leave_room(current_room)
            emit('user_left', {'user': online_users[user_id]}, room=current_room)
            print(f"用户 {user_id} 离开房间: {current_room}")

        # 加入新房间
        join_room(room_name)
        online_users[user_id]['room'] = room_name
        save_online_users(online_users)
        print(f"用户 {user_id} 加入房间: {room_name}")

        emit('room_joined', {
            'user': online_users[user_id], 
            'room': room_name, 
            'messages': chat_rooms[room_name]
        })
        emit('user_joined', {'user': online_users[user_id]}, room=room_name)
        print(f"已通知房间 {room_name} 有新用户加入")
    except Exception as e:
        print(f"加入房间时发生错误: {str(e)}")
        emit('room_join_error', {
            'error': f'加入房间失败: {str(e)}'
        })

@socketio.on('leave_room')
def handle_leave_room():
    user_id = request.sid
    if user_id in online_users:
        user = online_users[user_id]
        if user['room'] and user['room'] in chat_rooms:
            leave_room(user['room'])
            emit('user_left', {'user': user}, room=user['room'])
            online_users[user_id]['room'] = None
            save_online_users(online_users)
            emit('room_left', {'room': user['room']})

@socketio.on('send_message')
def handle_send_message(data):
    print(f"收到send_message请求: {data}")
    user_id = request.sid
    message = data.get('message')

    if not user_id in online_users:
        print(f"send_message失败: 用户不存在")
        emit('message_error', {
            'error': '用户不存在'
        })
        return

    if not online_users[user_id]['authenticated']:
        print(f"send_message失败: 用户未认证")
        emit('message_error', {
            'error': '请先登录后再发送消息'
        })
        return

    if not message:
        print(f"send_message失败: 消息为空")
        emit('message_error', {
            'error': '消息内容不能为空'
        })
        return

    try:
        user = online_users[user_id]
        room_name = user['room']

        if not room_name or room_name not in chat_rooms:
            print(f"send_message失败: 未加入任何房间或房间不存在")
            emit('message_error', {
                'error': '请先加入一个房间'
            })
            return

        # 处理Markdown和Latex
        processed_message = process_message(message)
        print(f"消息处理完成: {message}")

        # 保存消息
        message_data = {
            'user': user,
            'content': message,
            'processed_content': processed_message,
            'timestamp': datetime.datetime.now().timestamp()
        }
        chat_rooms[room_name].append(message_data)
        save_chat_rooms(chat_rooms)
        print(f"消息已保存到房间 {room_name}")

        # 发送消息到房间
        emit('new_message', message_data, room=room_name)
        print(f"消息已发送到房间 {room_name}: {message}")
    except Exception as e:
        print(f"发送消息时发生错误: {str(e)}")
        emit('message_error', {
            'error': f'发送消息失败: {str(e)}'
        })

def process_message(message):
    """处理消息中的Markdown和Latex"""
    print(f"开始处理消息: {message}")
    # 先处理Latex公式
    # 这里使用简单的正则表达式匹配，实际应用可能需要更复杂的处理
    import re
    latex_pattern = r'\$\$([^\$]+)\$\$|\$([^\$]+)\$'

    def replace_latex(match):
        if match.group(1):  # 块级公式 $$...$$
            latex = match.group(1)
            print(f"处理块级Latex公式: {latex}")
            mathml = convert(latex)
            return f'<div class="math-block">{mathml}</div>'
        else:  # 行内公式 $...$
            latex = match.group(2)
            print(f"处理行内Latex公式: {latex}")
            mathml = convert(latex)
            return f'<span class="math-inline">{mathml}</span>'

    message_with_math = re.sub(latex_pattern, replace_latex, message)
    print(f"Latex处理完成: {message_with_math}")

    # 处理Markdown
    html = markdown.markdown(message_with_math, extensions=[
        'markdown.extensions.extra',
        'markdown.extensions.codehilite',
        'markdown.extensions.tables'
    ])
    print(f"Markdown处理完成，生成HTML: {html}")

    return html

if __name__ == '__main__':
    # 确保前端目录存在
    os.makedirs('../frontend', exist_ok=True)
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)
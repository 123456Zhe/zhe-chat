import json
import os
import datetime
import hashlib
import uuid

data_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')

# 确保数据目录存在
def ensure_data_dir_exists():
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)

# 保存聊天房间数据
def save_chat_rooms(chat_rooms):
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'chat_rooms.json')
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            # 转换datetime对象为字符串
            serialized_rooms = {}
            for room_name, messages in chat_rooms.items():
                serialized_messages = []
                for msg in messages:
                    serialized_msg = msg.copy()
                    # 不需要序列化datetime，因为我们存储的是timestamp
                    serialized_messages.append(serialized_msg)
                serialized_rooms[room_name] = serialized_messages
            json.dump(serialized_rooms, f, ensure_ascii=False, indent=2)
        print(f"聊天房间数据已保存到 {file_path}")
        return True
    except Exception as e:
        print(f"保存聊天房间数据时出错: {str(e)}")
        return False

# 加载聊天房间数据
def load_chat_rooms():
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'chat_rooms.json')
    try:
        if not os.path.exists(file_path):
            print(f"聊天房间数据文件不存在: {file_path}")
            return {}
        with open(file_path, 'r', encoding='utf-8') as f:
            chat_rooms = json.load(f)
        print(f"聊天房间数据已从 {file_path} 加载")
        return chat_rooms
    except Exception as e:
        print(f"加载聊天房间数据时出错: {str(e)}")
        return {}

# 保存在线用户数据（会话状态）
def save_online_users(users):
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'online_users.json')
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(users, f, ensure_ascii=False, indent=2)
        print(f"在线用户数据已保存到 {file_path}")
        return True
    except Exception as e:
        print(f"保存在线用户数据时出错: {str(e)}")
        return False

# 加载在线用户数据
def load_online_users():
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'online_users.json')
    try:
        if not os.path.exists(file_path):
            print(f"在线用户数据文件不存在: {file_path}")
            return {}
        with open(file_path, 'r', encoding='utf-8') as f:
            users = json.load(f)
        print(f"在线用户数据已从 {file_path} 加载")
        return users
    except Exception as e:
        print(f"加载在线用户数据时出错: {str(e)}")
        return {}

# 保存认证用户数据（账号信息）
def save_auth_users(auth_users):
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'auth_users.json')
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(auth_users, f, ensure_ascii=False, indent=2)
        print(f"认证用户数据已保存到 {file_path}")
        return True
    except Exception as e:
        print(f"保存认证用户数据时出错: {str(e)}")
        return False

# 加载认证用户数据
def load_auth_users():
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'auth_users.json')
    try:
        if not os.path.exists(file_path):
            print(f"认证用户数据文件不存在: {file_path}")
            return {}
        with open(file_path, 'r', encoding='utf-8') as f:
            auth_users = json.load(f)
        print(f"认证用户数据已从 {file_path} 加载")
        return auth_users
    except Exception as e:
        print(f"加载认证用户数据时出错: {str(e)}")
        return {}

# 哈希密码
def hash_password(password):
    # 使用SHA-256哈希算法
    return hashlib.sha256(password.encode()).hexdigest()

# 验证密码
def verify_password(password, hashed_password):
    return hash_password(password) == hashed_password

# 注册用户
def register_user(username, password):
    auth_users = load_auth_users()
    if username in auth_users:
        return False, "用户名已存在"
    
    # 生成固定用户ID
    user_id = str(uuid.uuid4())
    auth_users[username] = {
        'user_id': user_id,  # 固定用户ID
        'password': hash_password(password),
        'created_at': datetime.datetime.now().timestamp()
    }
    
    return save_auth_users(auth_users), "注册成功"

# 验证用户登录
def authenticate_user(username, password):
    auth_users = load_auth_users()
    if username not in auth_users:
        return False, None, None, "用户不存在"
    
    user = auth_users[username]
    if not verify_password(password, user['password']):
        return False, None, None, "密码错误"
    
    # 生成会话ID
    session_id = str(uuid.uuid4())
    user_id = user['user_id']  # 获取固定用户ID
    return True, session_id, "登录成功", user_id

# 保存会话数据
def save_sessions(sessions):
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'sessions.json')
    try:
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(sessions, f, ensure_ascii=False, indent=2)
        print(f"会话数据已保存到 {file_path}")
        return True
    except Exception as e:
        print(f"保存会话数据时出错: {str(e)}")
        return False

# 加载会话数据
def load_sessions():
    ensure_data_dir_exists()
    file_path = os.path.join(data_dir, 'sessions.json')
    try:
        if not os.path.exists(file_path):
            print(f"会话数据文件不存在: {file_path}")
            return {}
        with open(file_path, 'r', encoding='utf-8') as f:
            sessions = json.load(f)
        print(f"会话数据已从 {file_path} 加载")
        return sessions
    except Exception as e:
        print(f"加载会话数据时出错: {str(e)}")
        return {}
from flask import Flask, render_template, request, jsonify
from datetime import datetime
import json
import os

app = Flask(__name__)

DATA_FILE = 'data/sessions.json'

def load_sessions():
    if not os.path.exists(DATA_FILE):
        return {}
    try:
        with open(DATA_FILE, 'r') as f:
            content = f.read().strip()
            if not content:
                return {}
            return json.loads(content)
    except Exception:
        return {}

def save_sessions(sessions):
    with open(DATA_FILE, 'w') as f:
        json.dump(sessions, f)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/sessions', methods=['GET', 'POST'])
def sessions():
    sessions = load_sessions()
    today = datetime.now().strftime('%Y-%m-%d')
    if request.method == 'POST':
        sessions.setdefault(today, []).append(request.json.get('type', 'focus'))
        save_sessions(sessions)
        return jsonify(success=True)
    else:
        return jsonify(sessions=sessions)

if __name__ == '__main__':
    os.makedirs('data', exist_ok=True)
    app.run(debug=True)
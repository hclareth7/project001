from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
from db import init_db
from routes.cases import cases_bp
from routes.settings import settings_bp
from scheduler import start_scheduler
import os

load_dotenv()

app = Flask(__name__)
CORS(app)

init_db(app)

app.register_blueprint(cases_bp, url_prefix="/api/cases")
app.register_blueprint(settings_bp, url_prefix="/api/settings")

start_scheduler(app)

if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", 5000))
    app.run(debug=True, port=port)

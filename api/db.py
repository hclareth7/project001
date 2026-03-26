from pymongo import MongoClient
from dotenv import load_dotenv
import os

load_dotenv()

client = None
db = None


def init_db(app):
    global client, db
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/sbr_synergy")
    client = MongoClient(mongo_uri)
    db_name = mongo_uri.split("/")[-1]
    db = client[db_name]
    app.db = db
    print(f"[DB] Connected to MongoDB: {db_name}")


def get_db():
    return db

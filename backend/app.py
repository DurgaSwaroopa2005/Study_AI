from services.gemini_service import generate_summary
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from services.firebase_service import db
import os

app = Flask(__name__)
CORS(app)
UPLOAD_FOLDER = "uploads"
ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route("/")
def home():
    return {"message": "StudyAI Backend Running"}

@app.route("/api/firebase-test")
def firebase_test():
    try:
        doc = {
            "name": "StudyAI Test",
            "status": "Connected",
            "created_by": "Flask"
        }

        db.collection("test").add(doc)

        return {
            "status": "success",
            "message": "Document added successfully!"
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }

@app.route("/api/upload", methods=["POST"])
def upload_file():

    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    if file and allowed_file(file.filename):

        filename = secure_filename(file.filename)

        filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)

        file.save(filepath)

        doc = {
            "file_name": filename,
            "file_path": filepath,
            "status": "Uploaded"
        }

        db.collection("documents").add(doc)

        return jsonify({
            "success": True,
            "message": "File uploaded successfully",
            "file_name": filename
        })

    return jsonify({"error": "Invalid file type"}), 400

@app.route("/api/summary", methods=["POST"])
def summary():

    data = request.get_json()

    text = data.get("text")

    if not text:
        return jsonify({"error": "No text provided"}), 400

    try:
        summary = generate_summary(text)

        return jsonify({
            "success": True,
            "summary": summary
        })

    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500

if __name__ == "__main__":
    app.run(debug=True)
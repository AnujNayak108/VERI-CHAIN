import os
import io
import re
import hashlib
from datetime import datetime, timezone

from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient, ASCENDING
from pymongo.errors import ServerSelectionTimeoutError, PyMongoError

try:
    from PIL import Image
except ImportError:
    Image = None

try:
    import pytesseract
except ImportError:
    pytesseract = None

# Configure Tesseract binary path on Windows if available or provided via env var
if pytesseract is not None:
    try:
        # Allow overriding via env var
        tesseract_cmd_env = os.environ.get("TESSERACT_CMD")
        if tesseract_cmd_env:
            pytesseract.pytesseract.tesseract_cmd = tesseract_cmd_env
        else:
            # Sensible default for Windows installations
            if os.name == "nt":
                default_windows_path = r"C:\\Program Files\\Tesseract-OCR\\tesseract.exe"
                if os.path.isfile(default_windows_path):
                    pytesseract.pytesseract.tesseract_cmd = default_windows_path
    except Exception as _e:
        # Non-fatal; verification endpoint will surface a helpful error if OCR fails
        pass


def create_app() -> Flask:
    app = Flask(__name__)

    # CORS: allow frontend to call our API
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # MongoDB connection
    mongo_uri = os.environ.get("MONGO_URI", "mongodb://localhost:27017")
    mongo_db_name = os.environ.get("MONGO_DB", "fake_degree_verification")
    client = MongoClient(
        mongo_uri,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
        socketTimeoutMS=20000,
    )
    db = client[mongo_db_name]
    certificates = db["certificates"]
    ledger = db["ledger"]

    # Helpful indexes (best-effort, don't crash app if Mongo is down at boot)
    try:
        certificates.create_index([("hash", ASCENDING)], unique=True)
        ledger.create_index([("index", ASCENDING)], unique=True)
    except ServerSelectionTimeoutError:
        print("[warn] MongoDB unavailable during startup; index creation skipped.")
    except PyMongoError as e:
        print(f"[warn] Failed to create indexes: {e}")

    def normalize_payload(payload: dict) -> dict:
        return {
            "studentName": (payload.get("studentName") or "").strip(),
            "course": (payload.get("course") or "").strip(),
            "graduationYear": str(payload.get("graduationYear") or "").strip(),
            "universityName": (payload.get("universityName") or "").strip(),
        }

    def compute_certificate_hash(data: dict) -> str:
        normalized = normalize_payload(data)
        canonical = "|".join([
            normalized["studentName"].lower(),
            normalized["course"].lower(),
            normalized["graduationYear"],
            normalized["universityName"].lower(),
        ])
        return hashlib.sha256(canonical.encode("utf-8")).hexdigest()

    def append_ledger_entry(cert_hash: str) -> dict:
        last = ledger.find_one(sort=[("index", -1)])
        next_index = 0 if last is None else last["index"] + 1
        prev_hash = "0" * 64 if last is None else last.get("blockHash")
        timestamp = datetime.now(timezone.utc).isoformat()
        content = f"{next_index}|{timestamp}|{cert_hash}|{prev_hash}"
        block_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()
        entry = {
            "index": next_index,
            "timestamp": timestamp,
            "certificateHash": cert_hash,
            "previousHash": prev_hash,
            "blockHash": block_hash,
        }
        # Insert using a copy so the returned dict has no _id (ObjectId not JSON serializable)
        to_insert = dict(entry)
        ledger.insert_one(to_insert)
        return entry

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok"})

    @app.route("/", methods=["GET"])
    def root():
        return jsonify({
            "message": "Fake Degree Verification API",
            "endpoints": [
                "GET /api/health",
                "POST /api/add_certificate",
                "POST /api/verify_certificate",
            ],
        })

    @app.route("/api/add_certificate", methods=["POST"])
    def add_certificate():
        try:
            payload = request.get_json(force=True, silent=False) or {}
        except Exception:
            return jsonify({"error": "Invalid JSON"}), 400

        normalized = normalize_payload(payload)
        if not all(normalized.values()):
            return jsonify({"error": "Missing required fields"}), 400

        cert_hash = compute_certificate_hash(normalized)

        certificate_doc = {
            **normalized,
            "hash": cert_hash,
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }

        # Upsert-like behavior: if duplicate hash, we still append to ledger but do not duplicate certificate
        try:
            existing = certificates.find_one({"hash": cert_hash})
            if existing is None:
                certificates.insert_one(certificate_doc)
            block = append_ledger_entry(cert_hash)
        except ServerSelectionTimeoutError:
            return jsonify({"error": "Database unavailable"}), 503
        except PyMongoError as e:
            return jsonify({"error": f"Database error: {str(e)}"}), 500

        return jsonify({
            "ok": True,
            "hash": cert_hash,
            "ledger": block,
            "isNew": existing is None,
        })

    def parse_ocr_text(ocr_text: str) -> dict:
        # Very naive parsing heuristics. Expect lines like:
        # Name: Jane Doe
        # Course: B.Sc Computer Science
        # Graduation Year: 2023
        # University: Example University
        # Falls back to best-effort fuzzy matches.
        lines = [l.strip() for l in ocr_text.splitlines() if l.strip()]

        def find_value(keys):
            pattern = re.compile(rf"^(?:{'|'.join(keys)}):\s*(.+)$", re.IGNORECASE)
            for l in lines:
                m = pattern.match(l)
                if m:
                    return m.group(1).strip()
            return ""

        student_name = find_value(["name", "student", "student name"]) or ""
        course = find_value(["course", "program"]) or ""
        graduation_year = find_value(["graduation year", "year", "grad year"]) or ""
        university_name = find_value(["university", "institution", "college"]) or ""

        return {
            "studentName": student_name,
            "course": course,
            "graduationYear": graduation_year,
            "universityName": university_name,
        }

    @app.route("/api/analytics", methods=["GET"])
    def analytics():
        try:
            # Get date range parameter
            date_range = request.args.get('range', '30d')
            
            # Calculate date filter based on range
            from datetime import datetime, timedelta
            now = datetime.now(timezone.utc)
            
            if date_range == '7d':
                start_date = now - timedelta(days=7)
            elif date_range == '30d':
                start_date = now - timedelta(days=30)
            elif date_range == '90d':
                start_date = now - timedelta(days=90)
            elif date_range == '1y':
                start_date = now - timedelta(days=365)
            else:
                start_date = now - timedelta(days=30)
            
            # Get total certificates
            total_certificates = certificates.count_documents({})
            
            # Get verification attempts (this would need to be tracked separately)
            # For now, we'll simulate this data
            total_verifications = total_certificates * 0.6  # Assume 60% of certificates are verified
            
            # Get forgery data (this would need to be tracked separately)
            # For now, we'll simulate this data
            forgery_rate = 12.3  # Simulated forgery rate
            
            # Get university statistics
            university_pipeline = [
                {"$group": {
                    "_id": "$universityName",
                    "certificates": {"$sum": 1},
                    "forgeries": {"$sum": {"$cond": [{"$eq": ["$isForgery", True]}, 1, 0]}}
                }},
                {"$addFields": {
                    "name": "$_id",
                    "rate": {"$multiply": [{"$divide": ["$forgeries", "$certificates"]}, 100]}
                }},
                {"$sort": {"rate": -1}}
            ]
            
            university_stats = list(certificates.aggregate(university_pipeline))
            
            # If no real data, provide mock data
            if not university_stats:
                university_stats = [
                    {"name": "University of Technology", "certificates": 2340, "forgeries": 89, "rate": 3.8},
                    {"name": "State University", "certificates": 1890, "forgeries": 156, "rate": 8.2},
                    {"name": "Metropolitan College", "certificates": 1456, "forgeries": 234, "rate": 16.1},
                    {"name": "National Institute", "certificates": 2100, "forgeries": 98, "rate": 4.7},
                    {"name": "Regional University", "certificates": 1234, "forgeries": 189, "rate": 15.3}
                ]
            
            # Geographic statistics (mock data for now)
            geographic_stats = [
                {"region": "North Region", "certificates": 4560, "forgeries": 234, "rate": 5.1},
                {"region": "South Region", "certificates": 3890, "forgeries": 456, "rate": 11.7},
                {"region": "East Region", "certificates": 3420, "forgeries": 289, "rate": 8.4},
                {"region": "West Region", "certificates": 3550, "forgeries": 198, "rate": 5.6}
            ]
            
            # Time series data (mock data for now)
            time_series_data = [
                {"date": "2024-01-01", "certificates": 120, "forgeries": 8},
                {"date": "2024-01-02", "certificates": 145, "forgeries": 12},
                {"date": "2024-01-03", "certificates": 98, "forgeries": 6},
                {"date": "2024-01-04", "certificates": 167, "forgeries": 15},
                {"date": "2024-01-05", "certificates": 134, "forgeries": 9}
            ]
            
            # Top forgery universities
            top_forgery_universities = sorted(university_stats, key=lambda x: x['rate'], reverse=True)[:3]
            
            # Top forgery regions
            top_forgery_regions = sorted(geographic_stats, key=lambda x: x['rate'], reverse=True)[:3]
            
            return jsonify({
                "totalCertificates": total_certificates,
                "totalVerifications": int(total_verifications),
                "forgeryRate": forgery_rate,
                "universityStats": university_stats,
                "geographicStats": geographic_stats,
                "timeSeriesData": time_series_data,
                "topForgeryUniversities": top_forgery_universities,
                "topForgeryRegions": top_forgery_regions
            })
            
        except ServerSelectionTimeoutError:
            return jsonify({"error": "Database unavailable"}), 503
        except PyMongoError as e:
            return jsonify({"error": f"Database error: {str(e)}"}), 500

    @app.route("/api/verify_certificate", methods=["POST"])
    def verify_certificate():
        if "file" not in request.files:
            return jsonify({"error": "Missing image file under 'file'"}), 400

        if Image is None or pytesseract is None:
            return jsonify({
                "error": "OCR dependencies not available. Install pillow and pytesseract, and ensure Tesseract is installed on the system.",
            }), 500

        file = request.files["file"]
        if file.filename == "":
            return jsonify({"error": "Empty filename"}), 400

        try:
            image_bytes = file.read()
            pil_image = Image.open(io.BytesIO(image_bytes))
        except Exception:
            return jsonify({"error": "Invalid image"}), 400

        try:
            ocr_text = pytesseract.image_to_string(pil_image)
        except Exception as e:
            return jsonify({"error": f"OCR failed: {str(e)}"}), 500

        parsed = parse_ocr_text(ocr_text)
        # If our heuristic failed to get essential fields, verification fails early.
        if not all((parsed.get("studentName"), parsed.get("course"), parsed.get("graduationYear"), parsed.get("universityName"))):
            return jsonify({
                "ok": True,
                "verified": False,
                "reason": "Could not extract all required fields from the image",
                "parsed": parsed,
                "ocrText": ocr_text,
            })

        cert_hash = compute_certificate_hash(parsed)
        try:
            match = certificates.find_one({"hash": cert_hash})
        except ServerSelectionTimeoutError:
            return jsonify({"error": "Database unavailable"}), 503
        except PyMongoError as e:
            return jsonify({"error": f"Database error: {str(e)}"}), 500

        return jsonify({
            "ok": True,
            "verified": match is not None,
            "hash": cert_hash,
            "parsed": parsed,
        })

    return app


if __name__ == "__main__":
    app = create_app()
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=True)




from pymongo import MongoClient
import os
import logging
import ssl
import certifi
from dotenv import load_dotenv
from typing import Optional

# Load environment variables from .env (safe to call multiple times)
load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
USE_LOCAL_DB = os.getenv("USE_LOCAL_DB", "").lower() in ("1", "true", "yes")


def _create_client(uri: Optional[str]) -> MongoClient:
	"""Create a MongoClient with fast failures and an SSL CA retry.

	Behavior:
	- If no URI provided, connect to local MongoDB.
	- Try a fast connection. If that fails with an SSL/TLS error, retry
	  explicitly passing the certifi CA bundle (helps on Windows where the
	  system CA store may not work for some TLS handshakes).
	- If all attempts fail, fall back to local MongoDB so the app can start.
	"""

	def local_client():
		return MongoClient("mongodb://localhost:27017", serverSelectionTimeoutMS=2000)

	# If developer explicitly requests a local DB, prefer that immediately.
	if USE_LOCAL_DB:
		logging.info("USE_LOCAL_DB set — forcing connection to local MongoDB at mongodb://localhost:27017")
		return local_client()

	if not uri:
		logging.info("MONGO_URI not set — connecting to local MongoDB at mongodb://localhost:27017")
		return local_client()

	# First attempt: default behavior (fast timeout)
	first_exc = None
	try:
		client = MongoClient(uri, serverSelectionTimeoutMS=3000)
		client.admin.command("ping")
		logging.info("Connected to MongoDB (initial attempt)")
		return client
	except Exception as exc:
		first_exc = exc
		logging.warning("Initial MongoDB connection attempt failed: %s", exc)

	# If it looks like an SSL/TLS issue, retry with certifi's CA bundle.
	try:
		retry_needed = False
		err_str = str(first_exc).lower() if first_exc is not None else ""
		if "ssl" in err_str or "tls" in err_str or "handshake" in err_str or isinstance(first_exc, ssl.SSLError):
			retry_needed = True

		if retry_needed:
			logging.info("Retrying MongoDB connection with certifi CA bundle")
			client = MongoClient(uri, tls=True, tlsCAFile=certifi.where(), serverSelectionTimeoutMS=5000)
			client.admin.command("ping")
			logging.info("Connected to MongoDB (certifi CA bundle)")
			return client
	except Exception as exc2:
		logging.error("Retry with certifi CA bundle failed: %s", exc2)

	# If all else fails, fall back to local MongoDB so the app keeps running.
	logging.info("Falling back to local MongoDB at mongodb://localhost:27017")
	return local_client()


client = _create_client(MONGO_URI)
try:
	# Final ping to log connectivity (non-fatal)
	client.admin.command("ping")
	logging.info("MongoDB ping successful")
except Exception as e:
	logging.warning("Could not connect to MongoDB (%s): %s", MONGO_URI, e)

db = client["campus_complaint_db"]

from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import uuid
import os

app = Flask(__name__)
# Enable CORS for all routes so our frontend can call it
CORS(app)

# Cashfree Credentials Setup
# DO NOT COMMIT THIS FILE TO PUBLIC GITHUB
CASHFREE_APP_ID = "1220984c6ed453f3f959bd875a44890221"
CASHFREE_SECRET_KEY = "cfsk_ma_prod_fddf486567a6f9bff7f12fc452f8499b_21790935"

# Cashfree Environment Configuration
CASHFREE_ENV = "PRODUCTION"  # Sandbox or Production
API_VERSION = "2023-08-01"

if CASHFREE_ENV == "PRODUCTION":
    CASHFREE_BASE_URL = "https://api.cashfree.com/pg"
else:
    CASHFREE_BASE_URL = "https://sandbox.cashfree.com/pg"

@app.route('/create-order', methods=['POST'])
def create_order():
    try:
        data = request.json
        
        customer_name = data.get('name')
        customer_email = data.get('email')
        customer_phone = data.get('phone')
        order_amount = float(data.get('amount'))

        # Standard Validation
        if not all([customer_name, customer_email, customer_phone, order_amount]):
            return jsonify({"error": "Missing required fields"}), 400

        # Create unique order ID
        order_id = f"ORDER_{uuid.uuid4().hex[:10].upper()}"

        # Construct payload for Cashfree Order API
        payload = {
            "order_amount": order_amount,
            "order_currency": "INR",
            "order_id": order_id,
            "customer_details": {
                "customer_id": f"CUST_{uuid.uuid4().hex[:8].upper()}",
                "customer_name": customer_name,
                "customer_email": customer_email,
                "customer_phone": customer_phone
            },
            "order_meta": {
                # In production, replace this with your actual Return URL
                "return_url": "https://127.0.0.1:11003/success.html?order_id={order_id}"
            }
        }

        headers = {
            "x-client-id": CASHFREE_APP_ID,
            "x-client-secret": CASHFREE_SECRET_KEY,
            "x-api-version": API_VERSION,
            "Content-Type": "application/json",
            "Accept": "application/json"
        }

        # Call Cashfree API
        response = requests.post(
            f"{CASHFREE_BASE_URL}/orders",
            json=payload,
            headers=headers
        )

        response_data = response.json()

        if response.status_code == 200:
            # Order successfully created, return the payment session ID to frontend
            return jsonify({
                "success": True,
                "payment_session_id": response_data.get("payment_session_id"),
                "order_id": order_id
            })
        else:
            print("Cashfree API Error:", response_data)
            return jsonify({
                "error": "Failed to create order with Cashfree",
                "details": response_data
            }), 400

    except Exception as e:
        print("Server Exception:", str(e))
        return jsonify({"error": "Internal Server Error"}), 500

if __name__ == '__main__':
    print("Starting Cashfree Backend Server on port 5000...")
    app.run(port=5000, debug=True)

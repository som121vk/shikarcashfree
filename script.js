document.addEventListener('DOMContentLoaded', () => {
    // ---- DOM Elements ----
    const form = document.getElementById('payment-form');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const amountInput = document.getElementById('amount');

    // Captcha Elements
    const canvas = document.getElementById('captcha-canvas');
    const ctx = canvas.getContext('2d');
    const refreshBtn = document.getElementById('refresh-captcha');
    const captchaInput = document.getElementById('captcha-input');
    const captchaError = document.getElementById('captcha-error');

    // Submit Button Config
    const submitBtn = document.getElementById('submit-btn');

    // ---- State ----
    let currentCaptchaText = '';
    const cashfree = Cashfree({
        mode: "production", // use "production" for real transactions
    });

    // ---- Captcha Generation ----
    function generateCaptcha() {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Background
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Generate Random String for Captcha (5 chars)
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
        currentCaptchaText = '';
        for (let i = 0; i < 5; i++) {
            currentCaptchaText += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        // Add Noise (Lines)
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
            ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
            ctx.strokeStyle = `rgba(${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 100}, 0.5)`;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Add Noise (Dots)
        for (let i = 0; i < 30; i++) {
            ctx.beginPath();
            ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() * 2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 100}, 0.5)`;
            ctx.fill();
        }

        // Draw Text
        ctx.font = 'bold 28px Outfit, sans-serif';
        ctx.fillStyle = '#1e293b'; /* Dark color for visibility */
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Slightly rotate text for extra security
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        const angle = (Math.random() - 0.5) * 0.2;
        ctx.rotate(angle);
        ctx.fillText(currentCaptchaText, 0, 0);
        ctx.restore();
    }

    // Initialize Captcha
    generateCaptcha();

    // Event Listeners for Captcha
    refreshBtn.addEventListener('click', (e) => {
        e.preventDefault();
        generateCaptcha();
        captchaInput.value = '';
        captchaInput.focus();
        captchaError.classList.remove('show');
    });

    captchaInput.addEventListener('input', () => {
        captchaError.classList.remove('show');
    });

    // ---- Form Submission & Cashfree Integration ----
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // 1. Validate Captcha
        if (captchaInput.value !== currentCaptchaText) {
            captchaError.classList.add('show');
            captchaInput.value = '';
            generateCaptcha(); // regenerate on failure
            return;
        }

        // 2. Set UI to Loading State
        submitBtn.classList.add('loading');

        // Extract values
        const userData = {
            name: nameInput.value,
            email: emailInput.value,
            phone: phoneInput.value,
            amount: parseFloat(amountInput.value)
        };

        try {
            // CALL BACKEND TO CREATE ORDER
            const response = await fetch('http://127.0.0.1:5000/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || "Failed to create order");
            }

            const paymentSessionId = data.payment_session_id;

            console.log("Got Payment Session ID from backend:", paymentSessionId);
            console.log("Redirecting to Cashfree checkout in production mode...");

            // 3. Setup Checkout Options
            let checkoutOptions = {
                paymentSessionId: paymentSessionId,
                redirectTarget: "_self" // Redirects on the same tab
            };

            // 4. Trigger Cashfree Redirect
            localStorage.setItem('paymentDetails', JSON.stringify(userData));
            await cashfree.checkout(checkoutOptions);

        } catch (error) {
            console.error("Payment initialization failed:", error);
            alert("Failed to initialize payment. Please check console for details or contact support.");
            submitBtn.classList.remove('loading');
            generateCaptcha();
        }
    });

    // Real-time validation for Amount (prevent negative numbers)
    amountInput.addEventListener('input', function () {
        if (this.value < 0) this.value = 0;
    });
});

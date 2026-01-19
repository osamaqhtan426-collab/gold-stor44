// --- 1. متغيرات النظام الأساسية ---
let currentGoldPrice = 285.50; 
const API_URL = "http://localhost:3000";

// --- 2. نظام الدخول الموحد ---
async function login() {
    const usernameElem = document.getElementById('username');
    const passwordElem = document.getElementById('password');

    if (usernameElem && passwordElem) {
        const username = usernameElem.value;
        const password = passwordElem.value;

        try {
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok) {
                // إخفاء واجهة الدخول وإظهار المتجر
                document.getElementById('login-section').style.display = 'none';
                document.getElementById('store-section').style.display = 'block';
                
                // تنبيه: السيرفر يرسل username بصيغة lowercase
                document.getElementById('welcome-msg').innerText = `مرحباً بك يا ${data.username}`;
                
                // حفظ الجلسة
                localStorage.setItem('currentUser', JSON.stringify({ 
                    username: data.username, 
                    role: data.role 
                }));
                
                calculateTotal(); 
            } else {
                alert(data.message);
            }
        } catch (error) {
            alert("❌ السيرفر غير متصل، تأكد من تشغيل node server.js");
        }
    } else {
        alert("يرجى إدخال البيانات كاملة");
    }
}

// --- 3. تحديث السعر المباشر ---
// نقوم بجلب السعر المحدث من الإعدادات كل فترة
setInterval(async () => {
    // محاكاة تغيير طفيف
    let change = (Math.random() - 0.5) * 0.2;
    currentGoldPrice += change;
    
    const liveRateElem = document.getElementById('live-rate');
    if(liveRateElem) {
        liveRateElem.innerText = currentGoldPrice.toFixed(2);
        calculateTotal(); 
    }
}, 3000);

// --- 4. حاسبة السبايك الذكية ---
function calculateTotal() {
    const weightElem = document.getElementById('gold-weight');
    const quantElem = document.getElementById('quantity');
    const totalElem = document.getElementById('total-price');

    if (!weightElem || !quantElem || !totalElem) return;

    const weight = parseFloat(weightElem.value) || 0;
    const quantity = parseInt(quantElem.value) || 0;
    
    // المعادلة: (الوزن × سعر الجرام الحالي) × الكمية
    let total = (weight * currentGoldPrice) * quantity;
    
    totalElem.innerText = total.toLocaleString('ar-SA', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// --- 5. وظيفة إرسال الطلب للسيرفر ---
async function submitOrder() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) return alert("سجل دخولك أولاً");

    const weight = document.getElementById('gold-weight').value;
    const quantity = document.getElementById('quantity').value;
    const totalPrice = (weight * currentGoldPrice) * quantity;

    if (quantity <= 0 || weight <= 0) return alert("حدد الوزن والكمية أولاً");

    try {
        const response = await fetch(`${API_URL}/api/checkout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customer: user.username, // تم التعديل ليطابق الحقل في السيرفر
                items: [{ name: `سبيكة وزن ${weight} جرام`, price: totalPrice }],
                currency: 'SAR'
            })
        });

        if (response.ok) {
            alert("✅ تم إرسال طلب السبيكة وحفظه بنجاح");
        }
    } catch (err) {
        alert("❌ فشل تسجيل الطلب");
    }
}
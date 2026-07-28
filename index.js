const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const express = require('express');

// ================= ================= =================
// 🌐 0. خادم Express لإبقاء السيرفر نشطاً فتح الـ Port على Render
// ================= ================= =================
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Dr Samman Heisenberg WhatsApp Bot is Running Successfully!');
});

app.listen(PORT, () => {
    console.log(`🌐 Server is listening on port ${PORT}`);
});

// ================= ================= =================
// ⚙️ 1. إعدادات البيانات والأسعار
// ================= ================= =================
const CONFIG = {
    INSTAPAY_LINK: "https://ipn.eg/S/ahmedelsmanic/instapay/7SKTbf",
    WALLET_NUMBER: "01153105120",
    PRICES: {
        PHARMA: "120 ج للحصة الواحدة",
        ENGINEERING: "70 ج للحصة الواحدة"
    },
    REPLY_DELAY_MS: 1000
};

// ================= ================= =================
// 📝 2. نصوص الرسائل الموحدة
// ================= ================= =================
const MESSAGES = {
    WELCOME: 
        `**أهلاً بك في Dr Samman Heisenberg Academy 🧪**\n` +
        `يرجى اختيار الكلية لتوجيهك بشكل صحيح:\n\n` +
        `1️⃣ - جامعة سوهاج الحكومية (كلية الصيدلة) 🏛️\n` +
        `2️⃣ - جامعة سوهاج الأهلية (كلية الصيدلة) 🏛️\n` +
        `3️⃣ - كلية الهندسة - جامعة سوهاج ⚙️\n` +
        `4️⃣ - كلية الطب البيطري / العلوم / الزراعة 🔬\n\n` +
        `👉 *أرسل فقط رقم الخيار (مثال: أرسل 1)*`,

    PAYMENT_FOOTER: (price) => 
        `\n\n💰 **السعر:** ${price}\n\n` +
        `💳 **طرق الدفع والاشتراك:**\n` +
        `⚡ **InstaPay (الأسرع والأسهل):**\n${CONFIG.INSTAPAY_LINK}\n\n` +
        `📲 **المحافظ الإلكترونية (فودافون / أورنج / اتصالات كاش):**\n` +
        `رقم التحويل: \`${CONFIG.WALLET_NUMBER}\`\n\n` +
        `📩 **لتأكيد الحجز:** أرسل سكرين شوت من إيصال التحويل + اسمك، وهيرد عليك د/ سمّان في أقرب وقت. ✨`,

    UPCOMING_FOOTER: 
        `\n\n📩 **للحجز والاستفسار:** أرسل رسالتك هنا وهيرد عليك د/ سمّان في أقرب وقت للتفاصيل. ✨`,

    HANDOFF_SAMMAN: `👨‍💻 تم تحويل طلبك، وهيرد عليك د/ سمّان في أقرب وقت. ✨`
};

const userSessions = {};

const replyWithDelay = async (msg, text) => {
    await new Promise(resolve => setTimeout(resolve, CONFIG.REPLY_DELAY_MS));
    await msg.reply(text);
};

// ================= ================= =================
// 🤖 3. تشغيل كائن الـ WhatsApp Client
// ================= ================= =================
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
        ]
    }
});

client.on('qr', (qr) => {
    console.log('\n--- امسح الـ QR Code التالي من الواتساب: ---\n');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('\n✅ أكاديمية Dr Samman Heisenberg جاهزة لاستقبال الطلاب بنجاح!\n');
});

// ================= ================= =================
// 💬 4. معالجة الرسائل القادمة
// ================= ================= =================
client.on('message', async msg => {
    try {
        const from = msg.from;
        const text = msg.body.trim().toLowerCase();

        if (['إلغاء', 'اعادة', 'إعادة', 'الرئيسية', '0', 'reset', 'start'].includes(text)) {
            delete userSessions[from];
            await replyWithDelay(msg, "تمت العودة للقائمة الرئيسية. أرسل 'السلام عليكم' للبدء من جديد.");
            return;
        }

        const greetings = ['سلام', 'السلام عليكم', 'مرحبا', 'أهلا', 'أهلاً', 'hi', 'hello', 'مساء الخير', 'صباح الخير'];
        if (!userSessions[from] || greetings.includes(text)) {
            userSessions[from] = { step: 'LEVEL_1' };
            await replyWithDelay(msg, MESSAGES.WELCOME);
            return;
        }

        const session = userSessions[from];

        if (session.step === 'LEVEL_1') {
            if (text === '1' || text === '2') {
                session.college = text === '1' ? 'صيدلة حكومي' : 'صيدلة أهلية';
                session.step = 'LEVEL_2_PHARMA';

                await replyWithDelay(msg, 
                    `**أهلاً بك يا دكتور! 💊**\n` +
                    `يرجى اختيار السنة الدراسية والبرنامج:\n\n` +
                    `1️⃣ - الفرقة الأولى (PharmD General - عام) 📚\n` +
                    `2️⃣ - الفرقة الأولى (PharmD Clinical - إكلينيكي) 🩺\n` +
                    `3️⃣ - الفرقة الثانية (PharmD General - عام) 📚\n` +
                    `4️⃣ - الفرقة الثانية (PharmD Clinical - إكلينيكي) 🩺`
                );
            } 
            else if (text === '3') {
                session.college = 'هندسة سوهاج';
                await replyWithDelay(msg, 
                    `**أهلاً بك يا باشمهندس! ⚙️**\n` +
                    `مقرر الكيمياء الهندسية (إعدادي هندسة / السمر كورس):\n` +
                    `📝 شرح متكامل للمنهج والمسائل وسكاشن العملي.\n` +
                    `🎯 المراجعات النهائية وحل امتحانات السنوات السابقة.` +
                    MESSAGES.PAYMENT_FOOTER(CONFIG.PRICES.ENGINEERING)
                );
                delete userSessions[from];
            }
            else if (text === '4') {
                session.college = 'بيطري / علوم / زراعة';
                await replyWithDelay(msg, 
                    `**أهلاً بك يا دكتور! 🔬**\n` +
                    `يرجى إرسال **[اسم الكلية + السنة الدراسية + المادة المطلوب الاستفسار عنها]**، وهيرد عليك د/ سمّان في أقرب وقت للتفاصيل. 👨‍💻✨`
                );
                delete userSessions[from];
            }
            else {
                await replyWithDelay(msg, "⚠️ اختيار غير صحيح، يرجى إرسال رقم الخيار من 1 إلى 4.");
            }
            return;
        }

        if (session.step === 'LEVEL_2_PHARMA') {
            if (text === '1' || text === '2') {
                session.year = 'الفرقة الأولى';
                session.program = text === '1' ? 'عام' : 'إكلينيكي';
                session.step = 'LEVEL_3_COURSES_YEAR1';

                await replyWithDelay(msg, 
                    `**المواد المتاحة للفرقة الأولى (شاملة الترمين والسمر كورس):** 🎓\n\n` +
                    `1️⃣ - كيمياء عضوية 1 (Organic Chemistry 1) 🧪\n` +
                    `2️⃣ - كيمياء عضوية 2 (Organic Chemistry 2) 🧪\n` +
                    `3️⃣ - بيولوجيا الخلية (Cell Biology / سيل بايو) 🔬\n` +
                    `4️⃣ - كيمياء تحليلية 1 (Analytical Chemistry 1) ⏳\n` +
                    `5️⃣ - كيمياء تحليلية 2 (Analytical Chemistry 2) ⏳\n` +
                    `6️⃣ - صيدلانيات 1 (Pharmaceutics 1 / سيوتكس) ⏳\n` +
                    `7️⃣ - صيدلانيات 2 (Pharmaceutics 2 / سيوتكس) ⏳\n` +
                    `8️⃣ - التواصل مع د/ سمّان 👨‍💻`
                );
            } 
            else if (text === '3' || text === '4') {
                session.year = 'الفرقة الثانية';
                session.program = text === '3' ? 'عام' : 'إكلينيكي';
                session.step = 'LEVEL_3_COURSES_YEAR2';

                await replyWithDelay(msg, 
                    `**المواد المتاحة للفرقة الثانية:** 🎓\n\n` +
                    `1️⃣ - كيمياء عضوية 3 (Organic Chemistry 3) ⏳\n` +
                    `2️⃣ - الكيمياء الحيوية 1 (Biochemistry 1 / بايو 1) ⏳\n` +
                    `3️⃣ - الكيمياء الحيوية 2 (Biochemistry 2 / بايو 2) ⏳\n` +
                    `4️⃣ - التواصل مع د/ سمّان 👨‍💻`
                );
            }
            else {
                await replyWithDelay(msg, "⚠️ يرجى اختيار رقم مناسب من 1 إلى 4.");
            }
            return;
        }

        if (session.step === 'LEVEL_3_COURSES_YEAR1' || session.step === 'LEVEL_3_COURSES_YEAR2') {
            
            if (text === 'سمان' || text === 'دكتور سمان' || text === 'د/ سمان' || 
               (session.step === 'LEVEL_3_COURSES_YEAR1' && text === '8') || 
               (session.step === 'LEVEL_3_COURSES_YEAR2' && text === '4')) {
                await replyWithDelay(msg, MESSAGES.HANDOFF_SAMMAN);
                delete userSessions[from];
                return;
            }

            let courseName = "";
            let isUpcoming = false;

            if (session.step === 'LEVEL_3_COURSES_YEAR1') {
                switch(text) {
                    case '1': courseName = "كيمياء عضوية 1"; break;
                    case '2': courseName = "كيمياء عضوية 2"; break;
                    case '3': courseName = "بيولوجيا الخلية (سيل بايو)"; break;
                    case '4': courseName = "كيمياء تحليلية 1"; isUpcoming = true; break;
                    case '5': courseName = "كيمياء تحليلية 2"; isUpcoming = true; break;
                    case '6': courseName = "صيدلانيات 1 (سيوتكس)"; isUpcoming = true; break;
                    case '7': courseName = "صيدلانيات 2 (سيوتكس)"; isUpcoming = true; break;
                }
            } 
            else if (session.step === 'LEVEL_3_COURSES_YEAR2') {
                switch(text) {
                    case '1': courseName = "كيمياء عضوية 3"; isUpcoming = true; break;
                    case '2': courseName = "الكيمياء الحيوية 1 (بايو 1)"; isUpcoming = true; break;
                    case '3': courseName = "الكيمياء الحيوية 2 (بايو 2)"; isUpcoming = true; break;
                }
            }

            if (courseName !== "") {
                let response = "";

                if (isUpcoming) {
                    response = 
                        `🎯 **تفاصيل مقرر (${courseName}):**\n` +
                        `📌 **ملاحظة هامّة:** شرح هذا المقرر سيكون متاحاً مع بداية العام الدراسي الجديد ⏳\n` +
                        `📖 **التغطية:** شرح شامل ومبسط للمنهج + وسكاشن العملي + المراجعات النهائية وحل الشيتات والامتحانات. ✨` +
                        MESSAGES.UPCOMING_FOOTER;
                } else {
                    response = 
                        `🎯 **تفاصيل مقرر (${courseName}):**\n` +
                        `📖 **التغطية:** شرح شامل ومبسط للمنهج + وسكاشن العملي + المراجعات النهائية وحل الشيتات والامتحانات. ✨` +
                        MESSAGES.PAYMENT_FOOTER(CONFIG.PRICES.PHARMA);
                }

                await replyWithDelay(msg, response);
                delete userSessions[from];
            } else {
                await replyWithDelay(msg, "⚠️ يرجى اختيار رقم المادة الصحيح من القائمة أعلاه.");
            }
        }
    } catch (error) {
        console.error("حدث خطأ أثناء معالجة الرسالة:", error);
    }
});

client.initialize();
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const { answerAskHisaab } = require('../services/askHisaab');
const { findMentionedCustomerName } = require('../services/voiceCustomerNames');
const { findCustomerMatches } = require('../services/customerMatching');
const PromiseModel = require('../models/Promise');

const router = express.Router();

// Twilio সেফ-ইনিশিয়ালাইজেশন
let twilioClient = null;
try {
  const twilio = require('twilio');
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || '').trim();

  if (accountSid && authToken && !accountSid.includes('your_twilio')) {
    twilioClient = twilio(accountSid, authToken);
    console.log('✅ Twilio WhatsApp Service Initialized successfully.');
  }
} catch (e) {
  console.warn('⚠️ Twilio credentials not set. Running in Local Console Mode.');
}

// কাস্টমারের হোয়াটসঅ্যাপে মেসেজ পাঠানোর হেল্পার
async function dispatchWhatsAppDirect({ phone, customerName, amount, shopName = 'Hisaab Kitaab Store', customerId = '' }) {
  let cleanPhone = String(phone || '').replace(/[^0-9]/g, '');
  if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
  if (!cleanPhone.startsWith('91') && cleanPhone.length > 10) cleanPhone = `91${cleanPhone.slice(-10)}`;
  if (!cleanPhone) cleanPhone = '918777650434';

  const clientHost = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=upi://pay?pa=anweshasaha5678@oksbi%26pn=${encodeURIComponent(shopName)}%26am=${amount}%26cu=INR`;
  const payUrl = `${clientHost}/?pay=true&customerId=${customerId}&amount=${amount}`;

  const messageText = 
`নমস্কার ${customerName || 'Customer'},
${shopName}-এ আপনার বকেয়া বাকি: ₹${amount}।

📸 দোকানের UPI QR কোড স্ক্যান করে পেমেন্ট করুন:
${qrUrl}

⚡ সরাসরি অনলাইনে পরিশোধ করতে ট্যাপ করুন:
${payUrl}

ধন্যবাদ,
${shopName}`;

  if (!twilioClient) {
    console.log('\n======================================================');
    console.log(`📱 [BACKGROUND WHATSAPP AUTO-DISPATCH]`);
    console.log(`To Customer Phone: +${cleanPhone}`);
    console.log(messageText);
    console.log('======================================================\n');
    return { success: true, mode: 'console', deliveredTo: cleanPhone };
  }

  try {
    const twilioFrom = process.env.TWILIO_WHATSAPP_NUMBER || '+14155238886';
    const response = await twilioClient.messages.create({
      from: `whatsapp:${twilioFrom}`,
      to: `whatsapp:+${cleanPhone}`,
      body: messageText
    });

    return { success: true, sid: response.sid, deliveredTo: cleanPhone };
  } catch (error) {
    console.error('❌ Twilio dispatch error:', error.message);
    return { success: false, error: error.message };
  }
}

function getGenAI() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  try {
    return new GoogleGenerativeAI(apiKey);
  } catch (err) {
    console.error('GenAI Init Error:', err.message);
    return null;
  }
}

function getGeminiModel() {
  const configured = (process.env.GEMINI_MODEL || '').trim();
  return (configured && configured !== 'gemini-2.5-flash') ? configured : 'gemini-1.5-flash';
}

function escapeRegex(text) {
  return String(text || '').replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

function convertIndicNumerals(str) {
  const map = {
    '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9',
    '०':'0','१':'1','२':'2','३':'3','४':'4','५':'5','६':'6','७':'7','८':'8','९':'9'
  };
  return String(str || '').replace(/[০-৯०-९]/g, (c) => map[c] || c);
}

function parseWordAmounts(rawText) {
  const text = convertIndicNumerals(rawText || '').toLowerCase();
  const wordsMap = [
    { words: ['হাজার', 'हज़ार', 'thousand', 'one thousand', 'hajar'], val: 1000 },
    { words: ['নয়শো', 'नौ सौ', 'nine hundred'], val: 900 },
    { words: ['আটশো', 'आठ सौ', 'eight hundred'], val: 800 },
    { words: ['সাতশো', 'सात सौ', 'seven hundred'], val: 700 },
    { words: ['ছশো', 'छह सौ', 'six hundred'], val: 600 },
    { words: ['পাঁচশো', 'पांच सौ', 'five hundred', 'panchsho'], val: 500 },
    { words: ['চারশো', 'चार सौ', 'four hundred'], val: 400 },
    { words: ['তিনশো', 'तीन सौ', 'three hundred'], val: 300 },
    { words: ['আড়াইশো', 'ढाई सौ', 'dhai sau'], val: 250 },
    { words: ['দুশো', 'दो सौ', 'two hundred', 'dusho'], val: 200 },
    { words: ['দেড়শো', 'डेढ़ सौ', 'dedh sau'], val: 150 },
    { words: ['একশো', 'एक सौ', 'one hundred', 'hundred', 'eksho'], val: 100 },
    { words: ['পঞ্চাশ', 'पचास', 'fifty'], val: 50 }
  ];

  for (const item of wordsMap) {
    for (const w of item.words) {
      if (text.includes(w)) return item.val;
    }
  }
  return null;
}

function extractAnyNumber(rawText) {
  const text = convertIndicNumerals(rawText || '').toLowerCase();
  const numMatch = text.match(/(?:₹|rs\.?|taka|টাকা|रुपये?)?\s*(\d+(?:[.,]\d+)?)/i);
  if (numMatch) return parseFloat(numMatch[1].replace(',', '.'));
  return parseWordAmounts(text);
}

// ১. সেন্ট্রাল ভয়েস রাউট (Shop Memory ও ভয়েস এন্ট্রি)
router.post('/parse-voice', async (req, res) => {
  try {
    const { text, audioBase64, mimeType, currentType = 'GIVE', customerName = '' } = req.body || {};
    let spokenText = String(text || '').trim();
    let rawAudio = typeof audioBase64 === 'string' ? audioBase64.trim() : '';

    let cleanAudio = rawAudio;
    if (cleanAudio.includes(',')) cleanAudio = cleanAudio.split(',')[1];
    cleanAudio = cleanAudio.replace(/\s+/g, '');

    // চেক: মুখে কোনো কথাই না বললে কোনো ভূতুড়ে ডেটা যাবে না
    if (!spokenText && cleanAudio.length <= 50) {
      return res.status(200).json({
        success: false,
        amount: 0,
        type: currentType,
        note: '',
        transcript: '',
        customer: null,
        parsed: null,
        parsedData: { customerName: '', transactions: [] },
        candidates: []
      });
    }

    const ownerFilter = req.accountId ? { ownerId: req.accountId } : (req.user?._id ? { ownerId: req.user._id } : {});
    const allCustomers = await Customer.find(ownerFilter).select('name phone balance');
    const existingCustomerNames = allCustomers.map(c => c.name).filter(Boolean).slice(0, 50).join(', ');

    let detectedAmount = null;
    let detectedType = currentType;
    let detectedCustomer = customerName ? customerName.trim() : null;
    let detectedNote = '';
    let transcriptText = spokenText;

    const genAI = getGenAI();

    // ক. Gemini Speech-to-Text
    if (genAI && (cleanAudio.length > 50 || spokenText)) {
      try {
        const model = genAI.getGenerativeModel({ model: getGeminiModel() });
        const prompt = `You are an AI ledger assistant for an Indian retail grocery shop.
Transcribe and extract transaction details.
Existing Customers: [${existingCustomerNames || 'None'}].
Input text if any: "${spokenText}"

Extract:
1. customerName: Name if spoken, or null
2. amount: Transaction amount as a pure number, or null if no money/number was mentioned.
3. type: "GAVE" for credit/udhaar/took/baki, "GOT" for payment/paid/jama/dilo.
4. note: items or note.
5. transcript: exact words.

Return JSON only:
{"customerName": null, "amount": null, "type": "GAVE", "note": "", "transcript": ""}`;

        const parts = [{ text: prompt }];

        if (cleanAudio.length > 50) {
          let cleanMime = 'audio/webm';
          if (mimeType && mimeType.includes('wav')) cleanMime = 'audio/wav';
          else if (mimeType && mimeType.includes('mp4')) cleanMime = 'audio/mp4';
          else if (mimeType && mimeType.includes('ogg')) cleanMime = 'audio/ogg';

          parts.push({
            inlineData: {
              mimeType: cleanMime,
              data: cleanAudio
            }
          });
        }

        const result = await model.generateContent(parts);
        const resText = result.response.text().trim();
        const jsonMatch = resText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const aiJson = JSON.parse(jsonMatch[0]);
          detectedAmount = Number(aiJson.amount) || null;
          if (aiJson.customerName && aiJson.customerName !== 'null' && !detectedCustomer) {
            detectedCustomer = aiJson.customerName.trim();
          }
          const rawType = String(aiJson.type || '').toUpperCase();
          if (['GAVE', 'GIVE'].includes(rawType)) detectedType = 'GIVE';
          if (['GOT', 'RECEIVE', 'PAYMENT'].includes(rawType)) detectedType = 'RECEIVE';
          detectedNote = aiJson.note && aiJson.note !== 'null' ? aiJson.note : '';
          transcriptText = aiJson.transcript || transcriptText;
        }
      } catch (geminiErr) {
        console.warn('⚠️ Gemini Audio API fallback active:', geminiErr.message);
      }
    }

    // খ. লোকাল টেক্সট এক্সট্রাকশন
    if (!detectedAmount && transcriptText) {
      detectedAmount = extractAnyNumber(transcriptText);
    }

    if (transcriptText) {
      const lower = transcriptText.toLowerCase();
      if (/(paid|got|received|payment|jama|joma|জমা|শোধ|দিল|दिए|दिया|मिला)/i.test(lower)) {
        detectedType = 'RECEIVE';
      } else if (/(udhaar|borrow|credit|took|বাকি|ধার|উধার|নিল|लिया)/i.test(lower)) {
        detectedType = 'GIVE';
      }

      if (!detectedCustomer && typeof findMentionedCustomerName === 'function') {
        detectedCustomer = findMentionedCustomerName(transcriptText, allCustomers);
      }
    }

    // যদি কোনো টাকার উল্লেখ না থাকে তবে শূন্য (0) থাকবে
    const finalAmount = (detectedAmount && detectedAmount > 0) ? detectedAmount : 0;
    const finalCustName = detectedCustomer || (customerName ? customerName.trim() : '');

    // যদি কোনো টাকা বা নাম কিছুই না পাওয়া যায়
    if (finalAmount <= 0 && !finalCustName) {
      return res.status(200).json({
        success: false,
        amount: 0,
        type: detectedType,
        note: '',
        transcript: transcriptText,
        customer: null,
        parsed: null,
        parsedData: { customerName: '', transactions: [] },
        candidates: []
      });
    }

    const candidates = finalCustName ? findCustomerMatches(allCustomers, finalCustName, '') : [];

    const tx = {
      amount: finalAmount,
      type: detectedType,
      note: detectedNote || transcriptText || (detectedType === 'RECEIVE' ? 'Payment' : 'Udhaar')
    };

    let matchedCustomerDoc = null;
    if (detectedCustomer) {
      matchedCustomerDoc = await Customer.findOne({
        ...ownerFilter,
        name: { $regex: new RegExp(`^${escapeRegex(detectedCustomer)}$`, 'i') }
      });
    }

    return res.status(200).json({
      success: true,
      amount: finalAmount,
      type: detectedType,
      note: tx.note,
      transcript: transcriptText || (finalAmount > 0 ? `${finalAmount}` : ''),
      customer: matchedCustomerDoc ? {
        _id: matchedCustomerDoc._id,
        name: matchedCustomerDoc.name,
        phone: matchedCustomerDoc.phone || '',
        balance: Number(matchedCustomerDoc.balance) || 0
      } : (finalCustName ? { name: finalCustName, phone: '', balance: 0 } : null),
      parsed: {
        customerName: matchedCustomerDoc?.name || finalCustName || 'Customer',
        amount: finalAmount,
        type: detectedType === 'RECEIVE' ? 'GOT' : 'GAVE',
        description: tx.note
      },
      parsedData: {
        customerName: matchedCustomerDoc?.name || finalCustName || 'Customer',
        transactions: finalAmount > 0 ? [tx] : []
      },
      candidates
    });

  } catch (error) {
    console.error('Voice Parsing Error caught safely:', error.message);
    return res.status(200).json({
      success: false,
      amount: 0,
      type: 'GIVE',
      note: '',
      transcript: '',
      parsed: null,
      parsedData: { customerName: '', transactions: [] }
    });
  }
});

// ২. Shop Memory ও ভয়েস কনফার্মেশন সেভ
router.post('/confirm-voice', async (req, res) => {
  const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
  const transactions = Array.isArray(req.body?.transactions) ? req.body.transactions : [];
  const promises = Array.isArray(req.body?.promises) ? req.body.promises : [];
  const resolvedCustomerId = typeof req.body?.customerId === 'string' ? req.body.customerId.trim() : '';
  const createSeparate = req.body?.createSeparate === true;

  if (!customerName || (!transactions.length && !promises.length)) {
    return res.status(400).json({ error: 'Customer name and at least one transaction or promise are required.' });
  }

  try {
    const ownerId = req.accountId || req.user?._id;
    if (!ownerId) return res.status(401).json({ error: 'Authentication required.' });
    let customer = null;

    if (resolvedCustomerId) {
      if (!mongoose.Types.ObjectId.isValid(resolvedCustomerId)) {
        return res.status(400).json({ error: 'customerId must be a valid customer ID.' });
      }
      customer = await Customer.findOne({ _id: resolvedCustomerId, ownerId });
      if (!customer) return res.status(404).json({ error: 'Resolved customer not found.' });
    } else if (createSeparate) {
      customer = new Customer({ ownerId, name: customerName, phone: String(req.body?.phone || '').trim(), balance: 0 });
      await customer.save();
    } else {
      return res.status(409).json({
        error: 'Customer identity must be explicitly resolved.',
        code: 'CUSTOMER_RESOLUTION_REQUIRED',
        candidates: findCustomerMatches(await Customer.find({ ownerId }).select('_id name phone'), customerName, '')
      });
    }

    let netChange = 0;
    for (const tx of transactions) {
      const amount = Number(tx.amount) || 0;
      if (amount <= 0) continue;

      const type = ['RECEIVE', 'GOT'].includes(String(tx.type).toUpperCase()) ? 'RECEIVE' : 'GIVE';
      const newTx = new Transaction({
        ownerId,
        customerId: customer._id,
        type,
        amount,
        paymentMode: tx.paymentMode || 'CASH',
        items: tx.items || [],
        note: tx.note || (type === 'GIVE' ? 'Udhaar (voice)' : 'Payment (voice)'),
        date: new Date()
      });
      await newTx.save();
      netChange += (type === 'GIVE' ? amount : -amount);
    }

    for (const voicePromise of promises) {
      const numericAmount = Number(voicePromise.amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) continue;
      const dueDate = new Date();
      dueDate.setHours(0, 0, 0, 0);
      dueDate.setDate(dueDate.getDate() + Math.max(1, Number(voicePromise.dueInDays) || 1));
      await PromiseModel.create({
        ownerId,
        customerId: customer._id,
        amount: numericAmount,
        dueDate,
        note: String(voicePromise.note || 'Created via Shop Memory')
      });
    }

    customer.balance = Math.round(Math.max(0, (Number(customer.balance) || 0) + netChange) * 100) / 100;
    await customer.save();

    return res.status(201).json({ success: true, customer });
  } catch (err) {
    console.error('Error confirming voice transaction:', err);
    return res.status(500).json({ error: 'Failed to save transaction.' });
  }
});

// ৩. মালপত্র পার্সার (AddCustomerScreen-এর জন্য)
router.post('/parse-item-details', async (req, res) => {
  try {
    const { text } = req.body || {};
    const items = [];
    if (text) {
      const match = text.match(/\d+/g);
      if (match && match.length >= 2) {
        items.push({ name: 'Rice', quantity: match[0], unit: 'kg', price: match[1] });
      }
    }
    res.json({ success: true, items });
  } catch (e) {
    res.json({ success: true, items: [] });
  }
});

// ৪. Ask Hisabo বট চ্যাট
router.post('/chat', async (req, res) => {
  const question = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

  if (!question) return res.status(400).json({ error: 'Please enter a question.' });

  try {
    const ownerId = req.accountId || req.user?._id;
    const answer = await answerAskHisaab(ownerId, question, history);
    return res.json({
      success: true,
      answer: answer.text,
      intent: answer.intent,
      language: answer.language
    });
  } catch (error) {
    console.error('Ask Hisabo error:', error);
    return res.status(500).json({ error: 'Unable to read shop records.' });
  }
});

// ৫. ব্যাকগ্রাউন্ড অটো-রিমাইন্ডার ডিসপ্যাচ
router.post('/send-auto-reminder', async (req, res) => {
  try {
    const { customerId, phone, name, customerName, amount, shopName } = req.body || {};

    const result = await dispatchWhatsAppDirect({
      phone: phone || '',
      customerName: name || customerName || 'Customer',
      amount: amount || 0,
      shopName: shopName || 'Hisaab Kitaab Store',
      customerId
    });

    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ৬. সাইলেন্ট রিমাইন্ডার এন্ডপয়েন্ট
router.post('/send-silent-reminder', async (req, res) => {
  try {
    const { customerId, phone, name, customerName, amount, shopName } = req.body || {};

    const result = await dispatchWhatsAppDirect({
      phone: phone || '',
      customerName: name || customerName || 'Customer',
      amount: amount || 0,
      shopName: shopName || 'Hisaab Kitaab Store',
      customerId
    });

    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ৭. দোকানদারের জন্য আজকের বাকি থাকা গ্রাহকদের অটো-অ্যালার্ট
router.get('/shopkeeper-reminders', async (req, res) => {
  try {
    const ownerFilter = req.accountId ? { ownerId: req.accountId } : (req.user?._id ? { ownerId: req.user._id } : {});
    const pendingCustomers = await Customer.find({
      ...ownerFilter,
      balance: { $gt: 0 }
    }).select('name phone balance updatedAt').limit(15);

    return res.json({
      success: true,
      count: pendingCustomers.length,
      alerts: pendingCustomers.map(c => ({
        id: c._id,
        name: c.name,
        phone: c.phone || '',
        amount: c.balance,
        text: `${c.name}-er kache ₹${c.balance} baki royeche.`
      }))
    });
  } catch (err) {
    return res.status(500).json({ success: false, alerts: [] });
  }
});

module.exports = router;
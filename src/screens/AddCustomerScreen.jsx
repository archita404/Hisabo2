import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, User, Phone, IndianRupee, Check, Plus, Trash2, Mic, MicOff, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import CustomerDuplicateDialog from '../components/CustomerDuplicateDialog';

const TEXTS = {
  en: {
    invalidName: 'Please enter the customer name.',
    invalidBalance: 'Enter a valid opening balance of 0 or more.',
    saveError: 'Unable to save customer.',
    title: 'Add Customer',
    back: 'Back',
    heading: "Start a customer's khata.",
    intro: 'Enter the opening balance and at least one item to start this khata.',
    customerName: 'Customer name *',
    namePlaceholder: 'e.g. Ramesh Sharma',
    mobile: 'Mobile number • optional',
    phonePlaceholder: 'e.g. 9876543210',
    owesYou: 'Opening balance *',
    balanceHint: 'Enter the existing balance, or enter 0 if there is none.',
    goodsLabel: 'Items taken *',
    itemName: 'Item name *',
    itemNamePlaceholder: 'e.g. Egg / Rice *',
    quantity: 'Quantity *',
    quantityPlaceholder: 'Qty',
    ratePlaceholder: 'Rate/Price ₹',
    addItem: 'Add item',
    removeItem: 'Remove item',
    goodsTotal: 'Items total',
    totalOutstanding: 'Total outstanding',
    invalidGoodsItem: 'Complete each item with a name, quantity and rate.',
    balanceRequired: 'Enter the opening balance, or enter 0 if there is none.',
    voiceAdd: 'Speak items',
    voiceStop: 'Stop speaking',
    voiceHint: 'Say each item with its quantity, measure and rate.',
    voiceExample: 'Example: 5 pcs egg 9 rupees each, 1 kg rice for 80 rupees.',
    voiceListening: 'Listening… Speak items clearly.',
    voiceProcessing: 'Adding spoken items…',
    voiceAdded: (count) => `${count} item${count === 1 ? '' : 's'} added. Check the quantities and total.`,
    voiceNoSpeech: 'No items detected. Say e.g. 5 pcs egg 9 rupees.',
    voiceUnsupported: 'Voice input is not supported in this browser.',
    voiceMicPermission: 'Allow microphone access to add items by voice.',
    voiceError: 'Could not process voice input. Please try speaking again.',
    voiceTimeout: 'Voice request timed out. Please check backend connection and retry.',
    voiceUnavailable: 'Voice item parsing is unavailable right now. Please try again later.',
    voiceParseFailed: 'Could not understand all item details. Say item, quantity, unit and rate.',
    voiceLimit: 'There is room for up to 20 items. Remove an item before adding more by voice.',
    creating: 'Creating khata...',
    create: 'Create customer khata'
  },
  bn: {
    invalidName: 'অনুগ্রহ করে গ্রাহকের নাম লিখুন।',
    invalidBalance: '০ বা তার বেশি সঠিক আগের বাকি লিখুন।',
    saveError: 'গ্রাহক সেভ করতে সমস্যা হয়েছে।',
    title: 'গ্রাহক যোগ করুন',
    back: 'পিছনে যান',
    heading: 'গ্রাহকের খাতা শুরু করুন।',
    intro: 'খাতা শুরু করতে আগের বাকি এবং অন্তত একটি মালের তথ্য দিন।',
    customerName: 'গ্রাহকের নাম *',
    namePlaceholder: 'যেমন: রমেশ শর্মা',
    mobile: 'মোবাইল নম্বর • ঐচ্ছিক',
    phonePlaceholder: 'যেমন: 9876543210',
    owesYou: 'আগের বাকি *',
    balanceHint: 'আগের বাকি লিখুন, না থাকলে ০ লিখুন।',
    goodsLabel: 'নেওয়া মাল *',
    itemName: 'মালের নাম *',
    itemNamePlaceholder: 'যেমন: ডিম / চাল *',
    quantity: 'পরিমাণ *',
    quantityPlaceholder: 'সংখ্যা',
    ratePlaceholder: 'প্রতিটির দাম ₹',
    addItem: 'মাল যোগ করুন',
    removeItem: 'মাল মুছুন',
    goodsTotal: 'মালের মোট দাম',
    totalOutstanding: 'মোট বাকি',
    invalidGoodsItem: 'প্রতিটি মালের নাম, পরিমাণ ও রেট পূরণ করুন।',
    balanceRequired: 'আগের বাকি লিখুন, না থাকলে ০ লিখুন।',
    voiceAdd: 'মুখে বলে মাল যোগ করুন',
    voiceStop: 'বলা শেষ করুন',
    voiceHint: 'প্রতিটি মালের নাম, পরিমাণ, মাপ ও প্রতিটির দাম বলুন।',
    voiceExample: 'যেমন: ৫ পিস ডিম ৯ টাকা করে, ১ কেজি চাল ৮০ টাকা।',
    voiceListening: 'শুনছি… মালের নাম ও দাম বলুন।',
    voiceProcessing: 'বলা মাল যোগ করা হচ্ছে…',
    voiceAdded: (count) => `${count}টি মাল যোগ হয়েছে। পরিমাণ ও মোট দেখে নিন।`,
    voiceNoSpeech: 'কোনো কথা শোনা যায়নি। মাইকে চাপ দিয়ে আবার বলুন।',
    voiceUnsupported: 'এই ব্রাউজারে ভয়েস ইনপুট চলে না।',
    voiceMicPermission: 'ভয়েসে মাল যোগ করতে মাইক্রোফোনের অনুমতি দিন।',
    voiceError: 'ভয়েস বুঝতে সমস্যা হয়েছে। আবার বলুন।',
    voiceTimeout: 'সার্ভার থেকে উত্তর আসতে দেরি হচ্ছে। ইন্টারনেট চেক করে আবার চেষ্টা করুন।',
    voiceUnavailable: 'এখন ভয়েসে মাল যোগ করা যাচ্ছে না। পরে আবার চেষ্টা করুন।',
    voiceParseFailed: 'মালের সব তথ্য বোঝা যায়নি। নাম, পরিমাণ, মাপ ও দাম বলুন।',
    voiceLimit: 'সর্বোচ্চ ২০টি মাল রাখা যাবে। ভয়েসে আরও যোগ করার আগে একটি মাল মুছুন।',
    creating: 'খাতা তৈরি হচ্ছে...',
    create: 'গ্রাহকের খাতা তৈরি করুন'
  },
  hi: {
    invalidName: 'कृपया ग्राहक का नाम दर्ज करें।',
    invalidBalance: '० या उससे अधिक का सही शुरुआती बकाया दर्ज करें।',
    saveError: 'ग्राहक सेव नहीं हो सका।',
    title: 'ग्राहक जोड़ें',
    back: 'वापस जाएं',
    heading: 'ग्राहक का खाता शुरू करें।',
    intro: 'खाता शुरू करने के लिए पुराना बकाया और कम से कम एक सामान भरें।',
    customerName: 'ग्राहक का नाम *',
    namePlaceholder: 'जैसे: रमेश शर्मा',
    mobile: 'मोबाइल नंबर • वैकल्पिक',
    phonePlaceholder: 'जैसे: 9876543210',
    owesYou: 'शुरुआती बकाया *',
    balanceHint: 'पुराना बकाया दर्ज करें; नहीं है तो ० भरें।',
    goodsLabel: 'लिया गया सामान *',
    itemName: 'सामान का नाम *',
    itemNamePlaceholder: 'जैसे: अंडा / चावल *',
    quantity: 'मात्रा *',
    quantityPlaceholder: 'मात्रा',
    ratePlaceholder: 'प्रति दर ₹',
    addItem: 'सामान जोड़ें',
    removeItem: 'सामान हटाएं',
    goodsTotal: 'सामान का कुल',
    totalOutstanding: 'कुल बकाया',
    invalidGoodsItem: 'हर सामान का नाम, मात्रा और दर भरें।',
    balanceRequired: 'पुराना बकाया भरें; नहीं है तो ० दर्ज करें।',
    voiceAdd: 'बोलकर सामान जोड़ें',
    voiceStop: 'बोलना बंद करें',
    voiceHint: 'हर सामान का नाम, मात्रा, इकाई और दर बोलें।',
    voiceExample: 'जैसे: 5 अंडा 9 रुपये करके, 1 किलो चावल 80 रुपये।',
    voiceListening: 'सुन रहा है… सामान और कीमत बोलें।',
    voiceProcessing: 'बोला गया सामान जोड़ा जा रहा है…',
    voiceAdded: (count) => `${count} सामान जोड़े गए। मात्रा और कुल जाँचें।`,
    voiceNoSpeech: 'आवाज़ नहीं मिली। माइक दबाकर फिर से बोलें।',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है।',
    voiceMicPermission: 'वॉइस से सामान जोड़ने के लिए माइक्रोफ़ोन की अनुमति दें।',
    voiceError: 'वॉइस इनपुट में समस्या आई। फिर से बोलें।',
    voiceTimeout: 'सर्वर से जवाब आने में देरी हुई। कृपया पुनः प्रयास करें।',
    voiceUnavailable: 'अभी वॉइस से सामान नहीं जोड़ा जा सकता। बाद में फिर कोशिश करें।',
    voiceParseFailed: 'सामान का पूरा विवरण समझ नहीं आया। नाम, मात्रा, इकाई और दर बोलें।',
    voiceLimit: 'अधिकतम 20 सामान जोड़ सकते हैं। आवाज़ से और जोड़ने से पहले एक सामान हटाएँ।',
    creating: 'खाता बनाया जा रहा है...',
    create: 'ग्राहक का खाता बनाएं'
  }
};

const convertIndicNumerals = (str) => {
  const map = {
    '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9',
    '०':'0','१':'1','२':'2','३':'3','४':'4','५':'5','६':'6','७':'7','८':'8','९':'9'
  };
  return String(str || '').replace(/[০-৯०-९]/g, (c) => map[c] || c);
};

// লোকাল টেক্সট পার্সার
const parseItemsFromTextLocally = (rawText) => {
  if (!rawText) return [];
  const text = convertIndicNumerals(rawText).toLowerCase();
  const items = [];

  const chunks = text.split(/(?:,|\band\b|এবং|আর|aur|\n)/i);

  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;

    const numMatches = trimmed.match(/\d+(?:\.\d+)?/g);
    if (numMatches && numMatches.length >= 2) {
      const qty = parseFloat(numMatches[0]) || 1;
      const rate = parseFloat(numMatches[numMatches.length - 1]) || 0;

      let unit = 'pcs';
      if (/g|gram|গ্রাম|gm/i.test(trimmed)) unit = 'g';
      else if (/kg|কেজি/i.test(trimmed)) unit = 'kg';
      else if (/ml|মিলি/i.test(trimmed)) unit = 'ml';
      else if (/l|liter|লিটার/i.test(trimmed)) unit = 'L';
      else if (/pcs|টি|পিস|packet/i.test(trimmed)) unit = 'pcs';

      let name = trimmed
        .replace(/\d+(?:\.\d+)?/g, '')
        .replace(/(kg|g|gram|গ্রাম|ml|মিলি|l|liter|লিটার|pcs|টি|পিস|packet|টাকা|rupees|rs\.?|₹|for|dam|দামের|করে)/gi, '')
        .trim();

      if (!name) name = 'Grocery Item';

      const totalPrice = (qty * rate).toFixed(2);

      items.push({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        quantity: String(qty),
        unit,
        unitPrice: String(rate),
        price: String(totalPrice)
      });
    } else if (numMatches && numMatches.length === 1) {
      const rate = parseFloat(numMatches[0]) || 0;
      let name = trimmed.replace(/\d+(?:\.\d+)?/g, '').replace(/(টাকা|rupees|rs\.?|₹|করে)/gi, '').trim();
      items.push({
        name: name || 'Item',
        quantity: '1',
        unit: 'pcs',
        unitPrice: String(rate),
        price: String(rate)
      });
    }
  }

  return items;
};

export default function AddCustomerScreen({ lang = 'en', onBack, onAddCustomer }) {
  const t = TEXTS[lang] || TEXTS.en;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [balance, setBalance] = useState('');
  
  // unitPrice ফিল্ড যোগ করা হয়েছে
  const [goods, setGoods] = useState([
    { id: 0, name: '', quantity: '', unit: 'pcs', unitPrice: '', price: '' }
  ]);
  const goodsRef = useRef(goods);
  const nextGoodsId = useRef(1);
  const [loading, setLoading] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [voiceStatusError, setVoiceStatusError] = useState(false);
  const [duplicateDialog, setDuplicateDialog] = useState(null);
  const [checkingMatches, setCheckingMatches] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const liveTranscriptRef = useRef('');

  // আইটেমগুলোর মোট দাম হিসাব
  const goodsTotalCents = goods.reduce(
    (total, item) => total + Math.round((Number(item.price) || 0) * 100),
    0
  );
  const goodsTotal = goodsTotalCents / 100;
  const totalOutstanding = (Math.round((Number(balance) || 0) * 100) + goodsTotalCents) / 100;

  useEffect(() => () => {
    try { recognitionRef.current?.abort?.(); } catch (e) {}
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch (e) {}
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const setGoodsAndRef = (update) => {
    const updatedGoods = typeof update === 'function' ? update(goodsRef.current) : update;
    goodsRef.current = updatedGoods;
    setGoods(updatedGoods);
  };

  // অটো-মাল্টিপ্লাই লজিক: quantity বা unitPrice বদলালে price স্বয়ংক্রিয়ভাবে হিসাব হবে
  const updateGoodsItem = (id, field, value) => {
    setGoodsAndRef((current) => current.map((item) => {
      if (item.id !== id) return item;

      const updated = { ...item, [field]: value };

      if (field === 'quantity' || field === 'unitPrice') {
        const qty = parseFloat(field === 'quantity' ? value : updated.quantity) || 0;
        const rate = parseFloat(field === 'unitPrice' ? value : updated.unitPrice) || 0;
        
        if (qty > 0 && rate > 0) {
          updated.price = String(Math.round(qty * rate * 100) / 100);
        } else if (value === '') {
          updated.price = '';
        }
      }

      return updated;
    }));
  };

  const mediaStreamCleanup = () => {
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
  };

  const parseSpokenItems = async (spokenText, audioBase64, mimeType) => {
    setVoiceProcessing(true);
    setVoiceStatusError(false);
    setVoiceStatus(t.voiceProcessing);

    try {
      let parsedItems = [];

      try {
        const result = await api.parseVoiceItems({ text: spokenText, audioBase64, mimeType }, lang);
        if (result && Array.isArray(result.items) && result.items.length > 0) {
          parsedItems = result.items.map((item) => {
            const qty = parseFloat(item.quantity) || 1;
            const rate = parseFloat(item.unitPrice || item.rate || item.price) || 0;
            const total = item.unitPrice ? (qty * rate) : (parseFloat(item.price) || (qty * rate));
            return {
              name: String(item.name || ''),
              quantity: String(qty),
              unit: item.unit || 'pcs',
              unitPrice: String(rate || ''),
              price: String(total || '')
            };
          });
        }
      } catch (backendErr) {
        console.warn('Backend item parse failed, checking local speech text:', backendErr);
      }

      if (!parsedItems.length && spokenText) {
        parsedItems = parseItemsFromTextLocally(spokenText);
      }

      if (!parsedItems.length) {
        throw new Error(t.voiceParseFailed);
      }

      const existingItems = goodsRef.current.filter((item) =>
        item.name.trim() || item.quantity.trim() || item.unitPrice.trim()
      );

      if (existingItems.length + parsedItems.length > 20) {
        setVoiceStatusError(true);
        setVoiceStatus(t.voiceLimit);
        return;
      }

      const newItems = parsedItems.map((item) => ({
        id: nextGoodsId.current++,
        ...item
      }));

      setGoodsAndRef([...existingItems, ...newItems]);
      setVoiceStatusError(false);
      setVoiceStatus(t.voiceAdded(newItems.length));
    } catch (error) {
      console.error('Failed to parse spoken khata items:', error);
      setVoiceStatusError(true);
      setVoiceStatus(t.voiceParseFailed);
    } finally {
      setVoiceProcessing(false);
    }
  };

  const toggleVoiceInput = async () => {
    if (voiceListening) {
      setVoiceListening(false);
      try { recognitionRef.current?.stop?.(); } catch (e) {}
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try { mediaRecorderRef.current.stop(); } catch (e) {}
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceStatusError(true);
      setVoiceStatus(t.voiceUnsupported);
      return;
    }

    liveTranscriptRef.current = '';
    audioChunksRef.current = [];
    setVoiceStatusError(false);
    setVoiceStatus(t.voiceListening);
    setVoiceListening(true);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
        rec.onresult = (e) => {
          let s = '';
          for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript + ' ';
          liveTranscriptRef.current = s.trim();
          setVoiceStatus(`“${liveTranscriptRef.current}”`);
        };
        rec.onerror = (err) => {
          console.warn('Speech recognition error:', err.error);
          // Do not hard-stop; audio recording may still work as fallback
        };
        recognitionRef.current = rec;
        rec.start();
      } catch (e) {
        console.warn('Speech recognition unavailable:', e);
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus'
      ];
      const supportedMimeType = typeof window.MediaRecorder.isTypeSupported === 'function'
        ? mimeCandidates.find((type) => window.MediaRecorder.isTypeSupported(type))
        : '';
      const recorder = supportedMimeType
        ? new MediaRecorder(stream, { mimeType: supportedMimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        setVoiceListening(false);
        mediaStreamCleanup();
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        audioChunksRef.current = [];

        const reader = new FileReader();
        reader.onload = () => {
          const base64Audio = String(reader.result || '').split(',')[1] || '';
          void parseSpokenItems(liveTranscriptRef.current, base64Audio, audioBlob.type || 'audio/webm');
        };
        reader.readAsDataURL(audioBlob);
      };

      recorder.start(250);

      setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
      }, 7000);

    } catch (error) {
      mediaStreamCleanup();
      setVoiceListening(false);
      setVoiceStatusError(true);
      setVoiceStatus(t.voiceMicPermission);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (loading || voiceListening || voiceProcessing) return;
    if (!name.trim()) {
      alert(t.invalidName);
      return;
    }
    if (balance.trim() === '') {
      alert(t.balanceRequired);
      return;
    }
    if (!Number.isFinite(Number(balance)) || Number(balance) < 0) {
      alert(t.invalidBalance);
      return;
    }

    setLoading(true);
    try {
      const numericBalance = Math.round(Number(balance) * 100) / 100;
      const enteredGoods = goods.filter((item) =>
        item.name.trim() || item.quantity.trim() || item.unitPrice.trim() || item.price.trim()
      );
      if (!enteredGoods.length || enteredGoods.length !== goods.length || enteredGoods.some((item) =>
        !item.name.trim() ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        !Number.isFinite(Number(item.price)) ||
        Number(item.price) <= 0
      )) {
        alert(t.invalidGoodsItem);
        setLoading(false);
        return;
      }

      const itemDetails = enteredGoods.map((item) => ({
        name: item.name.trim(),
        quantity: Number(item.quantity),
        unit: item.unit,
        unitPrice: Number(item.unitPrice) || (Number(item.price) / Number(item.quantity)),
        price: Number(item.price)
      }));

      const customerPayload = {
        name: name.trim(),
        phone: phone.trim(),
        balance: numericBalance,
        itemDetails,
        items: itemDetails.map((item) => `${item.name} (${item.quantity} ${item.unit} @ ₹${item.unitPrice})`)
      };

      setCheckingMatches(true);
      try {
        const matchResult = await api.findCustomerMatches({ name: name.trim(), phone: phone.trim() });
        const candidates = Array.isArray(matchResult?.candidates) ? matchResult.candidates : [];
        if (candidates.length > 0) {
          setDuplicateDialog({ customerPayload, candidates });
          return;
        }
      } finally {
        setCheckingMatches(false);
      }
      await onAddCustomer(customerPayload);
    } catch (err) {
      console.error(err);
      alert(t.saveError);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = name.trim().length > 0 &&
    balance.trim() !== '' &&
    Number.isFinite(Number(balance)) &&
    Number(balance) >= 0 &&
    goods.length > 0 &&
    goods.every((item) =>
      item.name.trim() &&
      Number.isFinite(Number(item.quantity)) &&
      Number(item.quantity) > 0 &&
      Number.isFinite(Number(item.price)) &&
      Number(item.price) > 0
    );

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      minHeight: 0,
      overflow: 'hidden',
      backgroundColor: '#faf9f5',
      boxSizing: 'border-box'
    }}>
      {/* হেডার */}
      <div style={{
        padding: '12px 16px',
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        flexShrink: 0
      }}>
        <button
          onClick={onBack}
          type="button"
          style={{
            background: '#f1f5f9',
            border: 'none',
            borderRadius: '50%',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#1a1f1d',
            padding: 0
          }}
          aria-label={t.back}
        >
          <ArrowLeft size={18} />
        </button>

        <h2 style={{
          fontSize: '17px',
          fontWeight: 800,
          color: '#1a1f1d',
          margin: 0
        }}>
          {t.title}
        </h2>
      </div>

      {/* স্ক্রলযোগ্য ফর্ম কন্টেন্ট */}
      <div style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        boxSizing: 'border-box'
      }}>
        <div>
          <h1 style={{
            fontSize: '22px',
            fontWeight: 800,
            color: '#1a1f1d',
            margin: '0 0 4px 0',
            letterSpacing: '-0.3px'
          }}>
            {t.heading}
          </h1>
          <p style={{
            fontSize: '13px',
            color: '#68736d',
            margin: 0
          }}>
            {t.intro}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Customer Name */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '12px 14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <label style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#68736d',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              marginBottom: '6px',
              textTransform: 'uppercase'
            }}>
              <User size={13} /> {t.customerName}
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder={t.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                fontSize: '15px',
                fontWeight: 600,
                color: '#1a1f1d',
                backgroundColor: 'transparent',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Mobile Number */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '12px 14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <label style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#68736d',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              marginBottom: '6px',
              textTransform: 'uppercase'
            }}>
              <Phone size={13} /> {t.mobile}
            </label>
            <input
              type="tel"
              placeholder={t.phonePlaceholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                fontSize: '15px',
                fontWeight: 600,
                color: '#1a1f1d',
                backgroundColor: 'transparent',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Opening Balance */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '12px 14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <label style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#68736d',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              marginBottom: '6px',
              textTransform: 'uppercase'
            }}>
              <IndianRupee size={13} /> {t.owesYou}
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '20px', fontWeight: 800, color: '#bd3939' }}>₹</span>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                style={{
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#1a1f1d',
                  backgroundColor: 'transparent',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
              {t.balanceHint}
            </div>
          </div>

          {/* Goods / Items Taken */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '12px 14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '7px'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', textTransform: 'uppercase' }}>
                {t.goodsLabel}
              </div>
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={loading || voiceProcessing}
                aria-pressed={voiceListening}
                style={{
                  minHeight: '34px',
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  border: voiceListening ? '1px solid #e8b9b9' : '1px solid #cfe0d4',
                  borderRadius: '999px',
                  background: voiceListening ? '#fff1f1' : '#edf5f0',
                  color: voiceListening ? '#a92f2f' : '#135d47',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: loading || voiceProcessing ? 'wait' : 'pointer'
                }}
              >
                {voiceProcessing
                  ? <Loader2 size={15} className="animate-spin" />
                  : voiceListening
                    ? <MicOff size={15} />
                    : <Mic size={15} />}
                {voiceProcessing
                  ? t.voiceProcessing
                  : voiceListening
                    ? t.voiceStop
                    : t.voiceAdd}
              </button>
            </div>

            <div style={{ fontSize: '11px', color: '#68736d', lineHeight: 1.4, marginBottom: '9px' }}>
              <div>{t.voiceHint}</div>
              <div style={{ color: '#94a3b8', marginTop: '2px' }}>{t.voiceExample}</div>
            </div>

            {voiceStatus && (
              <div
                style={{
                  padding: '8px 10px',
                  marginBottom: '8px',
                  borderRadius: '9px',
                  background: voiceStatusError ? '#fff1f1' : '#edf5f0',
                  color: voiceStatusError ? '#a92f2f' : '#135d47',
                  fontSize: '11px',
                  lineHeight: 1.4,
                  fontWeight: 600
                }}
              >
                {voiceStatus}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {goods.map((item, index) => (
                <div key={item.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '7px' }}>
                    <input
                      type="text"
                      required
                      value={item.name}
                      onChange={(event) => updateGoodsItem(item.id, 'name', event.target.value)}
                      placeholder={t.itemNamePlaceholder}
                      maxLength={100}
                      style={goodsInputStyle}
                    />
                    {goods.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setGoodsAndRef((current) => current.filter((entry) => entry.id !== item.id))}
                        aria-label={t.removeItem}
                        style={{ border: 0, background: 'transparent', color: '#ba3232', cursor: 'pointer', padding: '5px' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  {/* Quantity, Unit, Unit Price, and Auto Calculated Total */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(55px, 1fr) 70px minmax(75px, 1.2fr) minmax(70px, 1fr)', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={item.quantity}
                      onChange={(event) => updateGoodsItem(item.id, 'quantity', event.target.value)}
                      placeholder={t.quantityPlaceholder}
                      style={goodsInputStyle}
                    />
                    <select
                      required
                      value={item.unit}
                      onChange={(event) => updateGoodsItem(item.id, 'unit', event.target.value)}
                      style={{ ...goodsInputStyle, padding: '8px 2px' }}
                    >
                      {['pcs', 'kg', 'g', 'L', 'ml', 'packet'].map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                    </select>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={item.unitPrice}
                      onChange={(event) => updateGoodsItem(item.id, 'unitPrice', event.target.value)}
                      placeholder={t.ratePlaceholder}
                      style={goodsInputStyle}
                    />
                    <div style={{
                      ...goodsInputStyle,
                      backgroundColor: '#f8fafc',
                      color: '#0f5b44',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '13px'
                    }}>
                      ₹{item.price || 0}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={goods.length >= 20}
              onClick={() => setGoodsAndRef((current) => [
                ...current,
                { id: nextGoodsId.current++, name: '', quantity: '', unit: 'pcs', unitPrice: '', price: '' }
              ])}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                marginTop: '9px',
                padding: '6px 12px',
                border: '1px solid #dbeae0',
                borderRadius: '999px',
                background: '#edf5f0',
                color: '#135d47',
                fontSize: '11px',
                fontWeight: 700,
                cursor: goods.length >= 20 ? 'not-allowed' : 'pointer'
              }}
            >
              <Plus size={14} /> {t.addItem}
            </button>

            <div style={{ marginTop: '10px', padding: '9px 10px', borderRadius: '10px', background: '#edf5f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#566d61' }}>
                <span>{t.goodsTotal}</span>
                <strong>₹{goodsTotal.toLocaleString('en-IN')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#135d47', fontWeight: 800, marginTop: '5px' }}>
                <span>{t.totalOutstanding}</span>
                <span>₹{totalOutstanding.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* সাবমিট বাটন */}
      <div style={{
        padding: '12px 16px',
        backgroundColor: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        flexShrink: 0
      }}>
        <button
          type="button"
          disabled={!isFormValid || loading || voiceListening || voiceProcessing}
          onClick={handleSubmit}
          style={{
            width: '100%',
            height: '46px',
            backgroundColor: isFormValid ? '#135d47' : '#e2e8f0',
            color: isFormValid ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 800,
            cursor: isFormValid && !loading ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <Check size={18} />
          {loading ? t.creating : t.create}
        </button>
      </div>
      {duplicateDialog && (
        <CustomerDuplicateDialog
          lang={lang}
          candidates={duplicateDialog.candidates}
          onClose={() => setDuplicateDialog(null)}
          onSelectExisting={async (candidate) => {
            setLoading(true);
            try {
              await onAddCustomer({ ...duplicateDialog.customerPayload, resolvedCustomerId: candidate.customerId });
            } finally {
              setDuplicateDialog(null);
              setLoading(false);
            }
          }}
          onCreateSeparate={async () => {
            setLoading(true);
            try {
              await onAddCustomer({ ...duplicateDialog.customerPayload, createSeparate: true });
            } finally {
              setDuplicateDialog(null);
              setLoading(false);
            }
          }}
        />
      )}
    </div>
  );
}

const goodsInputStyle = {
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  padding: '8px',
  outline: 'none',
  fontSize: '12px',
  color: '#1a1f1d',
  background: '#ffffff'
};
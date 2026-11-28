import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, Check, Calendar as CalendarIcon, Tag, CreditCard, Mic, Square, Loader2 } from 'lucide-react';
import { parseSpokenLedger } from '../utils/voiceParser';

const TEXTS = {
  en: {
    invalidAmount: 'Enter a valid amount.',
    invalidNote: 'Enter a short transaction note.',
    title: 'Add transaction',
    back: 'Back',
    saveError: 'Unable to save transaction.',
    balance: 'Balance',
    gave: 'YOU GAVE',
    got: 'YOU GOT',
    amountGiven: 'AMOUNT GIVEN *',
    amountReceived: 'AMOUNT RECEIVED *',
    paymentMethod: 'PAYMENT METHOD *',
    paymentMethods: { CASH: 'Cash', UPI: 'UPI', ONLINE: 'Online' },
    date: 'DATE *',
    description: 'DESCRIPTION *',
    descriptionPlaceholder: 'e.g. rice, oil, or payment note',
    voiceBtn: 'Speak',
    voiceStop: 'Stop',
    voiceListening: 'Listening… Speak amount (e.g. 200) or items',
    voiceProcessing: 'Processing spoken details...',
    voiceNoSpeech: 'Could not detect amount. Tap Speak and say 200 or 100 clearly.',
    saving: 'Saving...',
    saveUdhaar: (amount) => `Save Udhaar (₹${amount})`,
    savePayment: (amount) => `Save Payment (₹${amount})`
  },
  bn: {
    invalidAmount: 'সঠিক টাকার পরিমাণ লিখুন।',
    invalidNote: 'লেনদেনের সংক্ষিপ্ত বিবরণ লিখুন।',
    title: 'লেনদেন যোগ করুন',
    back: 'পিছনে যান',
    saveError: 'লেনদেন সেভ করতে সমস্যা হয়েছে।',
    balance: 'ব্যালেন্স',
    gave: 'আপনি দিয়েছেন',
    got: 'আপনি পেয়েছেন',
    amountGiven: 'দেওয়া টাকার পরিমাণ *',
    amountReceived: 'পাওয়া টাকার পরিমাণ *',
    paymentMethod: 'পেমেন্টের মাধ্যম *',
    paymentMethods: { CASH: 'নগদ', UPI: 'UPI', ONLINE: 'অনলাইন' },
    date: 'তারিখ *',
    description: 'বিবরণ *',
    descriptionPlaceholder: 'যেমন: চাল, তেল বা পেমেন্টের বিবরণ',
    voiceBtn: 'মুখে বলুন',
    voiceStop: 'থামুন',
    voiceListening: 'শুনছি… টাকার অঙ্ক (যেমন: ২০০) বা মালের নাম বলুন',
    voiceProcessing: 'হিসাব সাজানো হচ্ছে...',
    voiceNoSpeech: 'বোঝা যায়নি। আবার চাপ দিয়ে স্পষ্ট করে ১০০ বা ২০০ বলুন।',
    saving: 'সেভ হচ্ছে...',
    saveUdhaar: (amount) => `বাকি সেভ করুন (₹${amount})`,
    savePayment: (amount) => `পেমেন্ট সেভ করুন (₹${amount})`
  },
  hi: {
    invalidAmount: 'कृपया सही राशि दर्ज करें।',
    invalidNote: 'लेन-देन का छोटा विवरण दर्ज करें।',
    title: 'लेन-देन जोड़ें',
    back: 'वापस जाएं',
    saveError: 'लेन-देन सेव नहीं हो सका।',
    balance: 'बकाया',
    gave: 'आपने दिया',
    got: 'आपको मिला',
    amountGiven: 'दी गई राशि *',
    amountReceived: 'मिली हुई राशि *',
    paymentMethod: 'भुगतान का तरीका *',
    paymentMethods: { CASH: 'नकद', UPI: 'UPI', ONLINE: 'ऑनलाइन' },
    date: 'तारीख *',
    description: 'विवरण *',
    descriptionPlaceholder: 'जैसे: चावल, तेल या भुगतान का विवरण',
    voiceBtn: 'बोलें',
    voiceStop: 'रोकें',
    voiceListening: 'सुन रहा है… राशि बोलिए (जैसे: 200)',
    voiceProcessing: 'राशि पहचानी जा रही है...',
    voiceNoSpeech: 'आवाज़ नहीं मिली। कृपया 100 या 200 स्पष्ट बोलें।',
    saving: 'सेव हो रहा है...',
    saveUdhaar: (amount) => `उधार सेव करें (₹${amount})`,
    savePayment: (amount) => `भुगतान सेव करें (₹${amount})`
  }
};

export default function AddEntryScreen({ customer, initialType = 'GIVE', lang = 'en', onBack, onSaveEntry }) {
  const t = TEXTS[lang] || TEXTS.en;

  const [isGive, setIsGive] = useState(
    !(initialType === 'RECEIVE' || initialType === 'got' || initialType === 'payment')
  );
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // লাইভ ভয়েস স্টেট
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [voiceStatusError, setVoiceStatusError] = useState(false);

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const latestSpokenRef = useRef('');

  useEffect(() => () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    try {
      recognitionRef.current?.abort?.();
    } catch (e) {}
  }, []);

  // কথা অনুযায়ী তাৎক্ষণিক ফর্ম আপডেট করার ইঞ্জিন
  const applyLiveTranscription = useCallback((spokenText) => {
    if (!spokenText || typeof spokenText !== 'string') return false;

    // voiceParser ইউটিলিটি ব্যবহার করে তথ্য আলাদা করা
    const parsed = parseSpokenLedger(spokenText);

    // ১. টাকার অঙ্ক আপডেট
    if (parsed.amount && parsed.amount > 0) {
      setAmount(String(parsed.amount));
    }

    // ২. উধার নাকি জমা সিলেক্ট করা
    if (parsed.type === 'RECEIVE') {
      setIsGive(false);
    } else if (parsed.type === 'GIVE') {
      // যদি স্পষ্টভাবে বাকি/উধার বা জিনিসের নাম থাকে
      const isGiveIntent = /(udhaar|borrow|credit|বাকি|ধার|উধার|নিল|দেওয়া|दिया|उधार)/i.test(spokenText);
      if (isGiveIntent) setIsGive(true);
    }

    // ৩. বিবরণ পরিষ্কার করা
    let cleanedNote = spokenText
      .replace(new RegExp(customer?.name || '', 'gi'), '')
      .replace(/(?:₹|rs\.?|taka|টাকা|रुपये?|\b\d+(\.\d+)?\b)/gi, '')
      .replace(/(paid|got|received|payment|jama|joma|udhaar|borrow|বাকি|জমা|দিল|নিল|টাকা|টাকার|নিলো|দিলো|শোধ)/gi, '')
      .trim();

    if (cleanedNote && cleanedNote.length > 1) {
      setNote(cleanedNote);
    } else if (!note) {
      setNote(isGive ? (lang === 'bn' ? 'বাকি দেওয়া হলো' : 'Udhaar') : (lang === 'bn' ? 'পেমেন্ট জমা' : 'Payment'));
    }

    if (parsed.amount && parsed.amount > 0) {
      setVoiceStatus(`✓ ₹${parsed.amount} যুক্ত হয়েছে`);
      setVoiceStatusError(false);
      return true;
    }
    return false;
  }, [customer?.name, isGive, lang, note]);

  const stopVoiceInput = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setVoiceListening(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }

    // ফাইনাল কথাটি ফর্ম-এ পুশ করা
    if (latestSpokenRef.current) {
      applyLiveTranscription(latestSpokenRef.current);
    }
  }, [applyLiveTranscription]);

  // লাইভ স্পিচ লিসেনার
  const toggleVoiceInput = () => {
    if (voiceListening) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatusError(true);
      setVoiceStatus('আপনার ব্রাউজারে স্পিচ রিকগনিশন সাপোর্ট নেই। Chrome ব্যবহার করুন।');
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      latestSpokenRef.current = '';
      setVoiceStatusError(false);
      setVoiceStatus(t.voiceListening);
      setVoiceListening(true);

      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        setVoiceListening(true);
      };

      recognition.onresult = (event) => {
        let interimText = '';
        let finalText = '';

        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            finalText += item[0].transcript + ' ';
          } else {
            interimText += item[0].transcript;
          }
        }

        const fullSpoken = (finalText + interimText).trim();
        if (fullSpoken) {
          latestSpokenRef.current = fullSpoken;
          setVoiceStatus(`“${fullSpoken}”`);

          applyLiveTranscription(fullSpoken);

          // কথা বলা শেষ করে ১.৫ সেকেন্ড চুপ থাকলেই স্বয়ংক্রিয়ভাবে ইনপুট বন্ধ হবে
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            stopVoiceInput();
          }, 1500);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'no-speech') return;
        if (event.error === 'not-allowed') {
          setVoiceStatus('মাইক্রোফোন ব্লক করা। ব্রাউজারে Mic পারমিশন দিন।');
          setVoiceStatusError(true);
          stopVoiceInput();
        } else if (event.error !== 'aborted') {
          console.warn('Speech engine warning:', event.error);
          stopVoiceInput();
        }
      };

      recognition.onend = () => {
        setVoiceListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Speech engine failed to start:', err);
      setVoiceListening(false);
      setVoiceStatusError(true);
      setVoiceStatus('মাইক্রোফোন চালু করা যায়নি।');
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) {
      alert(t.invalidAmount);
      return;
    }

    const finalNote = note.trim() || (isGive ? (lang === 'bn' ? 'বাকি দেওয়া হলো' : 'Udhaar') : (lang === 'bn' ? 'পেমেন্ট জমা' : 'Payment'));

    setIsSubmitting(true);
    try {
      const txType = isGive ? 'GIVE' : 'RECEIVE';
      await onSaveEntry({
        customerId: customer?._id || customer?.id,
        amount: num,
        type: txType,
        txType: txType,
        action: isGive ? 'give' : 'got',
        note: finalNote,
        date: new Date(date).toISOString(),
        paymentMethod,
        clientTxId: `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`
      });
    } catch (err) {
      console.error(err);
      alert(t.saveError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#faf9f5', boxSizing: 'border-box' }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', gap: '12px', flexShrink: 0 }}>
        <button onClick={onBack} type="button" style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#1a1f1d' }}>
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#1a1f1d' }}>{t.title}</h2>
          <div style={{ fontSize: '12px', color: '#68736d', fontWeight: 600 }}>{customer?.name} • {t.balance}: ₹{customer?.balance || 0}</div>
        </div>
      </div>

      {/* Form Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', boxSizing: 'border-box' }}>
        {/* Give / Receive Switcher */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', backgroundColor: '#e2e8f0', padding: '4px', borderRadius: '12px', gap: '4px' }}>
          <button type="button" onClick={() => setIsGive(true)} style={{ padding: '10px', borderRadius: '9px', border: 'none', fontWeight: 800, fontSize: '13px', cursor: 'pointer', backgroundColor: isGive ? '#bd3939' : 'transparent', color: isGive ? '#ffffff' : '#475569', transition: 'all 0.2s ease' }}>
            {t.gave}
          </button>
          <button type="button" onClick={() => setIsGive(false)} style={{ padding: '10px', borderRadius: '9px', border: 'none', fontWeight: 800, fontSize: '13px', cursor: 'pointer', backgroundColor: !isGive ? '#135d47' : 'transparent', color: !isGive ? '#ffffff' : '#475569', transition: 'all 0.2s ease' }}>
            {t.got}
          </button>
        </div>

        {/* Amount Card with Voice Input */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label style={{ fontSize: '11px', fontWeight: 800, color: '#68736d', textTransform: 'uppercase' }}>
              {isGive ? t.amountGiven : t.amountReceived}
            </label>

            {/* Mic / Live Voice Button */}
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isSubmitting || voiceProcessing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '999px',
                border: voiceListening ? '2px solid #ef4444' : '1px solid #bbf7d0',
                background: voiceListening ? '#fee2e2' : '#f0fdf4',
                color: voiceListening ? '#ef4444' : '#135d47',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: voiceListening ? '0 0 12px rgba(239, 68, 68, 0.35)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              {voiceProcessing ? <Loader2 size={14} className="animate-spin" /> : voiceListening ? <Square size={13} fill="#ef4444" /> : <Mic size={14} />}
              {voiceProcessing ? t.voiceProcessing : voiceListening ? t.voiceStop : t.voiceBtn}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '32px', fontWeight: 800, color: isGive ? '#bd3939' : '#135d47' }}>₹</span>
            <input
              type="number"
              inputMode="decimal"
              autoFocus
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ width: '100%', border: 'none', outline: 'none', fontSize: '32px', fontWeight: 800, color: '#1a1f1d', backgroundColor: 'transparent' }}
            />
          </div>

          {voiceStatus && (
            <div style={{
              fontSize: '11px',
              color: voiceStatusError ? '#a92f2f' : '#135d47',
              backgroundColor: voiceStatusError ? '#fff1f1' : '#edf5f0',
              padding: '8px 11px',
              borderRadius: '9px',
              marginTop: '10px',
              fontWeight: 600,
              border: voiceStatusError ? '1px solid #fecaca' : '1px solid #d1fae5'
            }}>
              {voiceStatus}
            </div>
          )}
        </div>

        {/* Transaction Details */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '16px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px' }}>
              <CreditCard size={13} /> {t.paymentMethod}
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['CASH', 'UPI', 'ONLINE'].map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '8px',
                    border: paymentMethod === pm ? '2px solid #135d47' : '1px solid #cbd5e1',
                    backgroundColor: paymentMethod === pm ? '#edf7f2' : '#ffffff',
                    color: paymentMethod === pm ? '#135d47' : '#475569',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t.paymentMethods[pm] || pm}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px' }}>
              <CalendarIcon size={13} /> {t.date}
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', color: '#1a1f1d', backgroundColor: '#f8fafc', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#68736d', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px' }}>
              <Tag size={13} /> {t.description}
            </label>
            <input
              type="text"
              required
              maxLength={500}
              placeholder={t.descriptionPlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', color: '#1a1f1d', backgroundColor: '#f8fafc', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div style={{ padding: '12px 16px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', flexShrink: 0 }}>
        <button
          type="button"
          disabled={isSubmitting || !amount}
          onClick={handleSubmit}
          style={{
            width: '100%',
            height: '46px',
            backgroundColor: isGive ? '#bd3939' : '#135d47',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            fontSize: '15px',
            fontWeight: 800,
            cursor: !amount ? 'not-allowed' : 'pointer',
            opacity: !amount ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
          }}
        >
          <Check size={18} />
          {isSubmitting ? t.saving : isGive ? t.saveUdhaar(amount || 0) : t.savePayment(amount || 0)}
        </button>
      </div>
    </div>
  );
}
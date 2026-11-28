import React, { useState } from 'react';
import { 
  ArrowLeft, ArrowUpRight, ArrowDownLeft, Phone, Calendar, 
  Clock, Package, Send, MessageSquare, X, MessageCircle 
} from 'lucide-react';
import { triggerDirectMessage, formatReminderAmount } from '../utils/whatsappReminder';

const TRANSLATIONS = {
  en: {
    noPhone: 'No phone number',
    currentBalance: 'Current balance',
    toCollect: 'TO COLLECT',
    returnToCustomer: 'RETURN TO CUSTOMER',
    accountSettled: 'ALL CLEARED',
    totalReceived: 'TOTAL PAYMENTS RECEIVED',
    goodsDescription: 'GOODS TAKEN AND QUANTITY',
    history: 'TRANSACTION HISTORY',
    entries: 'entries',
    noTransactions: 'No transactions recorded yet.',
    addFirstPrompt: 'Use the buttons below to record a transaction',
    gave: 'GAVE',
    got: 'GOT',
    btnGive: 'GIVE',
    btnReceive: 'RECEIVE',
    btnSendMessage: 'Send Reminder',
    btnCall: 'Call',
    btnWhatsApp: 'WhatsApp',
    btnSMS: 'SMS',
    modalTitle: 'Send Reminder Message',
    sendPrompt: 'Choose where you want to send the reminder and payment link:',
    sendVia: 'Send via',
    defaultUdhaar: 'Udhaar given',
    defaultPayment: 'Payment received',
    openingBalance: 'Opening balance from notebook',
    transactionSaved: 'Transaction recorded successfully.',
    refreshWarning: 'Transaction recorded, but customer details could not be refreshed. Try loading again.'
  },
  bn: {
    noPhone: 'ফোন নম্বর নেই',
    currentBalance: 'বর্তমান ব্যালেন্স',
    toCollect: 'বাকি পাবেন',
    returnToCustomer: 'কাস্টমারকে ফেরত দিতে হবে',
    accountSettled: 'হিসাব পরিষ্কার',
    totalReceived: 'মোট জমা পেয়েছেন',
    goodsDescription: 'নেওয়া মাল ও পরিমাণ',
    history: 'লেনদেন বিবরণী',
    entries: 'টি লেনদেন',
    noTransactions: 'এখনো কোনো লেনদেন যুক্ত করা হয়নি।',
    addFirstPrompt: 'নিচের বাটন চেপে লেনদেন যোগ করুন',
    gave: 'উধার',
    got: 'জমা',
    btnGive: 'উধার দিন',
    btnReceive: 'টাকা জমা নিন',
    btnSendMessage: 'তাগাদা পাঠান',
    btnCall: 'কল করুন',
    btnWhatsApp: 'WhatsApp',
    btnSMS: 'SMS',
    modalTitle: 'রিমাইন্ডার মেসেজ পাঠান',
    sendPrompt: 'কোথায় তাগাদা ও পেমেন্ট লিংক পাঠাতে চান নির্বাচন করুন:',
    sendVia: 'পাঠান',
    defaultUdhaar: 'উধার দেওয়া হয়েছে',
    defaultPayment: 'টাকা জমা নেওয়া হয়েছে',
    openingBalance: 'নোটবুক থেকে প্রাথমিক বাকি',
    transactionSaved: 'লেনদেন সফলভাবে সংরক্ষণ করা হয়েছে।',
    refreshWarning: 'লেনদেন সংরক্ষিত হয়েছে, কিন্তু গ্রাহকের তথ্য আপডেট করা যায়নি। আবার চেষ্টা করুন।'
  },
  hi: {
    noPhone: 'फोन नंबर उपलब्ध नहीं',
    currentBalance: 'वर्तमान बकाया',
    toCollect: 'लेना बाकी',
    returnToCustomer: 'ग्राहक को लौटाना है',
    accountSettled: 'हिसाब चुकता',
    totalReceived: 'कुल भुगतान मिला',
    goodsDescription: 'लिया गया सामान और मात्रा',
    history: 'लेन-देन विवरण',
    entries: 'प्रविष्टियां',
    noTransactions: 'अभी तक कोई लेन-देन दर्ज नहीं है।',
    addFirstPrompt: 'नीचे दिए गए बटन से लेन-देन दर्ज करें',
    gave: 'उधार दिया',
    got: 'जमा मिला',
    btnGive: 'उधार दें',
    btnReceive: 'जमा लें',
    btnSendMessage: 'तगादा भेजें',
    btnCall: 'कॉल करें',
    btnWhatsApp: 'WhatsApp',
    btnSMS: 'SMS',
    modalTitle: 'तगादा संदेश भेजें',
    sendPrompt: 'चुनें कि आप तगादा और भुगतान लिंक कहाँ भेजना चाहते हैं:',
    sendVia: 'भेजें',
    defaultUdhaar: 'सामान उधार दिया',
    defaultPayment: 'रुपये जमा मिले',
    openingBalance: 'नोटबुक से शुरुआती बकाया',
    transactionSaved: 'लेन-देन सफलतापूर्वक दर्ज किया गया।',
    refreshWarning: 'लेन-देन दर्ज हुआ, लेकिन ग्राहक की जानकारी अपडेट नहीं हो सकी। फिर से कोशिश करें।'
  }
};

export default function CustomerAccountScreen({
  customer,
  lang,
  successMessage,
  onBack,
  onGive,
  onReceive
}) {
  const currentLang = lang || localStorage.getItem('app_lang') || 'en';
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState('whatsapp'); // 'whatsapp' | 'sms' | 'call'

  const transactions = Array.isArray(customer?.transactions) ? customer.transactions : [];
  
  // ফ্লোটিং পয়েন্ট ও ঋণাত্মক ত্রুটি রোধ
  const rawBalance = Number(customer?.balance) || 0;
  const safeBalance = Math.abs(rawBalance) < 0.01 ? 0 : rawBalance;
  const displayAmount = formatReminderAmount ? formatReminderAmount(Math.abs(safeBalance)) : Math.round(Math.abs(safeBalance));

  const totalReceived = transactions.reduce((total, transaction) => {
    const type = String(transaction.type || '').toUpperCase();
    return type === 'RECEIVE' || type === 'GOT' || type === 'PAYMENT'
      ? total + (Number(transaction.amount) || 0)
      : total;
  }, 0);

  const goodsDescription = String(customer?.goodsDescription || '').trim();
  const isDue = safeBalance > 0;
  
  const localizedSuccessMessage = successMessage === 'Transaction recorded successfully.'
    ? t.transactionSaved
    : successMessage === 'Transaction recorded, but customer details could not be refreshed. Try loading again.'
      ? t.refreshWarning
      : successMessage;

  const getLocalizedNote = (note, isGive) => {
    if (!note) return isGive ? t.defaultUdhaar : t.defaultPayment;
    const normalizedNote = String(note).trim().toLowerCase().replace(/\s+/g, ' ');
    if (normalizedNote === 'opening balance from notebook') return t.openingBalance;

    const isDefaultGive = /^(উধার দেওয়া হয়েছে|udhaar given|सामान उधार दिया|বাকি|udhaar|give)$/i.test(normalizedNote);
    const isDefaultPayment = /^(টাকা জমা নেওয়া হয়েছে|payment received|रुपये जमा मिले|জমা|payment|got|receive)$/i.test(normalizedNote);
    if (isDefaultGive || isDefaultPayment) return isGive ? t.defaultUdhaar : t.defaultPayment;

    return note;
  };

  const handleAction = async (channel) => {
    try {
      await triggerDirectMessage({
        customer,
        amount: safeBalance,
        shopName: 'Hisaab Kitaab Store',
        channel,
        lang: currentLang
      });
    } catch (e) {
      console.error('Failed to trigger message action:', e);
    }
    setShowSendModal(false);
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      backgroundColor: '#faf9f5',
      boxSizing: 'border-box'
    }}>
      {/* Top Header */}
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
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>

        <div style={{ minWidth: 0, flex: 1 }}>
          <h2 style={{
            fontSize: '17px',
            fontWeight: 800,
            color: '#1a1f1d',
            margin: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {customer?.name || 'Customer'}
          </h2>
          <div 
            onClick={() => customer?.phone && handleAction('call')}
            style={{
              fontSize: '12px',
              color: customer?.phone ? '#135d47' : '#68736d',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              marginTop: '2px',
              cursor: customer?.phone ? 'pointer' : 'default',
              width: 'fit-content'
            }}
          >
            <Phone size={11} />
            <span>{customer?.phone || t.noPhone}</span>
          </div>
        </div>
      </div>

      {localizedSuccessMessage && (
        <div style={{
          backgroundColor: '#edf7f2',
          color: '#135d47',
          padding: '8px 14px',
          fontSize: '12px',
          fontWeight: 700,
          textAlign: 'center',
          borderBottom: '1px solid #cce5d8'
        }}>
          {localizedSuccessMessage}
        </div>
      )}

      {/* Content Area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        boxSizing: 'border-box'
      }}>
        {/* Balance Card */}
        <div style={{
          backgroundColor: '#135d47',
          color: '#ffffff',
          borderRadius: '18px',
          padding: '16px 18px',
          boxShadow: '0 4px 14px rgba(19, 93, 71, 0.2)'
        }}>
          <div style={{ fontSize: '12px', color: '#c3ded4', fontWeight: 600, marginBottom: '2px' }}>
            {t.currentBalance}
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: 800,
            letterSpacing: '-0.5px',
            lineHeight: 1.1,
            marginBottom: '4px'
          }}>
            ₹{displayAmount}
          </div>
          <div style={{
            fontSize: '11px',
            color: isDue ? '#fca5a5' : safeBalance < 0 ? '#fde047' : '#86efac',
            fontWeight: 700,
            letterSpacing: '0.04em'
          }}>
            {isDue ? t.toCollect : safeBalance < 0 ? t.returnToCustomer : t.accountSettled}
          </div>
        </div>

        {/* ৩টি সরাসরি অ্যাকশন বাটন (WhatsApp, SMS, Call) */}
        {isDue && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1.2fr 1fr 1fr',
            gap: '8px'
          }}>
            {/* WhatsApp বাটন */}
            <button
              type="button"
              onClick={() => handleAction('whatsapp')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '11px 8px',
                backgroundColor: '#25D366',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.45)',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 6px 16px rgba(37, 211, 102, 0.35)'
              }}
            >
              <MessageCircle size={16} />
              <span>{t.btnWhatsApp}</span>
            </button>

            {/* SMS বাটন */}
            <button
              type="button"
              onClick={() => handleAction('sms')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '11px 8px',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.45)',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 6px 16px rgba(2, 132, 199, 0.35)'
              }}
            >
              <MessageSquare size={15} />
              <span>{t.btnSMS}</span>
            </button>

            {/* Call বাটন */}
            <button
              type="button"
              onClick={() => handleAction('call')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '11px 8px',
                backgroundColor: '#ffffff',
                color: '#135d47',
                border: '1.5px solid #135d47',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              <Phone size={15} />
              <span>{t.btnCall}</span>
            </button>
          </div>
        )}

        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #eceae3',
          borderRadius: '14px',
          padding: '10px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#68736d' }}>{t.totalReceived}</span>
          <span style={{ fontSize: '15px', fontWeight: 800, color: '#135d47' }}>
            ₹{totalReceived.toLocaleString('en-IN')}
          </span>
        </div>

        {goodsDescription && (
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid #eceae3',
            borderRadius: '14px',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px'
          }}>
            <Package size={16} color="#135d47" style={{ flexShrink: 0, marginTop: '1px' }} />
            <div>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#68736d', marginBottom: '3px' }}>
                {t.goodsDescription}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#1a1f1d', whiteSpace: 'pre-wrap' }}>
                {goodsDescription}
              </div>
            </div>
          </div>
        )}

        {/* Transaction History */}
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px'
          }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#68736d', letterSpacing: '0.04em' }}>
              {t.history}
            </span>
            <span style={{ fontSize: '11px', color: '#135d47', fontWeight: 700 }}>
              {transactions.length} {t.entries}
            </span>
          </div>

          {transactions.length === 0 ? (
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '24px 16px',
              textAlign: 'center',
              color: '#68736d',
              fontSize: '13px'
            }}>
              <Clock size={28} color="#94a3b8" style={{ marginBottom: '8px' }} />
              <div>{t.noTransactions}</div>
              <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                {t.addFirstPrompt}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {transactions.map((tr, index) => {
                const trType = String(tr.type || '').toUpperCase().trim();
                const isGive = trType === 'GIVE' || trType === 'UDHAAR';

                const formattedDate = tr.date
                  ? new Date(tr.date).toLocaleDateString(
                      currentLang === 'bn' ? 'bn-IN' : currentLang === 'hi' ? 'hi-IN' : 'en-IN',
                      { day: 'numeric', month: 'short' }
                    )
                  : 'Today';

                return (
                  <div
                    key={tr._id || index}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #eceae3',
                      borderRadius: '14px',
                      padding: '12px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1, paddingRight: '8px', overflowWrap: 'anywhere' }}>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#1a1f1d' }}>
                        {Array.isArray(tr.items) && tr.items.length > 0
                          ? tr.items.join(', ')
                          : getLocalizedNote(tr.note, isGive)}
                      </div>
                      {Array.isArray(tr.itemDetails) && tr.itemDetails.length > 0 && (
                        <div style={{ marginTop: '5px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          {tr.itemDetails.map((item, itemIndex) => (
                            <div
                              key={`${item.name}-${itemIndex}`}
                              style={{ fontSize: '11px', color: '#68736d' }}
                            >
                              {item.name}: {item.quantity} {item.unit} · ₹{Number(item.price).toLocaleString('en-IN')}
                            </div>
                          ))}
                        </div>
                      )}
                      <div style={{ fontSize: '11px', color: '#68736d', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={11} /> {formattedDate}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: isGive ? '#bd3939' : '#135d47'
                      }}>
                        ₹{Number(tr.amount).toLocaleString('en-IN')}
                      </div>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        color: isGive ? '#bd3939' : '#135d47'
                      }}>
                        {isGive ? t.gave : t.got}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Buttons (GIVE & RECEIVE) */}
      <div style={{
        padding: '12px 16px',
        backgroundColor: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '10px',
        flexShrink: 0
      }}>
        <button
          type="button"
          onClick={onGive}
          style={{
            height: '46px',
            backgroundColor: '#bd3939',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            boxShadow: '0 4px 10px rgba(189, 57, 57, 0.25)'
          }}
        >
          <ArrowUpRight size={17} />
          <span>{t.btnGive}</span>
        </button>

        <button
          type="button"
          onClick={onReceive}
          style={{
            height: '46px',
            backgroundColor: '#135d47',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            boxShadow: '0 4px 10px rgba(19, 93, 71, 0.25)'
          }}
        >
          <ArrowDownLeft size={17} />
          <span>{t.btnReceive}</span>
        </button>
      </div>

      {/* Send Message Selector Modal */}
      {showSendModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '20px',
            width: '100%',
            maxWidth: '340px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#1a1f1d' }}>
                {t.modalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowSendModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} color="#68736d" />
              </button>
            </div>

            <p style={{ fontSize: '12px', color: '#68736d', margin: '0 0 14px 0', lineHeight: 1.4 }}>
              {t.sendPrompt}
            </p>

            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '10px',
              fontSize: '12px',
              color: '#334155',
              marginBottom: '16px'
            }}>
              <div>গ্রাহক: <strong>{customer?.name}</strong></div>
              <div>ফোন: <strong>{customer?.phone || t.noPhone}</strong></div>
              <div>বকেয়া: <strong style={{ color: '#bd3939' }}>₹{displayAmount}</strong></div>
            </div>

            {/* Channels */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
              <button
                type="button"
                onClick={() => setSelectedChannel('whatsapp')}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: selectedChannel === 'whatsapp' ? '2px solid #25D366' : '1px solid #cbd5e1',
                  background: selectedChannel === 'whatsapp' ? '#f0fdf4' : '#ffffff',
                  color: selectedChannel === 'whatsapp' ? '#15803d' : '#475569',
                  fontWeight: 800,
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <MessageCircle size={22} color="#25D366" />
                WhatsApp
              </button>

              <button
                type="button"
                onClick={() => setSelectedChannel('sms')}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: selectedChannel === 'sms' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                  background: selectedChannel === 'sms' ? '#f0f9ff' : '#ffffff',
                  color: selectedChannel === 'sms' ? '#0369a1' : '#475569',
                  fontWeight: 800,
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <MessageSquare size={22} color="#0284c7" />
                Normal SMS
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAction(selectedChannel)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '12px',
                backgroundColor: selectedChannel === 'whatsapp' ? '#25D366' : '#0284c7',
                color: '#ffffff',
                border: 'none',
                fontWeight: 800,
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Send size={16} />
              {t.sendVia} {selectedChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
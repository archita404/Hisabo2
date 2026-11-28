import React, { useState, useEffect } from 'react';
import { Settings, LogOut, Mic, ArrowRight, MessageCircle, BarChart2, Edit3, TrendingUp } from 'lucide-react';
import { findPendingPromiseDueToday } from '../utils/promiseDates';

export default function HomeScreen({
  data = {},
  lang = 'en',
  translations = {},
  onNavigate,
  onRecordVoice,
  onManualEntry,
  onOpenSettings,
  onLogout,
  onRefreshData
}) {
  const { shop = {}, stats = {}, customers = [], promises = [] } = data;
  const t = translations?.[lang] || translations?.en || {};

  const [ownerName, setOwnerName] = useState(() => localStorage.getItem('shop_owner_name') || '');
  const [shopName, setShopName] = useState(() => localStorage.getItem('shop_name') || '');
  const [monthlyStats, setMonthlyStats] = useState(null);

  useEffect(() => {
    if (typeof onRefreshData === 'function') {
      onRefreshData();
    }

    // Backend /api/stats/monthly থেকে ডেটা ফেচ
    const fetchMonthlyData = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/stats/monthly', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          }
        });
        const json = await res.json();
        if (json && json.success) {
          setMonthlyStats(json.data);
        }
      } catch (err) {
        console.error('Monthly stats fetch error:', err);
      }
    };

    fetchMonthlyData();
  }, []);

  useEffect(() => {
    const savedOwner = localStorage.getItem('shop_owner_name');
    const savedShop = localStorage.getItem('shop_name');
    if (savedOwner) setOwnerName(savedOwner);
    if (savedShop) setShopName(savedShop);
  }, [shop]);

  const customerList = Array.isArray(customers) ? customers : [];
  const customerCount = customerList.length;

  const getLocalDateString = (d = new Date()) => {
    const dateObj = new Date(d);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = getLocalDateString(new Date());

  let totalToCollect = 0;
  let receivedToday = 0;
  let udhaarToday = 0;

  if (customerCount > 0) {
    totalToCollect = customerList.reduce(
      (sum, c) => sum + (Number(c.balance) > 0 ? Number(c.balance) : 0),
      0
    );

    let txReceived = 0;
    let txUdhaar = 0;
    let hasTxData = false;

    customerList.forEach((c) => {
      if (Array.isArray(c.transactions)) {
        c.transactions.forEach((tr) => {
          const trDateStr = tr.date ? getLocalDateString(tr.date) : todayStr;
          if (trDateStr === todayStr) {
            hasTxData = true;
            const tp = String(tr.type || '').toUpperCase();
            if (['RECEIVE', 'GOT', 'PAYMENT'].includes(tp)) {
              txReceived += Number(tr.amount || 0);
            } else if (['GIVE', 'UDHAAR'].includes(tp)) {
              txUdhaar += Number(tr.amount || 0);
            }
          }
        });
      }
    });

    const statReceived = Number(stats?.receivedToday) || 0;
    const statUdhaar = Number(stats?.udhaarToday) || 0;

    receivedToday = hasTxData ? Math.max(txReceived, statReceived) : statReceived;
    const grossUdhaarToday = hasTxData ? Math.max(txUdhaar, statUdhaar) : statUdhaar;
    udhaarToday = Math.max(0, grossUdhaarToday - receivedToday);
  } else {
    totalToCollect = 0;
    receivedToday = 0;
    udhaarToday = 0;
  }

  const todayPromise = findPendingPromiseDueToday(promises);

  return (
    <div
      className="screen-content"
      style={{
        width: '100%',
        padding: '12px 14px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}
    >
      {/* Top Shop Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <span style={{
          fontSize: 'clamp(15px, 4.5vw, 17px)',
          fontWeight: 800,
          color: 'var(--color-ink, #1a1f1d)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          minWidth: 0,
          flex: 1,
          marginRight: '8px'
        }}>
          {shopName || 'My Kirana Store'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            onClick={onLogout}
            style={{
              width: '32px',
              height: '32px',
              border: '1px solid var(--color-border)',
              borderRadius: '10px',
              background: 'var(--color-card)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            type="button"
            aria-label={t.accountSignOut || 'Sign out'}
            title={t.accountSignOut || 'Sign out'}
          >
            <LogOut size={18} color="var(--color-ink, #1a1f1d)" />
          </button>
          <button
            onClick={onOpenSettings}
            style={{
              width: '32px',
              height: '32px',
              border: '1px solid var(--color-border)',
              borderRadius: '10px',
              background: 'var(--color-card)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            type="button"
            aria-label={t.settings || 'Settings'}
            title={t.settings || 'Settings'}
          >
            <Settings size={20} color="var(--color-ink, #1a1f1d)" />
          </button>
        </div>
      </div>

      {/* Greeting Title */}
      <h1 style={{
        fontSize: 'clamp(20px, 6vw, 24px)',
        fontWeight: 800,
        color: 'var(--color-ink, #1a1f1d)',
        margin: '0',
        letterSpacing: '-0.4px',
        lineHeight: 1.2
      }}>
        {t.greeting ? t.greeting(ownerName || 'Friend') : `Namaste, ${ownerName || 'Friend'}.`}
      </h1>

      {/* Hero Green Khata Card */}
      <div
        className="card hero-green"
        style={{
          backgroundColor: '#135d47',
          borderRadius: '20px',
          padding: '16px 14px',
          color: '#ffffff',
          cursor: 'pointer',
          width: '100%',
          boxSizing: 'border-box',
          margin: 0
        }}
        onClick={() => onNavigate && onNavigate('customer_khata')}
      >
        <div style={{ fontSize: '12px', color: '#c3ded4', fontWeight: 500, marginBottom: '2px' }}>
          {t.customersOwe || 'Customers owe you'}
        </div>
        <div style={{
          fontSize: 'clamp(26px, 8vw, 34px)',
          fontWeight: 800,
          letterSpacing: '-0.5px',
          lineHeight: 1.15,
          marginBottom: '8px'
        }}>
          ₹{totalToCollect.toLocaleString('en-IN')}
        </div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '6px'
        }}>
          <span style={{ fontSize: '11px', color: '#c3ded4' }}>
            {t.acrossCustomers ? t.acrossCustomers(customerCount) : `Across ${customerCount} customers`}
          </span>
          <span style={{
            fontSize: '12px',
            fontWeight: 700,
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            flexShrink: 0
          }}>
            {t.viewKhata || 'View khata'} <ArrowRight size={13} />
          </span>
        </div>
      </div>

      {/* Today's Cash & Udhaar Split Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '8px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div className="card" style={{
          padding: '10px 12px',
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #eceae3',
          margin: 0,
          minWidth: 0
        }}>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #68736d)', marginBottom: '2px' }}>
            {t.receivedToday || 'Received today'}
          </div>
          <div style={{
            fontSize: 'clamp(15px, 4.5vw, 18px)',
            fontWeight: 800,
            color: 'var(--color-brand, #135d47)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            ₹{receivedToday.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="card" style={{
          padding: '10px 12px',
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #eceae3',
          margin: 0,
          minWidth: 0
        }}>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #68736d)', marginBottom: '2px' }}>
            {t.udhaarToday || 'Udhaar today'}
          </div>
          <div style={{
            fontSize: 'clamp(15px, 4.5vw, 18px)',
            fontWeight: 800,
            color: '#bd3939',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            ₹{udhaarToday.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Quick Entry Section */}
      <div style={{
        backgroundColor: '#edf5f0',
        borderRadius: '16px',
        padding: '12px',
        border: '1px solid #dbeae0',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#135d47', marginBottom: '2px', minWidth: 0 }}>
          <Mic size={16} />
          <span style={{ fontSize: '13px', fontWeight: 700, minWidth: 0 }}>
            {t.tapAndSpeak || 'New entry? Tap & Speak.'}
          </span>
        </div>

        <div style={{
          fontSize: '11px',
          color: 'var(--color-ink-muted, #68736d)',
          fontStyle: 'italic',
          marginBottom: '10px'
        }}>
          {t.exampleSpeech || '“Rahul took rice for ₹350...”'}
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <button
            type="button"
            onClick={() => {
              if (typeof onRecordVoice === 'function') onRecordVoice();
              else if (typeof onNavigate === 'function') onNavigate('shop_memory');
            }}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: '42px',
              fontSize: 'clamp(12px, 3.4vw, 14px)',
              fontWeight: 700,
              backgroundColor: '#135d47',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: '0 8px',
              whiteSpace: 'normal',
              lineHeight: 1.2,
              textAlign: 'center',
              boxSizing: 'border-box'
            }}
          >
            {t.recordShopMemory || 'Record a shop memory'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof onManualEntry === 'function') onManualEntry();
              else if (typeof onNavigate === 'function') onNavigate('customer_khata');
            }}
            title={t.manualEntry || 'Manual entry'}
            style={{
              width: '42px',
              height: '42px',
              minWidth: '42px',
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#135d47',
              flexShrink: 0,
              padding: 0,
              boxSizing: 'border-box'
            }}
          >
            <Edit3 size={17} />
          </button>
        </div>
      </div>

      {/* Promises Today Section */}
      <div style={{ width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-ink-muted, #68736d)', letterSpacing: '0.04em' }}>
            {t.promisesToday || 'PROMISES TODAY'}
          </span>
        </div>

        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            cursor: 'pointer',
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #eceae3',
            width: '100%',
            boxSizing: 'border-box',
            margin: 0
          }}
          onClick={() => onNavigate && onNavigate('promises')}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--color-ink, #1a1f1d)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {todayPromise?.customerName || (t.noPromisesToday || 'No promises due today.')}
            </div>
            {todayPromise && (
              <div style={{ fontSize: '11px', color: 'var(--color-ink-muted, #68736d)', marginTop: '1px' }}>
                {t.promisedToday || 'Promised today'}
              </div>
            )}
          </div>
          {todayPromise && (
            <div style={{
              fontSize: '15px',
              fontWeight: 800,
              color: 'var(--color-brand, #135d47)',
              flexShrink: 0,
              marginLeft: '8px'
            }}>
              ₹{Number(todayPromise.amount).toLocaleString('en-IN')}
            </div>
          )}
        </div>
      </div>

      {/* New: Month End Sales Stats Section */}
      <div style={{ width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
          <TrendingUp size={13} color="var(--color-ink-muted, #68736d)" />
          <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-ink-muted, #68736d)', letterSpacing: '0.04em' }}>
            MONTHLY SALES & COLLECTION
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <div style={{
            padding: '10px 12px',
            backgroundColor: '#f8fafc',
            borderRadius: '14px',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px' }}>This Month Sales</div>
            <div style={{ fontSize: 'clamp(14px, 4vw, 17px)', fontWeight: 800, color: '#0f172a' }}>
              ₹{Number(monthlyStats?.totalSales || 0).toLocaleString('en-IN')}
            </div>
          </div>

          <div style={{
            padding: '10px 12px',
            backgroundColor: '#f0fdf4',
            borderRadius: '14px',
            border: '1px solid #bbf7d0'
          }}>
            <div style={{ fontSize: '11px', color: '#166534', marginBottom: '2px' }}>Total Recovered</div>
            <div style={{ fontSize: 'clamp(14px, 4vw, 17px)', fontWeight: 800, color: '#15803d' }}>
              ₹{Number(monthlyStats?.totalReceived || 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </div>

      {/* Daily Overview Link */}
      <button
        onClick={() => onNavigate && onNavigate('customer_khata')}
        type="button"
        style={{
          background: 'none',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          color: '#135d47',
          fontSize: '13px',
          fontWeight: 700,
          cursor: 'pointer',
          padding: '4px 0',
          marginTop: '2px'
        }}
      >
        <BarChart2 size={16} />
        <span>{t.seeDailyOverview || 'See your daily overview'}</span>
        <ArrowRight size={13} />
      </button>

      <button
        type="button"
        onClick={() => onNavigate && onNavigate('ask_hisaab')}
        aria-label="Ask Hisabo AI"
        title="Ask Hisabo AI"
        onMouseEnter={(event) => {
          event.currentTarget.style.background = 'var(--color-brand)';
          event.currentTarget.style.color = '#ffffff';
          event.currentTarget.style.boxShadow = '0 6px 18px rgba(19, 93, 71, 0.28)';
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.background = '#ffffff';
          event.currentTarget.style.color = 'var(--color-brand)';
          event.currentTarget.style.boxShadow = '0 3px 10px rgba(27, 46, 37, 0.16)';
        }}
        onPointerDown={(event) => {
          event.currentTarget.style.transform = 'scale(0.96)';
        }}
        onPointerUp={(event) => {
          event.currentTarget.style.transform = 'scale(1)';
        }}
        style={{
          position: 'fixed',
          right: 'max(14px, calc((100vw - 390px) / 2 + 14px))',
          bottom: 'calc(60px + env(safe-area-inset-bottom, 0px) + 12px)',
          zIndex: 40,
          width: '50px',
          height: '50px',
          border: '1px solid #cfe0d7',
          borderRadius: '50%',
          background: '#ffffff',
          color: 'var(--color-brand)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
          boxShadow: '0 3px 10px rgba(27, 46, 37, 0.16)',
          transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease'
        }}
      >
        <MessageCircle size={23} strokeWidth={2.2} />
      </button>
    </div>
  );
}
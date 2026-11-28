import React, { useState } from 'react';
import { Plus, Search, ArrowRight, UserPlus, Mic } from 'lucide-react';

export default function CustomerKhataScreen({
  customers = [],
  totalToCollect = 18450,
  onSelectCustomer,
  onAddCustomer,
  onOpenShopMemory,
  isEmptyState = false
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' or 'balance'

  if (isEmptyState || customers.length === 0) {
    return (
      <div className="screen-content" style={{ justifyContent: 'space-between' }}>
        <div>
          <div className="header-bar">
            <h1 className="header-title">Customer khata</h1>
          </div>

          <div style={{ textAlign: 'center', padding: '36px 12px 20px 12px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: '#edf5f0',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px',
              color: 'var(--color-brand)'
            }}>
              <Search size={30} />
            </div>

            <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '8px' }}>
              A fresh page for your shop.
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--color-ink-muted)', lineHeight: 1.5, marginBottom: '20px' }}>
              Start with one customer. Add what they owe, or record their first transaction.
            </p>

            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: '16px',
              textAlign: 'left',
              fontSize: '12px',
              color: 'var(--color-ink-muted)',
              lineHeight: 1.5
            }}>
              <strong style={{ color: 'var(--color-ink)', display: 'block', marginBottom: '4px' }}>
                No need to copy the whole notebook.
              </strong>
              Add customers as they visit. You can enter an opening balance when you create their khata.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button className="btn-primary" onClick={onAddCustomer}>
            Add your first customer
          </button>
          <button className="btn-secondary" onClick={onOpenShopMemory}>
            Speak a shop memory
          </button>
        </div>
      </div>
    );
  }

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.mobile && c.mobile.includes(searchTerm));
    if (filter === 'balance') {
      return matchesSearch && c.balance > 0;
    }
    return matchesSearch;
  });

  return (
    <div className="screen-content">
      {/* Top Header */}
      <div className="header-bar">
        <h1 className="header-title">Customer khata</h1>
        <button className="icon-btn" onClick={onAddCustomer} aria-label="Add customer">
          <Plus size={24} color="var(--color-brand)" strokeWidth={2.2} />
        </button>
      </div>

      {/* Search Input Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-input-border)',
        borderRadius: 'var(--radius-lg)',
        padding: '0 14px',
        height: '46px',
        marginBottom: '14px'
      }}>
        <Search size={18} color="var(--color-ink-muted)" />
        <input
          type="text"
          placeholder="Search name or mobile"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            border: 'none',
            outline: 'none',
            fontSize: '14px',
            color: 'var(--color-ink)',
            width: '100%',
            fontFamily: 'inherit',
            background: 'transparent'
          }}
        />
      </div>

      {/* Summary Banner Card */}
      <div style={{
        backgroundColor: '#edf5f0',
        borderRadius: 'var(--radius-lg)',
        padding: '14px 16px',
        marginBottom: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)', marginBottom: '2px' }}>
            Total to collect
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
            24 customers • last synced just now
          </div>
        </div>
        <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-brand)' }}>
          ₹{totalToCollect.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          onClick={() => setFilter('all')}
          style={{
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: filter === 'all' ? '#d8e6dc' : 'transparent',
            color: filter === 'all' ? 'var(--color-brand)' : 'var(--color-ink-muted)'
          }}
        >
          All 24
        </button>
        <button
          onClick={() => setFilter('balance')}
          style={{
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: filter === 'balance' ? '#d8e6dc' : 'transparent',
            color: filter === 'balance' ? 'var(--color-brand)' : 'var(--color-ink-muted)'
          }}
        >
          With balance
        </button>
      </div>

      {/* Customer List Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', letterSpacing: '0.04em' }}>
          CUSTOMERS
        </span>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)' }}>
          A-Z
        </span>
      </div>

      {/* Customer List Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
        {filteredCustomers.map((customer) => (
          <div
            key={customer.id}
            onClick={() => onSelectCustomer(customer)}
            className="card"
            style={{
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 0,
              cursor: 'pointer'
            }}
          >
            <div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)' }}>
                {customer.name}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginTop: '2px' }}>
                {customer.promise ? `${customer.promise.amount ? `₹${customer.promise.amount} promised today` : customer.promise.display}` :
                  customer.lastPayment ? `Last payment • ${customer.lastPayment}` :
                  customer.lastEntry ? `Last entry • ${customer.lastEntry}` : 'Regular customer'}
              </div>
            </div>

            <div style={{
              fontSize: '17px',
              fontWeight: 800,
              color: customer.balance > 0 ? '#bd3939' : 'var(--color-brand)'
            }}>
              ₹{Math.max(0, customer.balance).toLocaleString('en-IN')}
            </div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: 'auto', padding: '12px 0' }}>
        <span style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
          Udhaar is money customers owe you.
        </span>
      </div>
    </div>
  );
}

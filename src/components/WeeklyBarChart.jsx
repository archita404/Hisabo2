import React from 'react';

export default function WeeklyBarChart({ 
  data = [
    { day: 'Mon', cash: 1200, udhaar: 400 },
    { day: 'Tue', cash: 1800, udhaar: 750 },
    { day: 'Wed', cash: 950,  udhaar: 300 },
    { day: 'Thu', cash: 2100, udhaar: 900 },
    { day: 'Fri', cash: 1600, udhaar: 500 },
    { day: 'Sat', cash: 2400, udhaar: 1100 },
    { day: 'Sun', cash: 2800, udhaar: 350 }
  ] 
}) {
  const maxVal = Math.max(...data.map(d => Math.max(d.cash, d.udhaar)), 3000);

  return (
    <div className="p-4 rounded-2xl border" style={{ backgroundColor: '#ffffff', borderColor: '#e5efe8' }}>
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-sm" style={{ color: '#1b2e25' }}>7-Day Collections vs Udhaar</h4>
        <div className="flex items-center gap-3 text-[11px] font-medium">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#135d47' }} />
            <span style={{ color: '#1b2e25' }}>Cash</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#e05347' }} />
            <span style={{ color: '#1b2e25' }}>Udhaar</span>
          </div>
        </div>
      </div>

      <div className="flex items-end justify-between h-36 pt-4 gap-2">
        {data.map((item, idx) => {
          const cashHeight = (item.cash / maxVal) * 100;
          const udhaarHeight = (item.udhaar / maxVal) * 100;

          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <div className="w-full flex items-end justify-center gap-1 h-28">
                {/* Cash Bar */}
                <div 
                  className="w-2.5 rounded-t transition-all duration-300"
                  style={{ height: `${cashHeight}%`, backgroundColor: '#135d47' }}
                  title={`Cash: ₹${item.cash}`}
                />
                {/* Udhaar Bar */}
                <div 
                  className="w-2.5 rounded-t transition-all duration-300"
                  style={{ height: `${udhaarHeight}%`, backgroundColor: '#e05347' }}
                  title={`Udhaar: ₹${item.udhaar}`}
                />
              </div>
              <span className="text-[10px] font-semibold text-gray-500">{item.day}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
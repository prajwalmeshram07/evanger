import React from 'react';
import DashboardLayout from '../layouts/DashboardLayout';

const Analytics = () => {
  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Global Analytics</h1>
            <p className="text-sm text-gray-500">Real-time attendance and departmental performance tracking.</p>
          </div>
          <div className="flex gap-4">
             <button className="bg-[#f4f3f0] border border-gray-200 text-brand-dark px-4 py-2 rounded-xl text-sm font-bold shadow-sm flex items-center hover:bg-gray-100">
               📅 Last 30 Days
             </button>
             <button className="bg-brand-dark text-white px-4 py-2 rounded-xl text-sm font-bold shadow-sm flex items-center hover:bg-opacity-90">
               ⬇ Export PDF
             </button>
          </div>
        </div>

        {/* Top Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-[#fbfaf8] border border-gray-200 rounded-3xl p-6 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-brand-dark text-white rounded-xl flex items-center justify-center">👥</div>
              <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-1 rounded">+12.4%</span>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">TOTAL ATTENDANCE</p>
            <h2 className="text-3xl font-bold text-brand-dark">12,842</h2>
          </div>
          
          <div className="bg-[#fbfaf8] border border-gray-200 rounded-3xl p-6 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-gray-200 text-gray-600 rounded-xl flex items-center justify-center">⏱️</div>
              <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-1 rounded">Stable</span>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">PEAK TRAFFIC TIME</p>
            <h2 className="text-3xl font-bold text-brand-dark">14:00 - 16:30</h2>
          </div>

          <div className="bg-[#fbfaf8] border border-gray-200 rounded-3xl p-6 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-brand-dark text-white rounded-xl flex items-center justify-center">⭐</div>
              <span className="bg-red-100 text-red-600 text-[10px] font-bold px-2 py-1 rounded">Trending</span>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">TOP DEPARTMENT</p>
            <h2 className="text-3xl font-bold text-brand-dark">Logistics</h2>
          </div>

          <div className="bg-[#fbfaf8] border border-gray-200 rounded-3xl p-6 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-green-100 text-green-700 rounded-xl flex items-center justify-center">💵</div>
              <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-1 rounded">↑ $8.2k</span>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">TOTAL REVENUE</p>
            <h2 className="text-3xl font-bold text-brand-dark">$492,000</h2>
          </div>
        </div>

        {/* Middle Section: Chart and Share */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
           {/* Chart */}
           <div className="lg:col-span-2 bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-xl font-bold text-brand-dark mb-1">Attendance Trends</h3>
                  <p className="text-sm text-gray-500">Daily check-in volume across all entrance points.</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold text-gray-500">
                  <div className="flex items-center"><span className="w-2.5 h-2.5 bg-brand-dark rounded-full mr-2"></span> Current</div>
                  <div className="flex items-center"><span className="w-2.5 h-2.5 bg-gray-300 rounded-full mr-2"></span> Predicted</div>
                </div>
              </div>
              
              {/* Fake SVG Chart */}
              <div className="h-56 relative border-b border-gray-100 flex items-end">
                <svg viewBox="0 0 1000 200" className="w-full h-full preserve-aspect-ratio-none">
                  <path d="M 0,200 L 0,160 Q 250,50 400,120 T 700,40 T 1000,100 L 1000,200 Z" fill="#e8e6e1" opacity="0.3"/>
                  <path d="M 0,160 Q 250,50 400,120 T 700,40 T 1000,100" fill="none" stroke="#1a221b" strokeWidth="4"/>
                  
                  <path d="M 0,180 Q 250,150 400,160 T 700,140 T 1000,150" fill="none" stroke="#d1d5db" strokeWidth="3" strokeDasharray="8 8"/>
                </svg>
              </div>
              <div className="flex justify-between mt-4 text-xs font-bold text-gray-400 px-2">
                <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
              </div>
           </div>

           {/* Department Share */}
           <div className="bg-[#fbfaf8] border border-gray-200 rounded-3xl p-8 shadow-sm flex flex-col">
              <h3 className="text-xl font-bold text-brand-dark mb-8">Departmental Share</h3>
              
              <div className="space-y-6 flex-1">
                <div>
                  <div className="flex justify-between text-sm font-bold text-brand-dark mb-2">
                    <span>Logistics</span><span>42%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-brand-dark h-2 rounded-full" style={{width: '42%'}}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm font-bold text-brand-dark mb-2">
                    <span>Marketing</span><span>28%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-gray-500 h-2 rounded-full" style={{width: '28%'}}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm font-bold text-brand-dark mb-2">
                    <span>Technology</span><span>18%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-gray-400 h-2 rounded-full" style={{width: '18%'}}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm font-bold text-brand-dark mb-2">
                    <span>Hospitality</span><span>12%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-[#475b4b] h-2 rounded-full" style={{width: '12%'}}></div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200 flex items-center gap-4">
                <div className="w-12 h-12 bg-[#d4e4ce] rounded-full flex items-center justify-center text-xl">⚡</div>
                <p className="text-xs font-medium text-gray-500 flex-1">Most active in the last 2 hours.</p>
              </div>
           </div>
        </div>

        {/* Heatmap / Grid Area */}
        <div className="bg-white border border-gray-200 rounded-3xl p-8 mb-8 shadow-sm">
           <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-bold text-brand-dark mb-1">Check-in Efficiency</h3>
                <p className="text-sm text-gray-500">Average registration processing time per station.</p>
              </div>
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button className="px-4 py-1.5 text-xs font-bold rounded bg-white shadow-sm text-brand-dark">Station Grid</button>
                <button className="px-4 py-1.5 text-xs font-bold rounded text-gray-500 hover:text-brand-dark">Timeline View</button>
              </div>
           </div>
           
           <div className="grid grid-cols-12 gap-2 mb-4">
              {/* Generate random shades of green/grey for the heatmap */}
              {Array.from({length: 24}).map((_, i) => {
                 const opacity = Math.max(0.1, Math.random());
                 return (
                   <div key={i} className="aspect-square rounded" style={{backgroundColor: `rgba(26, 34, 27, ${opacity})`}}></div>
                 );
              })}
           </div>
           
           <div className="flex justify-end items-center gap-2 text-xs text-gray-400 font-bold">
             <span>Slowest</span>
             <div className="flex gap-1">
               <div className="w-3 h-3 bg-brand-dark rounded-sm opacity-100"></div>
               <div className="w-3 h-3 bg-brand-dark rounded-sm opacity-60"></div>
               <div className="w-3 h-3 bg-brand-dark rounded-sm opacity-30"></div>
               <div className="w-3 h-3 bg-brand-dark rounded-sm opacity-10"></div>
             </div>
             <span>Fastest</span>
           </div>
        </div>

        {/* Live Transaction Log */}
        <div className="bg-[#fbfaf8] border border-gray-200 rounded-3xl p-8 shadow-sm">
           <div className="flex justify-between items-center mb-8">
             <h3 className="text-xl font-bold text-brand-dark">Live Transaction Log</h3>
             <div className="flex gap-4">
               <button className="text-sm font-bold text-gray-500 flex items-center hover:text-brand-dark"><span className="mr-1">≡</span> Filter</button>
               <button className="text-sm font-bold text-gray-500 flex items-center hover:text-brand-dark"><span className="mr-1">🔍</span> Find</button>
             </div>
           </div>

           <table className="w-full text-left">
             <thead>
               <tr className="border-b border-gray-200 text-xs text-gray-400 font-bold tracking-widest uppercase">
                 <th className="pb-4 font-bold">PARTICIPANT</th>
                 <th className="pb-4 font-bold">TYPE</th>
                 <th className="pb-4 font-bold">STATUS</th>
                 <th className="pb-4 font-bold">GATE</th>
                 <th className="pb-4 font-bold text-right">VALUE</th>
               </tr>
             </thead>
             <tbody className="text-sm divide-y divide-gray-100">
               <tr>
                 <td className="py-4">
                   <div className="flex items-center gap-3">
                     <div className="w-8 h-8 rounded-full bg-green-100 text-green-800 flex items-center justify-center font-bold text-xs">JD</div>
                     <div>
                       <p className="font-bold text-brand-dark leading-tight">Julianne Devis</p>
                       <p className="text-xs text-gray-500">j.devis@example.com</p>
                     </div>
                   </div>
                 </td>
                 <td className="py-4 text-gray-600">VIP Pass</td>
                 <td className="py-4"><span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-bold rounded">Checked In</span></td>
                 <td className="py-4 text-gray-600">North Gate A</td>
                 <td className="py-4 text-right font-bold text-brand-dark">$2,400.00</td>
               </tr>
               <tr>
                 <td className="py-4">
                   <div className="flex items-center gap-3">
                     <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center font-bold text-xs">MM</div>
                     <div>
                       <p className="font-bold text-brand-dark leading-tight">Marcus Miller</p>
                       <p className="text-xs text-gray-500">m.miller@corp.net</p>
                     </div>
                   </div>
                 </td>
                 <td className="py-4 text-gray-600">Standard</td>
                 <td className="py-4"><span className="px-2 py-1 bg-gray-200 text-gray-600 text-xs font-bold rounded">Pending</span></td>
                 <td className="py-4 text-gray-600">South Gate C</td>
                 <td className="py-4 text-right font-bold text-brand-dark">$850.00</td>
               </tr>
               <tr>
                 <td className="py-4">
                   <div className="flex items-center gap-3">
                     <div className="w-8 h-8 rounded-full bg-green-100 text-green-800 flex items-center justify-center font-bold text-xs">SK</div>
                     <div>
                       <p className="font-bold text-brand-dark leading-tight">Sarah Kensley</p>
                       <p className="text-xs text-gray-500">sarah.k@edu.uk</p>
                     </div>
                   </div>
                 </td>
                 <td className="py-4 text-gray-600">Early Bird</td>
                 <td className="py-4"><span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-bold rounded">Checked In</span></td>
                 <td className="py-4 text-gray-600">Main Plaza</td>
                 <td className="py-4 text-right font-bold text-brand-dark">$450.00</td>
               </tr>
             </tbody>
           </table>

           <div className="mt-6 pt-6 border-t border-gray-200 flex justify-between items-center text-xs font-bold text-gray-500">
             <span>Showing 3 of 1,240 entries</span>
             <div className="flex gap-2">
               <button className="w-8 h-8 flex items-center justify-center rounded border border-gray-200 bg-white hover:bg-gray-50">{'<'}</button>
               <button className="w-8 h-8 flex items-center justify-center rounded border border-gray-200 bg-white hover:bg-gray-50">{'>'}</button>
             </div>
           </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Analytics;

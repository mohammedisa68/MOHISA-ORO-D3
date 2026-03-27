
import React, { useState, useEffect } from 'react';
import { Language, Transaction } from '../types';

interface WalletSectionProps {
  language: Language;
}

type Currency = 'ETB' | 'USD' | 'EUR';

const WalletSection: React.FC<WalletSectionProps> = ({ language }) => {
  const [balance, setBalance] = useState(1250.00); // Base balance in ETB
  const [activeTab, setActiveTab] = useState<'deposit' | 'gift' | 'history'>('deposit');
  const [selectedMethod, setSelectedMethod] = useState<'telebirr' | 'mastercard' | 'paypal' | 'coin' | null>(null);
  
  // Currency State - initialize from localStorage if available, else ETB
  const [currency, setCurrency] = useState<Currency>(() => {
    const saved = localStorage.getItem('mohisa_currency');
    return (saved === 'USD' || saved === 'EUR' || saved === 'ETB') ? saved : 'ETB';
  });

  // Persist currency choice
  useEffect(() => {
    localStorage.setItem('mohisa_currency', currency);
  }, [currency]);

  // Exchange Rates (Base: ETB)
  const RATES: Record<Currency, number> = {
    ETB: 1,
    USD: 0.0083, // ~120 ETB
    EUR: 0.0076  // ~131 ETB
  };

  // Convert ETB to selected currency
  const convert = (val: number) => (val * RATES[currency]).toFixed(2);
  
  // Convert input (in selected currency) to ETB for storage
  const convertToBase = (val: number) => val / RATES[currency];

  // Forms
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [giftCode, setGiftCode] = useState('');

  const getT = (lang: Language) => {
    const base = {
      om: {
        balance: "Madaallii Mohisa Wallet",
        deposit: "Maallaqa Galchuu",
        gift: "Kennaa / Gift",
        history: "Seenaa",
        methodSelect: "Karaa kaffaltii filadhu:",
        payWith: "Kaffali karaa",
        enterAmount: `Hanga Maallaqaa (${currency})`,
        enterPhone: "Lakkoofsa Bilbilaa",
        process: "Raawwadhu",
        connectSocial: "Social Media Wal-qabsiisi",
        receiveGifts: "Kennaa Fudhachuuf",
        sendGift: "Kennaa Erguuf",
        socialDesc: "TikTok, Facebook ykn YouTube kee wal-qabsiisuun kennaa kallattiin 'Mohisa Wallet' keessatti fudhadhu.",
        connectBtn: "Wal-qabsiisi (Connect)",
        redeem: "Gift Code Galchi",
        redeemBtn: "Fudhadhu",
        successMsg: "Milkaa'inaan raawwatameera!",
        mockNote: "Kuni simuleeshinii (agarsiistuu) dha.",
        currencyLabel: "Gosa Maallaqaa"
      },
      en: {
        balance: "Mohisa Wallet Balance",
        deposit: "Deposit Funds",
        gift: "Gifts & Rewards",
        history: "History",
        methodSelect: "Select Payment Method:",
        payWith: "Pay with",
        enterAmount: `Amount (${currency})`,
        enterPhone: "Phone Number",
        process: "Process Payment",
        connectSocial: "Connect Social Media",
        receiveGifts: "To Receive Gifts",
        sendGift: "To Send Gifts",
        socialDesc: "Connect your TikTok, Facebook or YouTube to receive gifts directly into Mohisa Wallet.",
        connectBtn: "Connect Now",
        redeem: "Enter Gift Code",
        redeemBtn: "Redeem",
        successMsg: "Transaction Successful!",
        mockNote: "This is a simulation.",
        currencyLabel: "Currency"
      }
    };
    return (base as any)[lang] || base.en;
  };
  const t = getT(language);

  // Mock Transactions (Base amounts in ETB)
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: '1', type: 'deposit', amount: 500, method: 'telebirr', date: '2025-01-10', status: 'completed', description: 'Telebirr Deposit' },
    { id: '2', type: 'gift_received', amount: 250, method: 'system', date: '2025-01-12', status: 'completed', description: 'TikTok Gift' },
    { id: '3', type: 'gift_sent', amount: 100, method: 'coin', date: '2025-01-15', status: 'completed', description: 'Gift to @Abdi' },
  ]);

  const handleProcess = () => {
    if(!amount) return;
    const inputAmount = parseFloat(amount);
    if (isNaN(inputAmount)) return;

    // Convert input amount to base ETB for storage
    const baseAmount = convertToBase(inputAmount);

    // Add to transaction history
    const newTx: Transaction = {
        id: Date.now().toString(),
        type: 'deposit',
        amount: baseAmount, // Store in ETB
        method: selectedMethod || 'system',
        date: new Date().toISOString().split('T')[0],
        status: 'completed',
        description: `${selectedMethod?.toUpperCase()} Deposit`
    };

    setTransactions(prev => [newTx, ...prev]);
    setBalance(prev => prev + baseAmount);
    
    alert(`${t.successMsg} ${amount} ${currency} via ${selectedMethod?.toUpperCase()}`);
    
    setAmount('');
    setSelectedMethod(null);
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in">
      {/* Wallet Header Card */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 p-6 rounded-2xl text-white mb-8 shadow-lg relative overflow-hidden">
        {/* Decorative Blur */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
        
        {/* Currency Selector */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
            <span className="text-xs text-gray-400 font-bold uppercase hidden sm:block">{t.currencyLabel}</span>
            <select 
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="bg-white/10 backdrop-blur-md text-white border border-white/20 rounded-lg px-2 py-1 text-xs font-bold outline-none cursor-pointer hover:bg-white/20 focus:ring-2 focus:ring-yellow-500 transition-all appearance-none pl-3 pr-8"
                style={{backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .7em top 50%', backgroundSize: '.65em auto'}}
            >
                <option value="ETB" className="text-black bg-white">🇪🇹 ETB</option>
                <option value="USD" className="text-black bg-white">🇺🇸 USD</option>
                <option value="EUR" className="text-black bg-white">🇪🇺 EUR</option>
            </select>
        </div>

        <div className="relative z-10 mt-6 sm:mt-0">
          <p className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-2">{t.balance}</p>
          <h2 className="text-4xl font-black flex items-baseline gap-2">
            {convert(balance)} <span className="text-xl text-yellow-400">{currency}</span>
          </h2>
          <div className="mt-4 flex gap-2">
             <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-mono">ID: MH-882910</span>
             <span className="bg-green-500/20 text-green-300 px-3 py-1 rounded-full text-xs font-bold">Active</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-gray-50 p-1 rounded-xl">
        {['deposit', 'gift', 'history'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all capitalize ${
              activeTab === tab ? 'bg-white text-black shadow-md' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {(t as any)[tab]}
          </button>
        ))}
      </div>

      {/* DEPOSIT TAB */}
      {activeTab === 'deposit' && (
        <div className="animate-slide-up">
           <h3 className="font-bold text-gray-700 mb-4">{t.methodSelect}</h3>
           
           <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { id: 'telebirr', name: 'Telebirr', color: 'bg-blue-500' },
                { id: 'mastercard', name: 'MasterCard', color: 'bg-red-500' },
                { id: 'paypal', name: 'PayPal', color: 'bg-blue-700' },
                { id: 'coin', name: 'Coin Gift', color: 'bg-yellow-500' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedMethod(m.id as any)}
                  className={`p-4 rounded-xl flex flex-col items-center justify-center gap-2 border-2 transition-all ${
                    selectedMethod === m.id ? 'border-black bg-gray-50' : 'border-gray-100 hover:border-gray-300'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full ${m.color}`}></div>
                  <span className="text-xs font-bold">{m.name}</span>
                </button>
              ))}
           </div>

           {selectedMethod && (
             <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                <h4 className="font-bold mb-4">{t.payWith} {selectedMethod.toUpperCase()}</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">{t.enterAmount}</label>
                    <input 
                      type="number" 
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder={`0.00 ${currency}`}
                      className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-black outline-none" 
                    />
                  </div>
                  {selectedMethod === 'telebirr' && (
                     <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">{t.enterPhone}</label>
                      <input 
                        type="tel" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="09..."
                        className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-black outline-none" 
                      />
                    </div>
                  )}
                  <button 
                    onClick={handleProcess}
                    className="w-full bg-black text-white font-bold py-4 rounded-xl hover:bg-gray-800 transition-colors"
                  >
                    {t.process}
                  </button>
                  <p className="text-center text-xs text-gray-400">{t.mockNote}</p>
                </div>
             </div>
           )}
        </div>
      )}

      {/* GIFT TAB */}
      {activeTab === 'gift' && (
        <div className="animate-slide-up space-y-6">
           {/* Social Connect */}
           <div className="bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 p-[2px] rounded-2xl">
              <div className="bg-white p-5 rounded-2xl h-full">
                <h3 className="font-bold text-lg mb-2">🎁 {t.connectSocial}</h3>
                <p className="text-gray-600 text-sm mb-4">{t.socialDesc}</p>
                <div className="flex gap-2 justify-center mb-4">
                   <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center font-bold">Tk</div>
                   <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">Fb</div>
                   <div className="w-10 h-10 bg-red-600 text-white rounded-full flex items-center justify-center font-bold">Yt</div>
                </div>
                <button className="w-full bg-gray-900 text-white font-bold py-2 rounded-lg text-sm hover:scale-[1.02] transition-transform">
                   {t.connectBtn}
                </button>
              </div>
           </div>

           {/* Redeem Code */}
           <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200">
              <h3 className="font-bold text-sm mb-3">{t.redeem}</h3>
              <div className="flex gap-2">
                 <input 
                   type="text" 
                   value={giftCode}
                   onChange={(e) => setGiftCode(e.target.value)}
                   placeholder="MOHISA-GIFT-XXXX"
                   className="flex-1 p-3 border rounded-lg uppercase tracking-widest text-sm focus:outline-none focus:border-purple-500"
                 />
                 <button 
                   onClick={() => { if(giftCode) alert("Code Redeemed!"); setGiftCode(''); }}
                   className="bg-purple-600 text-white px-6 rounded-lg font-bold text-sm"
                 >
                   {t.redeemBtn}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* HISTORY TAB */}
      {activeTab === 'history' && (
         <div className="animate-slide-up">
            <div className="space-y-3">
              {transactions.length === 0 ? (
                  <p className="text-center text-gray-400 py-10">No transactions yet.</p>
              ) : transactions.map((tx) => (
                <div key={tx.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl border border-gray-100">
                   <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                        tx.type === 'deposit' ? 'bg-green-100 text-green-600' : 
                        tx.type === 'gift_received' ? 'bg-purple-100 text-purple-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {tx.type === 'deposit' ? '↓' : tx.type === 'gift_received' ? '🎁' : '↗'}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-gray-800">{tx.description}</p>
                        <p className="text-xs text-gray-500">{tx.date} • {tx.method}</p>
                      </div>
                   </div>
                   <div className={`font-black ${
                      tx.type === 'deposit' || tx.type === 'gift_received' ? 'text-green-600' : 'text-red-600'
                   }`}>
                      {tx.type === 'deposit' || tx.type === 'gift_received' ? '+' : '-'}{convert(tx.amount)} {currency}
                   </div>
                </div>
              ))}
            </div>
         </div>
      )}
    </div>
  );
};

export default WalletSection;

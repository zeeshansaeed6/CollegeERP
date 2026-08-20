import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { ShoppingBag, Crown, Zap, Clock, CheckCircle } from 'lucide-react';

export default function XPStore() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(null);

  useEffect(() => {
    fetchStoreData();
  }, []);

  const fetchStoreData = async () => {
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load XP Store');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (itemKey) => {
    setRedeeming(itemKey);
    try {
      const res = await api.post(`/student/store/redeem/${itemKey}`);
      toast.success(res.data.message || 'Perk successfully redeemed!');
      fetchStoreData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Redemption failed');
    } finally {
      setRedeeming(null);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const userXP = data?.user?.xp || 0;
  const storeItems = data?.store_items || {};
  const myRedemptions = data?.my_redemptions || [];

  return (
    <div className="animate-fade-in">
      {/* Balance Banner */}
      <div className="xp-card mb-4">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>Available Balance</span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '4px 0 0 0' }}>{userXP} XP</h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: '0.9rem' }}>Earn XP by attending lectures, passing quizzes, and joining events</p>
          </div>
          <div>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', padding: '8px 16px', fontSize: '0.85rem' }}>
              🎁 Exclusive Campus Rewards
            </span>
          </div>
        </div>
      </div>

      <div className="page-header" style={{ marginBottom: 16 }}>
        <h3>Redeemable Perks & Perks Shop</h3>
      </div>

      <div className="grid-1-1 mb-4">
        {Object.entries(storeItems).map(([key, item]) => {
          const canAfford = userXP >= item.cost;

          return (
            <div key={key} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 50, height: 50, borderRadius: 'var(--radius-lg)', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
                      {key === 'pro_badge' ? <Crown size={26} /> : <Clock size={26} />}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.15rem' }}>{item.name}</h4>
                      <span style={{ fontWeight: 800, color: 'var(--warning)', fontSize: '0.95rem' }}>
                        ⚡ {item.cost} XP
                      </span>
                    </div>
                  </div>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
                  {item.desc}
                </p>
              </div>

              <button
                className="btn btn-primary btn-block"
                disabled={!canAfford || redeeming === key}
                onClick={() => handleRedeem(key)}
              >
                {redeeming === key ? 'Redeeming...' : canAfford ? `Claim Perk (-${item.cost} XP)` : `Need ${item.cost - userXP} More XP`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Redemption History */}
      <div className="card">
        <div className="card-header">
          <h3>📜 My Redeemed Rewards</h3>
        </div>
        {myRedemptions.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Reward Name</th>
                  <th>XP Spent</th>
                  <th>Redeemed Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myRedemptions.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.item_name}</strong></td>
                    <td><span style={{ color: 'var(--warning)', fontWeight: 700 }}>-{r.cost} XP</span></td>
                    <td className="text-muted">{r.date_redeemed}</td>
                    <td><span className="badge badge-success"><CheckCircle size={12} /> Active</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>You have not redeemed any perks yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

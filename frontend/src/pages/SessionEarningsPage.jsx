import React, { useEffect, useMemo, useState } from 'react';
import { BadgeIndianRupee, CalendarClock, CircleAlert, CircleCheck, Clock3, Wallet } from 'lucide-react';
import { api } from '../services/api';
import './SessionEarningsPage.css';

const currency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

export default function SessionEarningsPage({ user }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await api.getStudentSessionEarnings(user.id);
        if (active) setRecords(result);
      } catch (loadError) {
        if (active) setError(loadError.message || 'Could not load session earnings.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const handleUpdate = () => load();
    window.addEventListener('kairos_sessions_updated', handleUpdate);
    return () => {
      active = false;
      window.removeEventListener('kairos_sessions_updated', handleUpdate);
    };
  }, [user.id]);

  const totals = useMemo(() => records.reduce((summary, record) => {
    summary.gross += record.amountPaid;
    if (record.refund) summary.refunded += record.refund.amount;
    else if (record.status !== 'Cancelled') summary.completed += record.amountPaid;
    if (record.status === 'Cancelled' && record.refund?.status === 'Processing') summary.pendingRefund += record.refund.amount;
    return summary;
  }, { gross: 0, refunded: 0, completed: 0, pendingRefund: 0 }), [records]);

  return (
    <main className="student-workspace-content session-earnings-page">
      <section className="session-page-header">
        <div><p className="small-heading">YOUR TEACHING INCOME</p><h1>Session earnings</h1><p>Track payments from learners who booked your sessions.</p></div>
        <Wallet size={40} />
      </section>

      {error && <div className="earnings-error" role="alert"><CircleAlert size={17} />{error}<button type="button" onClick={() => window.dispatchEvent(new Event('kairos_sessions_updated'))}>Try again</button></div>}

      <section className="earnings-summary-grid" aria-label="Earnings summary">
        <article><span><Wallet size={17} /> Net earnings</span><strong>{loading ? '—' : currency(totals.completed)}</strong><small>Paid bookings, less refunds</small></article>
        <article><span><BadgeIndianRupee size={17} /> Total collected</span><strong>{loading ? '—' : currency(totals.gross)}</strong><small>All successful session payments</small></article>
        <article><span><Clock3 size={17} /> Refunds processing</span><strong>{loading ? '—' : currency(totals.pendingRefund)}</strong><small>Refunds initiated for cancelled bookings</small></article>
      </section>

      <section className="earnings-history-panel">
        <div className="earnings-history-heading"><div><p className="small-heading">PAYMENT ACTIVITY</p><h2>Earnings history</h2></div><span>{records.length} record{records.length === 1 ? '' : 's'}</span></div>
        {loading ? <p className="session-loading">Loading payment history…</p> : records.length ? <div className="earnings-history-list">
          {records.map((record) => {
            const refunded = record.status === 'Cancelled' && Boolean(record.refund);
            return <article className="earnings-history-row" key={record.bookingId}>
              <span className={refunded ? 'earnings-history-icon refunded' : 'earnings-history-icon'}>{refunded ? <Clock3 size={18} /> : <CircleCheck size={18} />}</span>
              <div className="earnings-history-main"><strong>{record.sessionTitle}</strong><span><CalendarClock size={13} /> {record.sessionTime}</span><small>{record.bookedAt ? new Date(record.bookedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Date unavailable'}{record.paymentId ? ` · ${record.paymentId}` : ''}</small></div>
              <div className="earnings-history-amount"><strong>{currency(record.amountPaid)}</strong><span className={refunded ? 'earnings-status refunded' : 'earnings-status'}>{refunded ? `Refund ${record.refund.status}` : 'Paid'}</span></div>
            </article>;
          })}
        </div> : <div className="earnings-empty"><Wallet size={24} /><h3>No session payments yet</h3><p>Payments from learners who book your paid sessions will appear here.</p></div>}
      </section>
    </main>
  );
}

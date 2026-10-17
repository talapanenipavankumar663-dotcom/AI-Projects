import React, { useEffect, useState } from 'react';
import { X, Printer, CheckCircle } from 'lucide-react';
import { feesApi } from '../api';
import LoadingSpinner from './LoadingSpinner';

const ReceiptModal = ({ isOpen, onClose, receiptNumber }) => {
  const [receiptData, setReceiptData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !receiptNumber) return;

    const loadReceipt = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await feesApi.getReceipt(receiptNumber);
        setReceiptData(res.data);
      } catch (err) {
        console.error('Failed to load receipt:', err);
        setError('Unable to load receipt details.');
      } finally {
        setLoading(false);
      }
    };

    loadReceipt();
  }, [isOpen, receiptNumber]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '640px' }}>
        <div className="modal-header no-print">
          <h3 style={{ fontSize: '1.15rem' }}>Fee Payment Receipt</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <LoadingSpinner label="Generating official receipt..." />
          ) : error ? (
            <div style={{ color: 'var(--badge-danger)', padding: '1rem', textAlign: 'center' }}>{error}</div>
          ) : receiptData ? (
            <div className="printable-receipt" style={{
              border: '2px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.5rem',
              background: '#FFFFFF'
            }}>
              {/* Center Header */}
              <div style={{ textAlign: 'center', borderBottom: '2px solid #0F172A', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ fontSize: '1.4rem', color: '#0F172A', fontWeight: '800', letterSpacing: '-0.02em' }}>
                  {receiptData.center?.name || 'SRI PRAGNA TUITION CENTER'}
                </h2>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {receiptData.center?.address || 'Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, AP'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Phone: {receiptData.center?.phone || '+91 76740 54426'} | Founder & Principal: Lekkala Venkateshulu (M.A., B.Ed.)
                </div>
                <div style={{
                  display: 'inline-block',
                  background: 'var(--main-bg)',
                  border: '1px solid var(--border-color)',
                  padding: '2px 12px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  marginTop: '6px'
                }}>
                  OFFICIAL FEE RECEIPT
                </div>
              </div>

              {/* Receipt & Student Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Receipt No:</span><br />
                  <strong style={{ color: 'var(--primary-blue)', fontSize: '1rem' }}>{receiptData.receipt_number}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Date:</span><br />
                  <strong>{receiptData.date}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Student Name:</span><br />
                  <strong>{receiptData.student_name}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Roll Number & Class:</span><br />
                  <strong>{receiptData.roll_number} ({receiptData.class_name})</strong>
                </div>
              </div>

              {/* Allocations Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', marginBottom: '1rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '8px', textAlign: 'left' }}>Fee Description / Month</th>
                    <th style={{ padding: '8px', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {receiptData.allocations && receiptData.allocations.length > 0 ? (
                    receiptData.allocations.map((alloc, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '8px' }}>Tuition Fee Coverage — {alloc.month}</td>
                        <td style={{ padding: '8px', textAlign: 'right', fontWeight: '600' }}>₹{alloc.amount}</td>
                      </tr>
                    ))
                  ) : (
                    <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '8px' }}>Tuition Fee Payment</td>
                      <td style={{ padding: '8px', textAlign: 'right', fontWeight: '600' }}>₹{receiptData.amount_paid}</td>
                    </tr>
                  )}
                  <tr style={{ borderTop: '2px solid var(--deep-navy)', fontWeight: '700' }}>
                    <td style={{ padding: '10px 8px' }}>Total Amount Paid:</td>
                    <td style={{ padding: '10px 8px', textAlign: 'right', color: 'var(--badge-success)', fontSize: '1.05rem' }}>
                      ₹{receiptData.amount_paid}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Payment Info */}
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                <div><strong>Payment Method:</strong> {receiptData.payment_method}</div>
                {receiptData.transaction_id && <div><strong>Transaction Ref:</strong> {receiptData.transaction_id}</div>}
                {receiptData.remarks && <div><strong>Remarks:</strong> {receiptData.remarks}</div>}
              </div>

              {/* Signature block */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '1.5rem', borderTop: '1px dashed #CBD5E1' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Cashier / Officer: <strong>{receiptData.received_by}</strong>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ borderBottom: '1px solid #000', width: '140px', marginBottom: '4px' }}></div>
                  <span style={{ fontSize: '0.78rem', fontWeight: '600' }}>Authorized Signature</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="modal-footer no-print">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-primary" onClick={handlePrint} disabled={!receiptData}>
            <Printer size={16} />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;

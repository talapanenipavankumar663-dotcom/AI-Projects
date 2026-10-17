import React, { useState, useRef, useEffect } from 'react';
import {
  Camera, CameraOff, CheckCircle, AlertCircle, RefreshCw,
  ShieldCheck, AlertTriangle, UserCheck, Lock, Send, Clock
} from 'lucide-react';
import { attendanceApi } from '../api';
import LoadingSpinner from './LoadingSpinner';

const SmartAttendanceSection = ({ onAttendanceMarked }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraPermission, setCameraPermission] = useState('prompt'); // 'prompt', 'granted', 'denied', 'unavailable'
  const [informedConsent, setInformedConsent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [statusResult, setStatusResult] = useState(null); // { type: 'success' | 'error' | 'warning' | 'info', title: '', message: '', code: '' }
  const [canEnroll, setCanEnroll] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [lastCapturedImage, setLastCapturedImage] = useState(null);

  // Manual fallback state
  const [manualReason, setManualReason] = useState('');
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualMsg, setManualMsg] = useState('');
  const [myManualRequests, setMyManualRequests] = useState([]);

  // Smart logs state
  const [smartLogs, setSmartLogs] = useState([]);

  useEffect(() => {
    loadManualRequestsAndLogs();
    return () => {
      stopCamera();
    };
  }, []);

  const loadManualRequestsAndLogs = async () => {
    try {
      const [reqRes, logsRes] = await Promise.all([
        attendanceApi.getManualRequests(),
        attendanceApi.getSmartLogs(),
      ]);
      setMyManualRequests(reqRes.data || []);
      setSmartLogs(logsRes.data || []);
    } catch (err) {
      console.error('Failed to load attendance logs:', err);
    }
  };

  const startCamera = async () => {
    setStatusResult(null);
    setCanEnroll(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraPermission('unavailable');
        setStatusResult({
          type: 'error',
          code: 'CAMERA_UNAVAILABLE',
          title: 'Camera Device Unavailable',
          message: 'Your browser or device does not support camera access. Please use the teacher-approved manual check-in below.'
        });
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      setCameraPermission('granted');
    } catch (err) {
      console.error('Camera access error:', err);
      setCameraActive(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraPermission('denied');
        setStatusResult({
          type: 'error',
          code: 'PERMISSION_DENIED',
          title: 'Camera Permission Denied',
          message: 'Camera permission was denied in your browser. Please click the camera/lock icon in your browser address bar, set Camera to "Allow", and refresh.'
        });
      } else {
        setCameraPermission('unavailable');
        setStatusResult({
          type: 'error',
          code: 'CAMERA_UNAVAILABLE',
          title: 'Camera Hardware Error',
          message: 'Could not connect to your camera. Please ensure no other application is using it.'
        });
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  const handleVerifyAttendance = async () => {
    if (!informedConsent) {
      setStatusResult({
        type: 'warning',
        code: 'CONSENT_REQUIRED',
        title: 'Consent Required',
        message: 'Please review and check the informed biometric consent disclosure before capturing your camera frame.'
      });
      return;
    }

    const frame = captureFrame();
    if (!frame) {
      setStatusResult({
        type: 'error',
        code: 'CAPTURE_FAILED',
        title: 'Frame Capture Failed',
        message: 'Could not capture camera frame. Please make sure the camera preview is active.'
      });
      return;
    }

    setLastCapturedImage(frame);

    try {
      setVerifying(true);
      setStatusResult(null);

      const res = await attendanceApi.verifySmartAttendance({
        image_data: frame,
        consent_given: true,
        device_info: navigator.userAgent
      });

      const data = res.data;

      if (data.status === 'SUCCESS') {
        setStatusResult({
          type: 'success',
          code: 'SUCCESS',
          title: 'Smart Attendance Verified!',
          message: data.message || 'Your identity has been verified and attendance marked PRESENT in the database.'
        });
        stopCamera();
        if (onAttendanceMarked) onAttendanceMarked();
      } else if (data.status === 'ALREADY_RECORDED') {
        setStatusResult({
          type: 'info',
          code: 'ALREADY_RECORDED',
          title: 'Already Marked',
          message: data.message
        });
        stopCamera();
      } else if (data.status === 'NEEDS_ENROLLMENT') {
        setCanEnroll(true);
        setStatusResult({
          type: 'warning',
          code: 'NEEDS_ENROLLMENT',
          title: 'Face Profile Not Enrolled',
          message: data.message
        });
      }
      loadManualRequestsAndLogs();
    } catch (err) {
      console.error('Smart attendance verification error:', err);
      const resData = err.response?.data;
      const code = resData?.status || 'ERROR';
      const msg = resData?.error || resData?.message || 'Verification service failed. Please try again.';

      setStatusResult({
        type: 'error',
        code: code,
        title: code === 'NO_FACE_DETECTED' ? 'No Face Detected' :
               code === 'MULTIPLE_FACES_DETECTED' ? 'Multiple Faces Detected' :
               code === 'UNMATCHED_FACE' ? 'Face Verification Failed' : 'Verification Error',
        message: msg
      });
      loadManualRequestsAndLogs();
    } finally {
      setVerifying(false);
    }
  };

  const handleEnrollFaceProfile = async () => {
    if (!lastCapturedImage) {
      const frame = captureFrame();
      if (!frame) return;
      setLastCapturedImage(frame);
    }

    try {
      setEnrolling(true);
      const res = await attendanceApi.enrollFace({
        image_data: lastCapturedImage,
        parent_consent: true
      });

      setStatusResult({
        type: 'success',
        code: 'ENROLLED',
        title: 'Face Profile Enrolled!',
        message: `${res.data.message} You can now click "Capture & Verify Attendance" to mark your daily attendance.`
      });
      setCanEnroll(false);
    } catch (err) {
      console.error('Enrollment error:', err);
      setStatusResult({
        type: 'error',
        code: 'ENROLL_FAILED',
        title: 'Face Enrollment Failed',
        message: err.response?.data?.error || 'Could not enroll face profile. Please ensure you are looking straight into the camera.'
      });
    } finally {
      setEnrolling(false);
    }
  };

  const handleSubmitManualRequest = async (e) => {
    e.preventDefault();
    if (!manualReason.trim()) return;

    try {
      setSubmittingManual(true);
      setManualMsg('');
      const res = await attendanceApi.submitManualRequest({ reason: manualReason.trim() });
      setManualMsg(res.data.message || 'Manual attendance request submitted to faculty.');
      setManualReason('');
      loadManualRequestsAndLogs();
    } catch (err) {
      console.error('Manual attendance error:', err);
      setManualMsg(err.response?.data?.error || 'Failed to submit manual request.');
    } finally {
      setSubmittingManual(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Smart Attendance Header Card */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
        border: '1px solid #CBD5E1',
        padding: '1.5rem',
        borderRadius: 'var(--radius-xl)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            background: 'var(--gradient-primary)',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff'
          }}>
            <Camera size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--deep-navy)', margin: 0 }}>
              Smart Attendance Facial Verification
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--primary-blue)', fontWeight: '600' }}>
              Secure • Real-Time • Biometric Privacy Protected
            </span>
          </div>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.5', marginTop: '6px' }}>
          Mark your daily tuition attendance seamlessly using your device camera. Our computer vision engine verifies your face against your registered roll number. In accordance with biometric privacy standards, no raw photographs are stored on our servers.
        </p>
      </div>

      {/* Main Verification Container */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem',
        alignItems: 'start'
      }}>
        {/* Left Column: Camera Preview Box */}
        <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{
            width: '100%',
            maxWidth: '440px',
            height: '320px',
            background: '#0F172A',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-md)'
          }}>
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: cameraActive ? 'block' : 'none',
                transform: 'scaleX(-1)' // Mirror preview for natural user experience
              }}
            />

            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Offline / Placeholder State */}
            {!cameraActive && (
              <div style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>
                <CameraOff size={48} style={{ margin: '0 auto 10px auto', opacity: 0.6 }} />
                <strong style={{ display: 'block', color: '#FFFFFF', fontSize: '0.95rem', marginBottom: '4px' }}>
                  Camera is Inactive
                </strong>
                <span style={{ fontSize: '0.8rem', display: 'block', maxWidth: '280px', margin: '0 auto' }}>
                  Click "Start Camera" below to grant temporary permission and preview your frame.
                </span>
              </div>
            )}

            {/* Live Camera Framing Overlay */}
            {cameraActive && (
              <div style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div style={{
                  width: '200px',
                  height: '240px',
                  border: '2px dashed rgba(56, 189, 248, 0.75)',
                  borderRadius: '50%',
                  boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.35)'
                }} />
                <span style={{
                  position: 'absolute',
                  bottom: '12px',
                  background: 'rgba(15, 23, 42, 0.75)',
                  color: '#38BDF8',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  fontSize: '0.72rem',
                  fontWeight: '600'
                }}>
                  Center face in oval • 1 person only
                </span>
              </div>
            )}
          </div>

          {/* Camera Controls */}
          <div style={{ width: '100%', maxWidth: '440px', marginTop: '1rem' }}>
            {/* Informed Consent Checkbox */}
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '10px 12px',
              background: 'var(--main-bg)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              marginBottom: '1rem'
            }}>
              <input
                id="informed_consent_checkbox"
                type="checkbox"
                checked={informedConsent}
                onChange={e => setInformedConsent(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: 'var(--primary-blue)', marginTop: '2px', cursor: 'pointer' }}
              />
              <label htmlFor="informed_consent_checkbox" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.4', cursor: 'pointer' }}>
                <strong>Informed Biometric Consent:</strong> I agree to allow Sri Pragna Tuition Center to capture and process this camera frame solely for identity attendance verification. No raw images are archived.
              </label>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {!cameraActive ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={startCamera}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <Camera size={16} />
                  <span>Start Camera</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={verifying || !informedConsent}
                    onClick={handleVerifyAttendance}
                    style={{ flex: 2, justifyContent: 'center' }}
                  >
                    {verifying ? (
                      <>
                        <RefreshCw size={16} className="spin" />
                        <span>Verifying Face...</span>
                      </>
                    ) : (
                      <>
                        <UserCheck size={16} />
                        <span>Capture & Verify Attendance</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={stopCamera}
                    style={{ flex: 1, justifyContent: 'center' }}
                  >
                    <CameraOff size={16} />
                    <span>Stop</span>
                  </button>
                </>
              )}
            </div>

            {/* Face Profile Enrollment Action (if pending enrollment) */}
            {canEnroll && (
              <div style={{
                marginTop: '1rem',
                padding: '1rem',
                background: '#FEF3C7',
                border: '1px solid #FCD34D',
                borderRadius: 'var(--radius-md)'
              }}>
                <div style={{ fontSize: '0.85rem', color: '#92400E', fontWeight: '700', marginBottom: '4px' }}>
                  Register Face Biometric Profile
                </div>
                <p style={{ fontSize: '0.78rem', color: '#78350F', marginBottom: '8px', lineHeight: '1.4' }}>
                  With verified parental consent, save this face feature template to your roll number for all future automated check-ins.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={enrolling}
                  onClick={handleEnrollFaceProfile}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {enrolling ? 'Enrolling Template...' : 'Enroll My Face Profile (Parent Consented)'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Status Outcome & Non-Biometric Alternative */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Outcome Banner */}
          {statusResult && (
            <div style={{
              padding: '1.25rem',
              borderRadius: 'var(--radius-lg)',
              border: statusResult.type === 'success' ? '1px solid #86EFAC' :
                      statusResult.type === 'warning' ? '1px solid #FCD34D' :
                      statusResult.type === 'info' ? '1px solid #93C5FD' : '1px solid #FCA5A5',
              background: statusResult.type === 'success' ? 'var(--badge-success-bg)' :
                          statusResult.type === 'warning' ? '#FEF3C7' :
                          statusResult.type === 'info' ? 'var(--primary-blue-light)' : 'var(--badge-danger-bg)',
              color: statusResult.type === 'success' ? 'var(--badge-success)' :
                     statusResult.type === 'warning' ? '#92400E' :
                     statusResult.type === 'info' ? 'var(--primary-blue)' : 'var(--badge-danger)',
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start'
            }}>
              {statusResult.type === 'success' ? <CheckCircle size={22} style={{ flexShrink: 0, marginTop: '2px' }} /> :
               statusResult.type === 'info' ? <CheckCircle size={22} style={{ flexShrink: 0, marginTop: '2px' }} /> :
               <AlertCircle size={22} style={{ flexShrink: 0, marginTop: '2px' }} />}
              <div>
                <strong style={{ fontSize: '1rem', display: 'block', marginBottom: '2px' }}>
                  {statusResult.title}
                </strong>
                <p style={{ fontSize: '0.86rem', margin: 0, lineHeight: '1.45' }}>
                  {statusResult.message}
                </p>
              </div>
            </div>
          )}

          {/* Teacher-Approved Non-Biometric Alternative */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <ShieldCheck size={18} color="var(--primary-blue)" />
              <h4 style={{ fontSize: '1rem', color: 'var(--deep-navy)', margin: 0 }}>
                Teacher-Approved Non-Biometric Alternative
              </h4>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '12px' }}>
              Experiencing camera issues, device incompatibility, or opted out of facial recognition? Submit a manual attendance request for your subject faculty or principal to verify.
            </p>

            {manualMsg && (
              <div style={{
                padding: '8px 12px',
                background: 'var(--primary-blue-light)',
                color: 'var(--primary-blue)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.82rem',
                marginBottom: '10px'
              }}>
                {manualMsg}
              </div>
            )}

            <form onSubmit={handleSubmitManualRequest}>
              <div className="form-group" style={{ marginBottom: '10px' }}>
                <input
                  type="text"
                  required
                  placeholder="Reason for manual check-in (e.g. Device camera blur, verified with teacher)..."
                  value={manualReason}
                  onChange={e => setManualReason(e.target.value)}
                  className="form-control"
                  style={{ fontSize: '0.85rem' }}
                />
              </div>
              <button
                type="submit"
                className="btn btn-secondary btn-sm"
                disabled={submittingManual}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Send size={14} />
                <span>{submittingManual ? 'Submitting...' : 'Request Faculty Attendance Verification'}</span>
              </button>
            </form>

            {/* My Manual Requests */}
            {myManualRequests.length > 0 && (
              <div style={{ marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Your Manual Requests:
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                  {myManualRequests.slice(0, 3).map(r => (
                    <div key={r.id} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.8rem',
                      background: 'var(--main-bg)',
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-md)'
                    }}>
                      <span>{r.session_date}: {r.reason.slice(0, 30)}...</span>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        background: r.status === 'APPROVED' ? 'var(--badge-success-bg)' :
                                    r.status === 'REJECTED' ? 'var(--badge-danger-bg)' : '#FEF3C7',
                        color: r.status === 'APPROVED' ? 'var(--badge-success)' :
                               r.status === 'REJECTED' ? 'var(--badge-danger)' : '#B45309'
                      }}>
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Biometric Verification Audit Trail */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Clock size={16} color="var(--text-muted)" />
              <h4 style={{ fontSize: '0.95rem', color: 'var(--deep-navy)', margin: 0 }}>
                Recent Smart Attendance Verification Activity
              </h4>
            </div>

            {smartLogs.length === 0 ? (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No recent camera verification attempts logged.
              </span>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {smartLogs.slice(0, 5).map(log => (
                  <div key={log.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.78rem',
                    padding: '6px 8px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--main-bg)'
                  }}>
                    <div>
                      <strong style={{
                        color: log.status === 'SUCCESS' ? 'var(--badge-success)' : 'var(--badge-danger)',
                        marginRight: '6px'
                      }}>
                        {log.status}
                      </strong>
                      <span style={{ color: 'var(--text-muted)' }}>{log.session_date}</span>
                    </div>
                    <span style={{ color: 'var(--text-light)', fontSize: '0.72rem' }}>
                      {log.confidence_score ? `Match: ${Math.round(log.confidence_score * 100)}%` : `Faces: ${log.faces_detected}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmartAttendanceSection;

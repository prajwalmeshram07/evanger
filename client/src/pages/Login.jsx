import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Sparkles, User, Mail, Lock, BookOpen, GraduationCap, Building2 } from 'lucide-react';

const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    collegeId: '',
    department: '',
    role: 'student'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (isRegister) {
      if (!formData.name || !formData.email || !formData.password || !formData.collegeId || !formData.department) {
        setError('Please fill in all fields.');
        setLoading(false);
        return;
      }
      const res = await register(
        formData.name,
        formData.email,
        formData.password,
        formData.collegeId,
        formData.department,
        formData.role
      );
      if (!res.success) {
        setError(res.message || 'Registration failed.');
      }
    } else {
      if (!formData.email || !formData.password) {
        setError('Please enter both email and password.');
        setLoading(false);
        return;
      }
      const res = await login(formData.email, formData.password);
      if (!res.success) {
        setError(res.message || 'Invalid credentials.');
      }
    }
    setLoading(false);
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      width: '100vw',
      background: 'radial-gradient(circle at 10% 20%, rgb(13, 27, 42) 0%, rgb(27, 38, 59) 90%)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Decorative Circles */}
      <div style={{
        position: 'absolute',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'rgba(0, 180, 216, 0.08)',
        filter: 'blur(80px)',
        top: '-10%',
        left: '-10%',
        pointerEvents: 'none'
      }}></div>
      <div style={{
        position: 'absolute',
        width: '500px',
        height: '500px',
        borderRadius: '50%',
        background: 'rgba(65, 90, 119, 0.15)',
        filter: 'blur(80px)',
        bottom: '-10%',
        right: '-10%',
        pointerEvents: 'none'
      }}></div>

      <div className="glass" style={{
        width: '100%',
        maxWidth: '520px',
        borderRadius: '24px',
        padding: '48px',
        boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        background: 'rgba(13, 27, 42, 0.85)',
        color: '#FFFFFF'
      }}>
        {/* Header Icon */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'linear-gradient(135deg, #00B4D8, #0077B6)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(0, 180, 216, 0.3)'
          }}>
            <Sparkles size={32} color="#FFFFFF" />
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <h1 style={{ color: '#FFFFFF', fontSize: '32px', fontWeight: '700', marginBottom: '8px', fontFamily: 'var(--font-headings)' }}>
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '15px' }}>
            {isRegister ? 'Join Evanger college event portal' : 'Access your smart hub dashboard'}
          </p>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'rgba(231, 76, 60, 0.15)',
            border: '1px solid var(--color-danger)',
            color: '#FF6B6B',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '14px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {isRegister && (
            <div style={{ position: 'relative' }}>
              <User size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: '#778DA9' }} />
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '14px 16px 14px 48px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  color: '#FFFFFF',
                  fontSize: '14px'
                }}
              />
            </div>
          )}

          <div style={{ position: 'relative' }}>
            <Mail size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: '#778DA9' }} />
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '14px 16px 14px 48px',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                backgroundColor: 'rgba(255,255,255,0.05)',
                color: '#FFFFFF',
                fontSize: '14px'
              }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <Lock size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: '#778DA9' }} />
            <input
              type="password"
              name="password"
              placeholder="Password (min. 6 chars)"
              value={formData.password}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '14px 16px 14px 48px',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                backgroundColor: 'rgba(255,255,255,0.05)',
                color: '#FFFFFF',
                fontSize: '14px'
              }}
            />
          </div>

          {isRegister && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ position: 'relative' }}>
                  <GraduationCap size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: '#778DA9' }} />
                  <input
                    type="text"
                    name="collegeId"
                    placeholder="College ID"
                    value={formData.collegeId}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px 14px 48px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      color: '#FFFFFF',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div style={{ position: 'relative' }}>
                  <Building2 size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: '#778DA9' }} />
                  <input
                    type="text"
                    name="department"
                    placeholder="Department (e.g. CSE)"
                    value={formData.department}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px 14px 48px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      color: '#FFFFFF',
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '12px', color: '#778DA9', fontWeight: '600' }}>Select Account Role</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'student' })}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: formData.role === 'student' ? '2px solid var(--color-accent)' : '1px solid rgba(255,255,255,0.1)',
                      backgroundColor: formData.role === 'student' ? 'rgba(0, 180, 216, 0.15)' : 'rgba(255,255,255,0.02)',
                      color: '#FFFFFF',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'organizer' })}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: formData.role === 'organizer' ? '2px solid var(--color-accent)' : '1px solid rgba(255,255,255,0.1)',
                      backgroundColor: formData.role === 'organizer' ? 'rgba(0, 180, 216, 0.15)' : 'rgba(255,255,255,0.02)',
                      color: '#FFFFFF',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    Organizer
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              padding: '14px',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '15px',
              marginTop: '10px'
            }}
          >
            {loading ? 'Processing...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '28px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '24px' }}>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>
            {isRegister ? 'Already have an account?' : 'New to Evanger?'}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-accent)',
                marginLeft: '8px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              {isRegister ? 'Sign In' : 'Register Now'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

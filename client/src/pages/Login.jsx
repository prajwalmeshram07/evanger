import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, reset } from '../store/authSlice';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  
  const { email, password } = formData;
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { user, isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isError) {
      alert(message); // simple alert for now
    }

    if (isSuccess || user) {
      navigate('/'); // App.jsx will redirect based on role
    }

    dispatch(reset());
  }, [user, isError, isSuccess, message, navigate, dispatch]);

  const onChange = (e) => {
    setFormData((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const userData = { email, password };
    dispatch(loginUser(userData));
  };

  return (
    <div className="flex h-screen bg-brand-light">
      {/* Left side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 lg:px-24">
        <div className="max-w-md w-full mx-auto">
          <h1 className="text-4xl font-bold tracking-tight mb-2">Evanger</h1>
          <h2 className="text-2xl font-semibold mt-12 mb-2">Welcome Back</h2>
          <p className="text-gray-500 mb-8">Access your academic ecosystem and manage your educational journey.</p>
          
          <form onSubmit={onSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">University Email</label>
              <input
                type="email"
                className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all"
                placeholder="name@university.edu"
                name="email"
                value={email}
                onChange={onChange}
                required
              />
            </div>
            
            <div className="mb-6">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <a href="#" className="text-sm font-medium hover:underline">Forgot?</a>
              </div>
              <input
                type="password"
                className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all"
                placeholder="••••••••"
                name="password"
                value={password}
                onChange={onChange}
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-white border border-gray-200 text-brand-dark py-3 rounded-xl font-medium shadow-sm hover:bg-gray-50 transition-all mb-8"
              disabled={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>
            
            <div className="relative mb-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-xs text-gray-500 font-medium uppercase tracking-widest bg-brand-light px-4">
                Or continue with
              </div>
            </div>
            
            <button type="button" className="w-full bg-white border border-gray-200 text-brand-dark py-3 rounded-xl font-medium shadow-sm flex items-center justify-center mb-4 hover:bg-gray-50 transition-all">
              <span className="mr-2">G</span> Sign in with Google
            </button>
            
            <button type="button" className="w-full bg-brand-dark text-white py-3 rounded-xl font-medium shadow-sm flex items-center justify-center mb-8 hover:bg-opacity-90 transition-all">
              <span className="mr-2">🏛</span> Institutional SSO
            </button>
            
            <p className="text-center text-sm font-medium">
              New to the platform? <Link to="/register" className="font-bold hover:underline">Request Access</Link>
            </p>
          </form>
        </div>
      </div>
      
      {/* Right side - Image & Quote */}
      <div className="hidden lg:flex w-1/2 bg-brand-dark relative items-center justify-center p-12">
         {/* Placeholder for architecture image */}
         <div className="absolute inset-0 opacity-40 bg-cover bg-center" style={{backgroundImage: "url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80')"}}></div>
         <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-transparent to-brand-dark opacity-80"></div>
         
         <div className="relative z-10 bg-brand-light p-10 rounded-3xl max-w-lg shadow-2xl">
           <div className="text-4xl font-serif text-brand-dark mb-4">"</div>
           <p className="text-xl font-medium italic text-brand-dark mb-6 leading-relaxed">
             "Precision in management, excellence in academia. Evanger has redefined how we coordinate our departmental workflows."
           </p>
           <div className="flex items-center">
             <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-800 font-bold mr-3">
               DA
             </div>
             <div>
               <p className="text-sm font-bold text-brand-dark">Dr. Alistair Vance</p>
               <p className="text-xs text-gray-500">Dean of Academic Affairs</p>
             </div>
           </div>
         </div>
      </div>
    </div>
  );
};

export default Login;

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser, reset } from '../store/authSlice';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    collegeId: '',
    department: '',
    year: ''
  });
  
  const { name, email, password, role, collegeId, department, year } = formData;
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { user, isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isError) {
      alert(message);
    }

    if (isSuccess || user) {
      navigate('/');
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
    const userData = { name, email, password, role, collegeId, department, year };
    dispatch(registerUser(userData));
  };

  return (
    <div className="flex min-h-screen bg-brand-light">
      
      {/* Left side - Image & Branding */}
      <div className="hidden lg:flex w-[45%] bg-brand-dark relative flex-col justify-end p-16">
        <div className="absolute inset-0 opacity-50 bg-cover bg-center" style={{backgroundImage: "url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80')"}}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/70 to-transparent"></div>
        
        <div className="relative z-10 text-white max-w-xl">
          <div className="mb-12 flex items-center">
            <div className="w-8 h-8 bg-white/20 rounded mr-3 flex items-center justify-center text-sm">🎓</div>
            <span className="font-bold text-xl tracking-tight">Evanger</span>
          </div>
          
          <h1 className="text-5xl font-bold mb-6 leading-tight">Elevate your<br/>academic<br/>journey.</h1>
          <p className="text-gray-300 text-lg mb-12 leading-relaxed">
            Join an exclusive community of scholars and organizers. Evanger provides the architectural precision needed for modern event management and academic excellence.
          </p>
          
          <div className="flex gap-12">
            <div>
              <p className="text-3xl font-bold mb-1">500+</p>
              <p className="text-xs text-gray-400 font-bold tracking-widest uppercase">Institutions</p>
            </div>
            <div>
              <p className="text-3xl font-bold mb-1">12k</p>
              <p className="text-xs text-gray-400 font-bold tracking-widest uppercase">Events Monthly</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-[55%] flex flex-col justify-center px-8 py-12 lg:px-24 overflow-y-auto">
        <div className="max-w-md w-full mx-auto">
          <h2 className="text-3xl font-bold mb-2">Create Account</h2>
          <p className="text-gray-500 mb-8">Begin your experience with the industry standard for academic coordination.</p>
          
          <div className="flex gap-4 mb-8">
            <button type="button" className="flex-1 bg-white border border-gray-200 text-brand-dark py-2.5 rounded-xl text-sm font-medium shadow-sm flex items-center justify-center hover:bg-gray-50 transition-all">
              <span className="mr-2">G</span> Google
            </button>
            <button type="button" className="flex-1 bg-white border border-gray-200 text-brand-dark py-2.5 rounded-xl text-sm font-medium shadow-sm flex items-center justify-center hover:bg-gray-50 transition-all">
              <span className="mr-2">🏛</span> SSO
            </button>
          </div>

          <div className="relative mb-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-xs text-gray-400 font-medium uppercase tracking-widest bg-brand-light px-4">
              Or use email
            </div>
          </div>
          
          <form onSubmit={onSubmit}>
            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                placeholder="Enter your legal name"
                name="name"
                value={name}
                onChange={onChange}
                required
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-700 mb-1">University Email</label>
              <input
                type="email"
                className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                placeholder="name@university.edu"
                name="email"
                value={email}
                onChange={onChange}
                required
              />
            </div>
            
            <div className="mb-5">
              <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
              <input
                type="password"
                className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                placeholder="Min. 8 characters"
                name="password"
                value={password}
                onChange={onChange}
                required
                minLength="6"
              />
            </div>

            {/* Additional required fields mapped */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Role</label>
                <select 
                  name="role" 
                  value={role} 
                  onChange={onChange}
                  className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                >
                  <option value="student">Student</option>
                  <option value="organizer">Event Organizer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">College ID (Optional)</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                  placeholder="ID Number"
                  name="collegeId"
                  value={collegeId}
                  onChange={onChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Department (Optional)</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                  placeholder="e.g. Computer Science"
                  name="department"
                  value={department}
                  onChange={onChange}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Year (Optional)</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-brand-gray rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all text-sm"
                  placeholder="e.g. Sophomore"
                  name="year"
                  value={year}
                  onChange={onChange}
                />
              </div>
            </div>

            <div className="flex items-center mb-6">
              <input type="checkbox" id="terms" className="w-4 h-4 text-brand-dark bg-gray-100 border-gray-300 rounded focus:ring-brand-dark" required/>
              <label htmlFor="terms" className="ml-2 text-xs text-gray-600">
                I agree to the <a href="#" className="font-bold text-brand-dark">Terms of Service</a> and <a href="#" className="font-bold text-brand-dark">Privacy Policy</a>.
              </label>
            </div>
            
            <button
              type="submit"
              className="w-full bg-[#4a554c] text-white py-3.5 rounded-xl font-bold text-sm shadow-sm hover:bg-opacity-90 transition-all mb-8"
              disabled={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>
            
            <div className="border-t border-gray-200 pt-6">
              <p className="text-center text-sm text-gray-600">
                Already have an account? <Link to="/login" className="font-bold text-brand-dark hover:underline">Sign in</Link>
              </p>
            </div>
          </form>
        </div>
      </div>
      
    </div>
  );
};

export default Register;

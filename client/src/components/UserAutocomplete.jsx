import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';

const UserAutocomplete = ({ value, onChange, placeholder, label }) => {
  const { token } = useSelector(state => state.auth);
  const [query, setQuery] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }
      setLoading(true);
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get(`http://localhost:5000/api/users/students/search?q=${query}`, config);
        setSuggestions(res.data.data);
      } catch (err) {
        console.error('Failed to search users', err);
      }
      setLoading(false);
    };

    const debounceTimer = setTimeout(() => {
      fetchSuggestions();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [query, token]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    onChange(val); // Update the parent state
    setShowDropdown(true);
  };

  const handleSelectUser = (user) => {
    setQuery(user.email);
    onChange(user.email);
    setSuggestions([]);
    setShowDropdown(false);
  };

  return (
    <div className="relative" ref={wrapperRef}>
      {label && <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>}
      <input
        type="email"
        required
        value={query}
        onChange={handleInputChange}
        onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}
        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:ring-brand-accent focus:border-brand-accent transition-shadow outline-none"
        placeholder={placeholder || 'email@example.com'}
        autoComplete="off"
      />
      {loading && (
        <div className="absolute right-3 top-9">
          <span className="text-gray-400 text-xs">Loading...</span>
        </div>
      )}
      {showDropdown && suggestions.length > 0 && (
        <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded-xl mt-1 max-h-60 overflow-y-auto shadow-lg">
          {suggestions.map((user) => (
            <li
              key={user._id}
              onClick={() => handleSelectUser(user)}
              className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
            >
              <p className="text-sm font-bold text-brand-dark mb-0.5">{user.name}</p>
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>{user.email}</span>
                {user.rollNumber && <span>{user.rollNumber}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default UserAutocomplete;

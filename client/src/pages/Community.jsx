import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';

const Community = () => {
  const { user, token } = useSelector(state => state.auth);
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  // Fetch channels on mount
  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get('http://localhost:5000/api/community/channels', config);
        setChannels(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedChannel(res.data.data[0]);
        }
      } catch (err) {
        console.error("Failed to fetch channels", err);
      }
      setLoading(false);
    };
    fetchChannels();
  }, [token]);

  // Fetch messages when a channel is selected, poll every 3 seconds
  useEffect(() => {
    let intervalId;
    
    const fetchMessages = async () => {
      if (!selectedChannel) return;
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get(`http://localhost:5000/api/community/${selectedChannel._id}/messages`, config);
        setMessages(res.data.data);
      } catch (err) {
        console.error("Failed to fetch messages", err);
      }
    };

    if (selectedChannel) {
      fetchMessages();
      intervalId = setInterval(fetchMessages, 3000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [selectedChannel, token]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChannel) return;

    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      const messageText = newMessage;
      setNewMessage(''); // optimistic clear
      
      await axios.post(`http://localhost:5000/api/community/${selectedChannel._id}/messages`, {
        text: messageText
      }, config);
      
      // Fetch instantly after sending
      const res = await axios.get(`http://localhost:5000/api/community/${selectedChannel._id}/messages`, config);
      setMessages(res.data.data);
    } catch (err) {
      console.error("Failed to send message", err);
      alert("Failed to send message.");
    }
  };

  const getRoleBadge = (role) => {
    if (role === 'admin') return <span className="text-[10px] px-1.5 py-0.5 rounded font-bold tracking-wider bg-red-100 text-red-800">🔴 Admin</span>;
    if (role === 'organizer') return <span className="text-[10px] px-1.5 py-0.5 rounded font-bold tracking-wider bg-green-100 text-green-800">🟢 Organizer</span>;
    if (role === 'volunteer') return <span className="text-[10px] px-1.5 py-0.5 rounded font-bold tracking-wider bg-orange-100 text-orange-800">🟠 Volunteer</span>;
    return <span className="text-[10px] px-1.5 py-0.5 rounded font-bold tracking-wider bg-gray-100 text-gray-600">⚪ Student</span>;
  };

  return (
    <DashboardLayout>
      <div className="flex h-full bg-surface-container-lowest -m-8">
        
        {/* Left Sidebar - Channels */}
        <div className="w-64 border-r border-gray-200 bg-[#fbfaf8] flex flex-col">
          <div className="p-6 pb-2 border-b border-gray-200 flex-shrink-0">
            <h1 className="text-2xl font-black text-brand-dark mb-6">Community</h1>
            <p className="text-xs font-bold text-gray-400 tracking-widest uppercase mb-4">YOUR EVENTS</p>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            {loading ? (
              <p className="text-sm text-gray-500 px-3">Loading channels...</p>
            ) : channels.length === 0 ? (
              <p className="text-sm text-gray-500 px-3">You haven't joined any active events yet.</p>
            ) : (
              channels.map(channel => (
                <button 
                  key={channel._id}
                  onClick={() => setSelectedChannel(channel)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center ${
                    selectedChannel?._id === channel._id 
                      ? 'font-bold text-brand-dark bg-[#e8e6e1]' 
                      : 'font-medium text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="truncate"># {channel.title.toLowerCase().replace(/\s+/g, '-')}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white">
          {selectedChannel ? (
            <>
              {/* Header */}
              <div className="h-20 border-b border-gray-200 px-8 flex items-center justify-between flex-shrink-0 bg-white shadow-sm z-10">
                <div className="flex items-center space-x-4">
                  <h2 className="text-xl font-black text-brand-dark"># {selectedChannel.title.toLowerCase().replace(/\s+/g, '-')}</h2>
                  <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-md">Event Group Chat</span>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-surface-container-lowest">
                {messages.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-gray-400">No messages yet. Be the first to start the conversation!</p>
                  </div>
                ) : (
                  messages.map(msg => {
                    const isMe = msg.senderId._id === (user._id || user.id);
                    return (
                      <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex items-start space-x-3 mb-6 ${isMe ? 'flex-row-reverse space-x-reverse' : ''}`}>
                          
                          {!isMe && (
                            <div className="flex-shrink-0 w-10 h-10 rounded-full overflow-hidden bg-gray-200 border-2 border-white shadow-sm mt-1">
                               <img src={`https://ui-avatars.com/api/?name=${msg.senderId.name}&background=f3f4f6&color=374151`} alt={msg.senderId.name} />
                            </div>
                          )}

                          <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                            {!isMe && (
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="font-bold text-sm text-brand-dark">{msg.senderId.name}</span>
                                {getRoleBadge(msg.senderId.role)}
                                <span className="text-xs text-gray-400 ml-1">{new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                              </div>
                            )}
                            
                            <div className={`p-4 rounded-2xl shadow-sm relative ${
                              isMe 
                                ? 'bg-brand-dark text-white rounded-tr-sm' 
                                : 'bg-white border border-gray-100 rounded-tl-sm text-gray-800'
                            }`}>
                              <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                              {isMe && (
                                <span className="text-[10px] text-gray-400 mt-2 block text-right">
                                  {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </span>
                              )}
                            </div>
                          </div>
                          
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box */}
              <div className="p-6 bg-white border-t border-gray-200">
                <form onSubmit={handleSendMessage} className="relative flex items-center">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={`Message # ${selectedChannel.title.toLowerCase().replace(/\s+/g, '-')}`}
                    className="w-full bg-[#f4f3f0] border-none rounded-2xl py-4 pl-6 pr-16 focus:ring-2 focus:ring-brand-accent transition-shadow text-sm"
                  />
                  <button 
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="absolute right-2 bg-brand-dark text-white w-10 h-10 rounded-xl flex items-center justify-center hover:bg-opacity-90 disabled:opacity-50 transition-all"
                  >
                    ➤
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-surface-container-lowest">
              <div className="text-center">
                <span className="text-6xl mb-4 block">👋</span>
                <h3 className="text-xl font-bold text-brand-dark mb-2">Welcome to Community</h3>
                <p className="text-gray-500 max-w-sm mx-auto">Select a channel from the sidebar to start chatting with other participants and organizers.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Community;

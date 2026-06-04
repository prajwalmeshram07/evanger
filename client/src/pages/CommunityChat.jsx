import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  MessageSquare, 
  Send, 
  Paperclip, 
  Pin, 
  Smile, 
  Check, 
  CheckCheck,
  AlertCircle,
  Users,
  Volume2
} from 'lucide-react';

const EMOJIS = ['👍', '❤️', '😂', '😮', '👏', '🔥'];

const CommunityChat = () => {
  const { user, token } = useAuth();
  const socket = useSocket();
  const currentUserId = user?.id || user?._id || '';

  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  
  // File sharing simulation state
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [showAttachmentInput, setShowAttachmentInput] = useState(false);

  // Typing indicators state
  const [typingUsers, setTypingUsers] = useState({});
  const typingTimeoutRef = useRef(null);

  const messagesEndRef = useRef(null);

  // Fetch rooms on load
  const fetchRooms = async () => {
    try {
      const response = await fetch('/api/chat/rooms', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setRooms(data.rooms);
        if (data.rooms.length > 0) {
          selectRoom(data.rooms[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load chat rooms:', err);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Fetch messages when room is selected
  const fetchMessages = async (roomId) => {
    try {
      const response = await fetch(`/api/chat/rooms/${roomId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setMessages(data.messages);
        
        // Auto scroll to bottom
        setTimeout(scrollToBottom, 50);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    }
  };

  const selectRoom = (room) => {
    setSelectedRoom(room);
    fetchMessages(room._id);
  };

  // Join/leave socket room when socket connects or selectedRoom changes
  useEffect(() => {
    if (!socket || !selectedRoom) return;

    socket.emit('join_room', selectedRoom._id);

    return () => {
      socket.emit('leave_room', selectedRoom._id);
    };
  }, [socket, selectedRoom]);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Listen to Socket events
  useEffect(() => {
    if (!socket) return;

    // Receive message
    socket.on('new_message', (msg) => {
      if (selectedRoom && msg.roomId === selectedRoom._id) {
        setMessages(prev => {
          // Prevent duplicates
          if (prev.some(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        
        // Mark message read O(1)
        socket.emit('read_message', { messageId: msg._id, roomId: selectedRoom._id, userId: currentUserId });
        
        setTimeout(scrollToBottom, 50);
      }
    });

    // Pinned Message notification
    socket.on('message_pinned', ({ messageId, roomId, message }) => {
      if (selectedRoom && roomId === selectedRoom._id) {
        // Update room pinning references locally
        setSelectedRoom(prev => ({ ...prev, pinnedMessage: message }));
        // Mark message as pinned locally
        setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isPinned: true } : m));
      }
    });

    // Reactions update notification
    socket.on('reaction_updated', ({ messageId, roomId, reactions }) => {
      if (selectedRoom && roomId === selectedRoom._id) {
        setMessages(prev => prev.map(m => m._id === messageId ? { ...m, reactions } : m));
      }
    });

    // Read receipts update notification
    socket.on('message_read_receipt', ({ messageId, roomId, readBy }) => {
      if (selectedRoom && roomId === selectedRoom._id) {
        setMessages(prev => prev.map(m => m._id === messageId ? { ...m, readBy } : m));
      }
    });

    // Typing alerts
    socket.on('user_typing', ({ userName, roomId }) => {
      if (selectedRoom && roomId === selectedRoom._id) {
        setTypingUsers(prev => ({ ...prev, [userName]: true }));
      }
    });

    socket.on('user_stop_typing', ({ userName, roomId }) => {
      if (selectedRoom && roomId === selectedRoom._id) {
        setTypingUsers(prev => {
          const updated = { ...prev };
          delete updated[userName];
          return updated;
        });
      }
    });

    return () => {
      socket.off('new_message');
      socket.off('message_pinned');
      socket.off('reaction_updated');
      socket.off('message_read_receipt');
      socket.off('user_typing');
      socket.off('user_stop_typing');
    };
  }, [socket, selectedRoom, user]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() && !attachmentUrl.trim()) return;

    try {
      const attachmentsArray = attachmentUrl.trim() ? [attachmentUrl.trim()] : [];
      const response = await fetch(`/api/chat/rooms/${selectedRoom._id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          text: inputText,
          attachments: attachmentsArray
        })
      });
      const data = await response.json();
      if (data.success) {
        setInputText('');
        setAttachmentUrl('');
        setShowAttachmentInput(false);
        setMessages(prev => [...prev, data.message]);
        
        // Emit read receipt for self
        if (socket) {
          socket.emit('read_message', { 
            messageId: data.message._id, 
            roomId: selectedRoom._id, 
            userId: currentUserId 
          });
        }

        setTimeout(scrollToBottom, 50);
      }
    } catch (err) {
      console.error('Failed to send chat message:', err);
    }
  };

  const handleInputChange = (e) => {
    setInputText(e.target.value);

    // Emit typing indicator
    if (socket && selectedRoom) {
      socket.emit('typing', { roomId: selectedRoom._id, userName: user.name });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', { roomId: selectedRoom._id, userName: user.name });
      }, 2000);
    }
  };

  const handlePinMessage = (messageId) => {
    if (socket && selectedRoom) {
      socket.emit('pin_message', { messageId, roomId: selectedRoom._id, userId: currentUserId });
    }
  };

  const handleAddReaction = (messageId, emoji) => {
    if (socket && selectedRoom) {
      socket.emit('add_reaction', { messageId, roomId: selectedRoom._id, userId: currentUserId, emoji });
    }
  };

  const handleSimulateAttachmentUpload = () => {
    // Simulate picking a file and uploading it to Cloudinary/server
    const sampleUrls = [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500', // Task diagram pdf placeholder
      'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=500', // Presentation slide jpg
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500'  // Venue coordinates chart
    ];
    const picked = sampleUrls[Math.floor(Math.random() * sampleUrls.length)];
    setAttachmentUrl(picked);
    setShowAttachmentInput(true);
    alert('Simulated file upload complete! Cloudinary URL generated and added to input form.');
  };

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Community Chats</h1>
          <p>Interact with peers, coordinates volunteers, and fetch real-time directives.</p>
        </div>
      </div>

      <div className="chat-window glass">
        
        {/* Rooms Sidebar */}
        <div className="chat-rooms-sidebar">
          <h4 style={{ fontSize: '13px', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: '8px', paddingLeft: '8px' }}>
            Group Channels
          </h4>
          {rooms.map(room => (
            <div
              key={room._id}
              onClick={() => selectRoom(room)}
              className={`chat-room-card ${selectedRoom?._id === room._id ? 'active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  backgroundColor: room.type === 'volunteer' ? 'var(--color-warning-light)' : 'var(--color-accent-light)',
                  color: room.type === 'volunteer' ? 'var(--color-warning)' : 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {room.type === 'volunteer' ? <Users size={16} /> : <MessageSquare size={16} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h4 style={{ fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {room.name}
                  </h4>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', textTransform: 'capitalize' }}>
                    {room.type} chat
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Messaging Box */}
        <div className="chat-messages-container">
          {selectedRoom ? (
            <>
              {/* Room Top Header bar */}
              <div style={{
                padding: '16px 32px',
                borderBottom: '1px solid var(--color-overlay)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FFFFFF'
              }}>
                <div>
                  <h3 style={{ fontSize: '18px', margin: 0 }}>{selectedRoom.name}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    Channel: {selectedRoom.type} • Members: {selectedRoom.members?.length || 0}
                  </span>
                </div>
              </div>

              {/* Pinned Messages Banner */}
              {selectedRoom.pinnedMessage && (
                <div style={{
                  backgroundColor: 'var(--color-bg)',
                  borderBottom: '1px solid var(--color-overlay)',
                  padding: '10px 32px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <Pin size={14} color="var(--color-accent)" style={{ transform: 'rotate(45deg)' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--color-accent)', display: 'block' }}>
                      Pinned Announcement
                    </span>
                    <p style={{ fontSize: '13px', margin: 0, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {selectedRoom.pinnedMessage.text || 'File Attachment shared'}
                    </p>
                  </div>
                </div>
              )}

              {/* Message Feed list */}
              <div className="chat-messages-log">
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--color-text-muted)' }}>
                    <MessageSquare size={32} style={{ marginBottom: '8px' }} />
                    <p style={{ fontSize: '14px' }}>Welcome to the channel. Post the first message!</p>
                  </div>
                ) : (
                  messages.map(msg => {
                    const isSelf = msg.senderId?._id === currentUserId || msg.senderId === currentUserId;
                    const canPin = user?.role === 'organizer' || user?.role === 'admin';
                    const hasReactions = msg.reactions && msg.reactions.length > 0;
                    
                    // Format read receipts: if self sent, calculate checkmarks
                    const totalRead = msg.readBy?.filter(id => id && id.toString() !== currentUserId).length || 0;
                    
                    return (
                      <div
                        key={msg._id}
                        className={`message-bubble ${isSelf ? 'message-sent' : 'message-received'}`}
                      >
                        {!isSelf && (
                          <span className="message-sender">
                            {msg.senderId?.name} ({msg.senderId?.role})
                          </span>
                        )}
                        
                        {/* Text */}
                        {msg.text && <p style={{ margin: 0, color: 'inherit', fontSize: '14px' }}>{msg.text}</p>}

                        {/* Attachments */}
                        {msg.attachments?.map((url, i) => (
                          <div key={i} style={{ marginTop: '10px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--color-overlay)' }}>
                            <img src={url} alt="Attachment" style={{ display: 'block', maxWidth: '200px', maxHeight: '160px', objectFit: 'cover' }} />
                            <a 
                              href={url} 
                              target="_blank" 
                              rel="noreferrer"
                              style={{
                                display: 'block',
                                padding: '8px 12px',
                                fontSize: '12px',
                                backgroundColor: 'var(--color-bg)',
                                color: 'var(--color-accent)',
                                fontWeight: '600',
                                textAlign: 'center'
                              }}
                            >
                              Open File Attachment
                            </a>
                          </div>
                        ))}

                        {/* Reactions overlay list */}
                        {hasReactions && (
                          <div style={{
                            display: 'flex',
                            gap: '4px',
                            marginTop: '8px',
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            padding: '2px 6px',
                            borderRadius: '12px',
                            alignSelf: 'flex-start',
                            border: '1px solid rgba(255,255,255,0.1)',
                            fontSize: '11px'
                          }}>
                            {msg.reactions.map((r, ri) => (
                              <span key={ri} title={`Reacted by user`}>{r.emoji}</span>
                            ))}
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', gap: '8px' }}>
                          {/* Pin option */}
                          {canPin && !msg.isPinned && (
                            <button 
                              onClick={() => handlePinMessage(msg._id)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: isSelf ? '#FAF9F6' : 'var(--color-accent)',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'inline-flex'
                              }}
                              title="Pin Announcement Message"
                            >
                              <Pin size={11} />
                            </button>
                          )}
                          
                          {/* Emoji reaction popover trigger */}
                          <div style={{ position: 'relative', display: 'inline-flex' }}>
                            <Smile 
                              size={12} 
                              style={{ cursor: 'pointer', opacity: 0.7 }}
                              onClick={() => {
                                const emoji = window.prompt(`Select Reaction emoji:\n${EMOJIS.join(' ')}`);
                                if (EMOJIS.includes(emoji)) {
                                  handleAddReaction(msg._id, emoji);
                                }
                              }}
                            />
                          </div>

                          <span className="message-time">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>

                          {/* Read receipt checkmarks (Self messages only) */}
                          {isSelf && (
                            <span style={{ display: 'inline-flex', opacity: 0.8 }}>
                              {totalRead > 0 ? (
                                <CheckCheck size={12} color="#FAF9F6" />
                              ) : (
                                <Check size={12} color="#FAF9F6" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Typing Alert */}
              {Object.keys(typingUsers).length > 0 && (
                <div style={{ padding: '4px 32px', fontSize: '11px', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                  {Object.keys(typingUsers).join(', ')} is typing...
                </div>
              )}

              {/* File upload drawer */}
              {showAttachmentInput && (
                <div style={{ padding: '12px 32px', backgroundColor: 'var(--color-bg)', borderTop: '1px solid var(--color-overlay)', display: 'flex', gap: '12px' }}>
                  <input
                    type="text"
                    placeholder="Attachment File URL (generated automatically on simulation)..."
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    className="form-input"
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-secondary" onClick={() => setShowAttachmentInput(false)}>
                    Cancel
                  </button>
                </div>
              )}

              {/* Message Input Bar */}
              <form onSubmit={handleSendMessage} className="chat-input-bar">
                <button 
                  type="button" 
                  onClick={handleSimulateAttachmentUpload}
                  className="btn btn-secondary"
                  style={{ padding: '12px' }}
                  title="Simulate Uploading File to Cloudinary"
                >
                  <Paperclip size={18} />
                </button>
                
                <input
                  type="text"
                  placeholder="Write your message here..."
                  value={inputText}
                  onChange={handleInputChange}
                  className="form-input"
                  style={{ flex: 1 }}
                />

                <button type="submit" className="btn btn-primary" style={{ padding: '12px 20px' }}>
                  <Send size={16} />
                </button>
              </form>
            </>
          ) : (
            <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)' }}>
              <div style={{ textAlign: 'center' }}>
                <MessageSquare size={48} style={{ marginBottom: '16px', margin: '0 auto' }} />
                <h3>No chat channels joined</h3>
                <p>Register for events to join group chats.</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default CommunityChat;

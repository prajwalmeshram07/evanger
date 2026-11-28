import React, { useState, useEffect, useRef, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { io } from 'socket.io-client';
import VoiceRoom from '../components/VoiceRoom';
import {
  IconCommunity,
  IconSearch,
  IconCalendar,
  IconBell,
} from '../components/Icons';

const Community = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [currentCommunity, setCurrentCommunity] = useState(null);
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  // UI interactive states
  const [channelTab, setChannelTab] = useState('all'); // all, events, voice, general
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [showInfoPanel, setShowInfoPanel] = useState(true);
  const [filterMode, setFilterMode] = useState('all'); // all | pinned | links
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [newChanData, setNewChanData] = useState({ name: '', type: 'text', category: '💬 General Discussions' });
  const [creatingChannel, setCreatingChannel] = useState(false);

  const [pinnedIds, setPinnedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('evanger_pinned_msgs') || '[]');
    } catch {
      return [];
    }
  });
  const [mutedChannels, setMutedChannels] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('evanger_muted_channels') || '[]');
    } catch {
      return [];
    }
  });
  const [reactions, setReactions] = useState({});

  const messagesEndRef = useRef(null);
  const socketRef = useRef();

  const authHeaders = () => ({
    headers: {
      Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
    },
  });

  // Load ONLY events where the user is Organizer, Volunteer, or Registered Participant
  useEffect(() => {
    const loadEvents = async () => {
      try {
        const config = authHeaders();
        const res = await axios.get('http://localhost:5000/api/community/my-events', config);
        const myEvents = res.data?.data || [];

        setEvents(myEvents);
        if (myEvents.length > 0) {
          setSelectedEventId((prev) =>
            prev && myEvents.some((e) => e._id === prev) ? prev : myEvents[0]._id
          );
        } else {
          setSelectedEventId('');
          setCurrentCommunity(null);
          setChannels([]);
          setSelectedChannel(null);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load events for community', err);
        setLoading(false);
      }
    };

    if (user) loadEvents();
  }, [user, token]);

  // Load community + channels when selectedEventId changes
  const fetchCommunityAndChannels = async (eventId) => {
    if (!eventId) return;
    setLoading(true);
    try {
      const config = authHeaders();
      const commRes = await axios.get(
        `http://localhost:5000/api/community/event/${eventId}`,
        config
      );
      setCurrentCommunity(commRes.data);

      const chanRes = await axios.get(
        `http://localhost:5000/api/community/${commRes.data._id}/channels`,
        config
      );
      const chanList = chanRes.data || [];
      setChannels(chanList);
      if (chanList.length > 0) {
        setSelectedChannel(
          chanList.find((c) => c.type === 'text' || c.type === 'announcement') || chanList[0]
        );
      } else {
        setSelectedChannel(null);
      }
    } catch (error) {
      console.error('Failed to load community', error);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (selectedEventId) {
      fetchCommunityAndChannels(selectedEventId);
    }
  }, [selectedEventId, token]);

  // Setup Socket
  useEffect(() => {
    socketRef.current = io('http://localhost:5000', {
      auth: { token: token || localStorage.getItem('eventflow_token') },
    });

    socketRef.current.on('receive_message', (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    socketRef.current.on('community_members_updated', (payload) => {
      setCurrentCommunity((prev) => {
        if (!prev || String(prev._id) !== String(payload.communityId)) return prev;
        return { ...prev, members: payload.members || [] };
      });
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [token]);

  // Join community room for real-time member updates
  useEffect(() => {
    if (!currentCommunity?._id || !socketRef.current) return;
    socketRef.current.emit('join_community', currentCommunity._id);
    return () => {
      socketRef.current?.emit('leave_community', currentCommunity._id);
    };
  }, [currentCommunity?._id]);

  // Handle Channel Switch
  useEffect(() => {
    if (selectedChannel && selectedChannel.type !== 'voice') {
      const fetchMessages = async () => {
        try {
          const res = await axios.get(
            `http://localhost:5000/api/community/channels/${selectedChannel._id}/messages`,
            authHeaders()
          );
          setMessages(res.data || []);
        } catch (error) {
          console.error('Error fetching messages', error);
          setMessages([]);
        }
      };

      socketRef.current?.emit('join_channel', selectedChannel._id);
      fetchMessages();

      return () => {
        socketRef.current?.emit('leave_channel', selectedChannel._id);
      };
    }
  }, [selectedChannel, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChannel) return;

    const textToSend = newMessage.trim();
    setNewMessage('');
    setShowEmojiPicker(false);

    try {
      const res = await axios.post(
        `http://localhost:5000/api/community/channels/${selectedChannel._id}/messages`,
        { text: textToSend },
        authHeaders()
      );
      const savedMsg = res.data;
      setMessages((prev) => {
        if (prev.some((m) => m._id === savedMsg._id)) return prev;
        return [...prev, savedMsg];
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to send message in this channel');
      setNewMessage(textToSend);
    }
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!newChanData.name.trim() || !currentCommunity) return;
    setCreatingChannel(true);
    try {
      const res = await axios.post(
        `http://localhost:5000/api/community/${currentCommunity._id}/channels`,
        newChanData,
        authHeaders()
      );
      setChannels((prev) => [...prev, res.data]);
      setSelectedChannel(res.data);
      setCreateChannelOpen(false);
      setNewChanData({ name: '', type: 'text', category: '💬 General Discussions' });
    } catch (err) {
      alert(err.response?.data?.message || 'Could not create channel');
    }
    setCreatingChannel(false);
  };

  const togglePinMessage = (msgId) => {
    setPinnedIds((prev) => {
      const next = prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId];
      localStorage.setItem('evanger_pinned_msgs', JSON.stringify(next));
      return next;
    });
  };

  const toggleMuteChannel = () => {
    if (!selectedChannel) return;
    setMutedChannels((prev) => {
      const next = prev.includes(selectedChannel._id)
        ? prev.filter((id) => id !== selectedChannel._id)
        : [...prev, selectedChannel._id];
      localStorage.setItem('evanger_muted_channels', JSON.stringify(next));
      return next;
    });
  };

  const toggleReaction = (msgId, emoji) => {
    setReactions((prev) => {
      const msgReacts = prev[msgId] || {};
      const current = msgReacts[emoji] || 0;
      return {
        ...prev,
        [msgId]: {
          ...msgReacts,
          [emoji]: current > 0 ? 0 : 1,
        },
      };
    });
  };

  const selectedEvent = useMemo(
    () => events.find((e) => e._id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const filteredChannels = useMemo(() => {
    if (channelTab === 'voice') return channels.filter((c) => c.type === 'voice');
    if (channelTab === 'general')
      return channels.filter((c) => c.type === 'text' || c.type === 'announcement');
    if (channelTab === 'qna') return channels.filter((c) => c.type === 'qna' || c.type === 'resource');
    return channels;
  }, [channels, channelTab]);

  const displayedMessages = useMemo(() => {
    let list = messages;
    if (filterMode === 'pinned') {
      list = list.filter((m) => pinnedIds.includes(m._id));
    } else if (filterMode === 'links') {
      list = list.filter((m) => /https?:\/\/|www\./i.test(m.text || ''));
    }
    if (chatSearchQuery.trim()) {
      const q = chatSearchQuery.trim().toLowerCase();
      list = list.filter(
        (m) =>
          (m.text || '').toLowerCase().includes(q) ||
          (m.senderId?.name || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [messages, filterMode, pinnedIds, chatSearchQuery]);

  const pinnedCount = useMemo(
    () => messages.filter((m) => pinnedIds.includes(m._id)).length,
    [messages, pinnedIds]
  );
  const linksCount = useMemo(
    () => messages.filter((m) => /https?:\/\/|www\./i.test(m.text || '')).length,
    [messages]
  );

  // Authoritative event community members with per-event role (Organizer / Volunteer / Participant)
  const realMembers = useMemo(() => {
    const myId = String(user?._id || user?.id || '');
    const rolePriority = { organizer: 0, volunteer: 1, participant: 2 };
    const membersList = currentCommunity?.members || [];

    const mapped = membersList
      .filter((m) => m?.userId)
      .map((m) => {
        const uid = String(m.userId._id || m.userId);
        return {
          id: uid,
          name: m.userId.name || 'Member',
          communityRole: m.communityRole || 'participant',
          isYou: uid === myId,
        };
      });

    mapped.sort((a, b) => {
      const pa = rolePriority[a.communityRole] ?? 3;
      const pb = rolePriority[b.communityRole] ?? 3;
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name);
    });

    return mapped;
  }, [currentCommunity?.members, user]);

  const getRoleBadgeMeta = (communityRole) => {
    switch (communityRole) {
      case 'organizer':
        return {
          label: 'Organizer',
          cls: 'bg-[#0b2113] text-[#a8e86b] dark:bg-[#a8e86b] dark:text-[#07140c]',
        };
      case 'volunteer':
        return {
          label: 'Volunteer',
          cls: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
        };
      default:
        return {
          label: 'Participant',
          cls: 'bg-[#edf6df] text-[#286313] border border-[#cde7b0]',
        };
    }
  };

  const getChannelBadge = (type) => {
    switch (type) {
      case 'announcement':
        return { icon: '📢', bg: 'bg-amber-50 text-amber-700' };
      case 'voice':
        return { icon: '🎤', bg: 'bg-[#e6f5d5] text-[#286313]' };
      case 'resource':
        return { icon: '📁', bg: 'bg-blue-50 text-blue-700' };
      case 'qna':
        return { icon: '❓', bg: 'bg-purple-50 text-purple-700' };
      default:
        return { icon: '#', bg: 'bg-[#edf6df] text-[#286313]' };
    }
  };

  const isMuted = selectedChannel && mutedChannels.includes(selectedChannel._id);

  return (
    <DashboardLayout>
      <div className="max-w-[1440px] mx-auto h-[calc(100vh-128px)] min-h-[580px] flex flex-col lg:flex-row gap-4">
        {/* Left Panel: Communities & Channels */}
        <div className="w-full lg:w-72 xl:w-80 bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex flex-col overflow-hidden shrink-0">
          <div className="p-5 pb-4 border-b border-[#f0eee6]">
            <h1 className="text-xl font-extrabold text-[#111c14]">Community Chat</h1>
            <p className="text-xs text-[#6c776e] mt-0.5">
              Connect, discuss and collaborate with your event community.
            </p>

            {/* Event Switcher */}
            {events.length > 0 && (
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="mt-3 w-full bg-[#f7f6f1] border border-[#e5e3da] rounded-xl px-3 py-2 text-xs font-bold text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              >
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title} ({ev.category})
                  </option>
                ))}
              </select>
            )}

            {currentCommunity?.myCommunityRole === 'organizer' && (
              <button
                type="button"
                onClick={() => setCreateChannelOpen(true)}
                disabled={!currentCommunity}
                className="mt-3 w-full bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold py-2.5 rounded-xl shadow-sm transition-colors disabled:opacity-50"
              >
                + New Channel
              </button>
            )}

            <div className="flex items-center gap-1 mt-4 border-b border-[#f0eee6] -mb-4 pb-2 text-xs font-bold">
              {[
                { key: 'all', label: 'All' },
                { key: 'general', label: 'General' },
                { key: 'qna', label: 'Q&A' },
                { key: 'voice', label: 'Voice' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setChannelTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    channelTab === t.key
                      ? 'bg-[#e6f5d5] text-[#286313]'
                      : 'text-[#6c776e] hover:bg-[#f7f6f1]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {loading ? (
              <p className="text-xs text-gray-500 p-4 text-center">Loading channels...</p>
            ) : events.length === 0 ? (
              <div className="p-4 text-center space-y-1.5">
                <p className="text-xs font-bold text-[#111c14]">No Event Chats Yet</p>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  You only see chats for events you organize, volunteer in, or register for.
                </p>
              </div>
            ) : filteredChannels.length === 0 ? (
              <p className="text-xs text-gray-500 p-4 text-center">No channels in this tab.</p>
            ) : (
              filteredChannels.map((channel) => {
                const active = selectedChannel?._id === channel._id;
                const badge = getChannelBadge(channel.type);
                return (
                  <button
                    key={channel._id}
                    type="button"
                    onClick={() => {
                      setSelectedChannel(channel);
                      setFilterMode('all');
                    }}
                    className={`w-full text-left p-3 rounded-xl flex items-center gap-3 transition-all ${
                      active
                        ? 'bg-[#edf6df] border border-[#cde7b0]'
                        : 'hover:bg-[#f7f6f1] border border-transparent'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        active ? 'bg-[#0b2113] text-[#a8e86b]' : badge.bg
                      }`}
                    >
                      {badge.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[#111c14] truncate">
                        # {channel.name}
                      </p>
                      <p className="text-[11px] text-[#6c776e] truncate mt-0.5">
                        {channel.category || channel.type}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center Panel: Active Channel Chat or Voice Room */}
        <div className="flex-1 bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex flex-col overflow-hidden min-w-0">
          {selectedChannel ? (
            <>
              {/* Chat Header */}
              <div className="px-5 py-3.5 border-b border-[#f0eee6] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0b2113] text-[#a8e86b] flex items-center justify-center font-bold text-sm shrink-0">
                    {getChannelBadge(selectedChannel.type).icon}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-[#111c14] truncate">
                      # {selectedChannel.name}
                    </h2>
                    <p className="text-[11px] text-[#6c776e] truncate">
                      {currentCommunity?.name} • {realMembers.length} active participant
                      {realMembers.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFilterMode(filterMode === 'pinned' ? 'all' : 'pinned')}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs transition-colors ${
                      filterMode === 'pinned'
                        ? 'bg-[#e6f5d5] border-[#a8e86b] text-[#286313]'
                        : 'border-[#e5e3da] text-[#4a574d] hover:bg-[#f7f6f1]'
                    }`}
                    title="Show pinned messages"
                  >
                    📌
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatSearchOpen((v) => !v)}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                      chatSearchOpen
                        ? 'bg-[#e6f5d5] border-[#a8e86b] text-[#286313]'
                        : 'border-[#e5e3da] text-[#4a574d] hover:bg-[#f7f6f1]'
                    }`}
                    title="Search in channel"
                  >
                    <IconSearch className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInfoPanel((v) => !v)}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition-colors ${
                      showInfoPanel
                        ? 'bg-[#0b2113] border-[#0b2113] text-white'
                        : 'border-[#e5e3da] text-[#4a574d] hover:bg-[#f7f6f1]'
                    }`}
                    title="Toggle channel info"
                  >
                    ⓘ
                  </button>
                </div>
              </div>

              {chatSearchOpen && (
                <div className="px-5 py-2.5 bg-[#faf9f5] border-b border-[#f0eee6] flex items-center gap-2">
                  <IconSearch className="w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={chatSearchQuery}
                    onChange={(e) => setChatSearchQuery(e.target.value)}
                    placeholder="Search messages or sender name..."
                    className="flex-1 bg-transparent text-xs font-medium text-[#111c14] focus:outline-none"
                  />
                  {chatSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setChatSearchQuery('')}
                      className="text-xs text-gray-500 hover:text-black"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}

              {selectedChannel.type === 'voice' ? (
                <div className="flex-1 bg-[#1e2920] overflow-y-auto">
                  <VoiceRoom
                    channelId={selectedChannel._id}
                    userId={user?._id || user?.id}
                    token={token}
                  />
                </div>
              ) : (
                <>
                  {/* Messages Area */}
                  <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-[#faf9f5]">
                    {displayedMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center py-10">
                        <div className="w-14 h-14 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center text-2xl mb-3">
                          {getChannelBadge(selectedChannel.type).icon}
                        </div>
                        <h3 className="text-base font-extrabold text-[#111c14]">
                          {filterMode === 'pinned'
                            ? 'No pinned messages'
                            : filterMode === 'links'
                            ? 'No shared links yet'
                            : `Welcome to #${selectedChannel.name}`}
                        </h3>
                        <p className="text-xs text-[#6c776e] mt-1 max-w-xs">
                          {filterMode !== 'all'
                            ? 'Switch back to all messages or pin a message in chat.'
                            : 'Start the conversation with your event community below.'}
                        </p>
                      </div>
                    ) : (
                      displayedMessages.map((msg) => {
                        const senderId = msg.senderId?._id || msg.senderId;
                        const isMe = String(senderId) === String(user?._id || user?.id);
                        const senderName = msg.senderId?.name || 'Member';
                        const isPinned = pinnedIds.includes(msg._id);
                        const msgReacts = reactions[msg._id] || {};

                        return (
                          <div
                            key={msg._id}
                            className={`flex items-start gap-3 group ${
                              isMe ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {!isMe && (
                              <div className="w-9 h-9 rounded-full bg-[#0b2113] text-[#a8e86b] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                {senderName.charAt(0).toUpperCase()}
                              </div>
                            )}

                            <div
                              className={`max-w-[78%] rounded-2xl px-4 py-3 shadow-[0_1px_4px_rgba(0,0,0,0.04)] border ${
                                isMe
                                  ? 'bg-[#edf6df] border-[#d3e8b5] text-[#111c14]'
                                  : 'bg-white border-[#ebe9e1] text-[#111c14]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-4 mb-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs font-extrabold text-[#111c14] truncate">
                                    {senderName}
                                  </span>
                                  {(() => {
                                    const memberMatch = realMembers.find(
                                      (rm) => rm.id === String(senderId)
                                    );
                                    const roleKey =
                                      msg.senderCommunityRole ||
                                      memberMatch?.communityRole ||
                                      'participant';
                                    const badgeMeta = getRoleBadgeMeta(roleKey);
                                    return (
                                      <span
                                        className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badgeMeta.cls}`}
                                      >
                                        {badgeMeta.label}
                                      </span>
                                    );
                                  })()}
                                </div>
                                <span className="text-[10.5px] text-[#758077] shrink-0">
                                  {new Date(msg.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                  {isMe ? ' ✓✓' : ''}
                                </span>
                              </div>
                              <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">
                                {msg.text}
                              </p>

                              {/* Interactive Reaction & Pin Row */}
                              <div className="mt-2 flex items-center gap-1.5">
                                {['👍', '🎉'].map((emoji) => (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => toggleReaction(msg._id, emoji)}
                                    className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                                      msgReacts[emoji]
                                        ? 'bg-[#d8efc0] border-[#9be259] text-[#1c4b14] font-bold'
                                        : 'bg-[#f7f6f1] border-[#e8e6dd] text-[#6c776e] opacity-0 group-hover:opacity-100'
                                    }`}
                                  >
                                    {emoji} {msgReacts[emoji] ? msgReacts[emoji] : ''}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => togglePinMessage(msg._id)}
                                  className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                                    isPinned
                                      ? 'bg-amber-50 border-amber-200 text-amber-700 font-bold'
                                      : 'bg-[#f7f6f1] border-[#e8e6dd] text-[#6c776e] opacity-0 group-hover:opacity-100'
                                  }`}
                                >
                                  {isPinned ? '📌 Pinned' : 'Pin'}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Composer */}
                  <div className="p-4 bg-white border-t border-[#f0eee6] relative">
                    {showEmojiPicker && (
                      <div className="absolute bottom-16 right-16 bg-white border border-[#e5e3da] rounded-xl shadow-xl p-2 flex gap-1.5 z-20">
                        {['👍', '🎉', '🔥', '🙌', '✅', '🚀'].map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setNewMessage((prev) => prev + em)}
                            className="w-8 h-8 rounded-lg hover:bg-[#f7f6f1] text-base"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleSendMessage} className="flex items-center gap-2.5">
                      <div className="flex-1 flex items-center bg-[#faf9f5] border border-[#e5e3da] rounded-xl px-3.5 py-2.5">
                        <input
                          type="text"
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder={`Message #${selectedChannel.name}...`}
                          className="flex-1 bg-transparent text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowEmojiPicker((v) => !v)}
                          className="text-gray-500 hover:text-[#111c14] text-base ml-2"
                          title="Insert emoji"
                        >
                          ☺
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={!newMessage.trim()}
                        className="w-11 h-11 rounded-xl bg-[#0b2113] hover:bg-[#143520] text-[#a8e86b] flex items-center justify-center shadow-sm transition-colors disabled:opacity-40"
                        title="Send message"
                      >
                        ➤
                      </button>
                    </form>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mb-4">
                <IconCommunity className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-extrabold text-[#111c14]">No channel selected</h3>
              <p className="text-xs text-[#6c776e] mt-1">
                Select an event community and channel on the left to start chatting.
              </p>
            </div>
          )}
        </div>

        {/* Right Panel: Channel Info & Real Members */}
        {showInfoPanel && selectedChannel && (
          <div className="hidden xl:flex w-72 bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex-col overflow-hidden shrink-0">
            <div className="p-5 border-b border-[#f0eee6]">
              <div className="w-12 h-12 rounded-2xl bg-[#0b2113] text-[#a8e86b] flex items-center justify-center font-bold text-lg mb-3">
                {getChannelBadge(selectedChannel.type).icon}
              </div>
              <h3 className="text-base font-extrabold text-[#111c14]">{selectedChannel.name}</h3>
              <p className="text-xs text-[#6c776e] mt-1">
                {currentCommunity?.name || 'Event Community'}
              </p>

              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <div className="bg-[#f7f8f3] border border-[#ebe9e1] rounded-xl p-3 flex items-center gap-2">
                  <IconCommunity className="w-4 h-4 text-[#3e8c22]" />
                  <div>
                    <p className="text-sm font-extrabold text-[#111c14] leading-none">
                      {realMembers.length}
                    </p>
                    <p className="text-[10px] text-[#6c776e] mt-0.5">Active</p>
                  </div>
                </div>
                <div className="bg-[#f7f8f3] border border-[#ebe9e1] rounded-xl p-3 flex items-center gap-2">
                  <IconCalendar className="w-4 h-4 text-[#3e8c22]" />
                  <div>
                    <p className="text-sm font-extrabold text-[#111c14] leading-none">
                      {channels.length}
                    </p>
                    <p className="text-[10px] text-[#6c776e] mt-0.5">Channels</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Settings & Filters */}
            <div className="p-4 space-y-1 border-b border-[#f0eee6] text-xs">
              <button
                type="button"
                onClick={toggleMuteChannel}
                className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-[#f7f6f1]"
              >
                <span className="flex items-center gap-2 font-bold text-[#111c14]">
                  <IconBell className="w-4 h-4 text-[#3e8c22]" /> Notifications
                </span>
                <span
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                    isMuted ? 'bg-gray-300 justify-start' : 'bg-[#47a426] justify-end'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode(filterMode === 'pinned' ? 'all' : 'pinned')}
                className={`w-full flex items-center justify-between px-2 py-2 rounded-xl transition-colors ${
                  filterMode === 'pinned' ? 'bg-[#edf6df] text-[#286313]' : 'hover:bg-[#f7f6f1]'
                }`}
              >
                <span className="font-bold">📌 Pinned Messages</span>
                <span className="font-bold text-[#6c776e]">{pinnedCount} ›</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode(filterMode === 'links' ? 'all' : 'links')}
                className={`w-full flex items-center justify-between px-2 py-2 rounded-xl transition-colors ${
                  filterMode === 'links' ? 'bg-[#edf6df] text-[#286313]' : 'hover:bg-[#f7f6f1]'
                }`}
              >
                <span className="font-bold">🔗 Shared Links</span>
                <span className="font-bold text-[#6c776e]">{linksCount} ›</span>
              </button>
            </div>

            {/* Real Members List */}
            <div className="p-4 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold text-[#111c14]">
                  Members ({realMembers.length})
                </h4>
              </div>
              <div className="space-y-2.5">
                {realMembers.map((m) => {
                  const badgeMeta = getRoleBadgeMeta(m.communityRole);
                  return (
                    <div key={m.id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#0b2113] text-[#a8e86b] font-bold text-xs flex items-center justify-center shrink-0 relative">
                          {m.name.charAt(0).toUpperCase()}
                          <span className="w-2 h-2 rounded-full bg-[#64c238] border border-white absolute bottom-0 right-0" />
                        </div>
                        <span className="text-xs font-bold text-[#111c14] truncate">
                          {m.name}
                          {m.isYou && (
                            <span className="ml-1 text-[10px] font-semibold text-[#6c776e]">
                              (You)
                            </span>
                          )}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badgeMeta.cls}`}
                      >
                        {badgeMeta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Channel Modal */}
      {createChannelOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#111c14]">Create New Channel</h3>
              <button
                type="button"
                onClick={() => setCreateChannelOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateChannel} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3a493e] mb-1">Channel Name</label>
                <input
                  type="text"
                  required
                  value={newChanData.name}
                  onChange={(e) => setNewChanData({ ...newChanData, name: e.target.value })}
                  placeholder="e.g. team-updates"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e3da] text-sm focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#3a493e] mb-1">Type</label>
                  <select
                    value={newChanData.type}
                    onChange={(e) => setNewChanData({ ...newChanData, type: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e5e3da] text-xs font-semibold"
                  >
                    <option value="text">Text Chat</option>
                    <option value="announcement">Announcement</option>
                    <option value="qna">Q&A</option>
                    <option value="voice">Voice Room</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3a493e] mb-1">Category</label>
                  <input
                    type="text"
                    value={newChanData.category}
                    onChange={(e) => setNewChanData({ ...newChanData, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#e5e3da] text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateChannelOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingChannel}
                  className="px-5 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold hover:bg-[#143520] disabled:opacity-50"
                >
                  {creatingChannel ? 'Creating...' : 'Create Channel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Community;

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  MessageSquare, 
  ThumbsUp, 
  Search, 
  PlusCircle, 
  X, 
  Calendar, 
  Tag, 
  MessageCircle,
  HelpCircle
} from 'lucide-react';

const QAForum = () => {
  const { user, token } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAskModal, setShowAskModal] = useState(false);
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);
  
  // Forms state
  const [newQuestion, setNewQuestion] = useState({
    title: '',
    content: '',
    eventId: '',
    tags: ''
  });
  const [answerContent, setAnswerContent] = useState('');
  const [formError, setFormError] = useState('');

  const fetchQuestions = async (searchQuery = '') => {
    try {
      const url = searchQuery ? `/api/questions?search=${encodeURIComponent(searchQuery)}` : '/api/questions';
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setQuestions(data.questions);
      }
    } catch (err) {
      console.error('Failed to fetch questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/events');
      const data = await response.json();
      if (data.success) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    }
  };

  useEffect(() => {
    fetchQuestions();
    fetchEvents();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchQuestions(search);
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newQuestion.title || !newQuestion.content) {
      setFormError('Please provide both title and details.');
      return;
    }

    try {
      const tagsArray = newQuestion.tags.split(',').map(tag => tag.trim()).filter(Boolean);
      const response = await fetch('/api/questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: newQuestion.title,
          content: newQuestion.content,
          eventId: newQuestion.eventId || null,
          tags: tagsArray
        })
      });
      const data = await response.json();

      if (data.success) {
        setShowAskModal(false);
        setNewQuestion({ title: '', content: '', eventId: '', tags: '' });
        fetchQuestions();
      } else {
        setFormError(data.message || 'Failed to submit question.');
      }
    } catch (err) {
      setFormError('Server error.');
    }
  };

  const handlePostAnswer = async (e, questionId) => {
    e.preventDefault();
    if (!answerContent.trim()) return;

    try {
      const response = await fetch(`/api/questions/${questionId}/answers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content: answerContent })
      });
      const data = await response.json();

      if (data.success) {
        setAnswerContent('');
        // Update list
        setQuestions(prev => prev.map(q => q._id === questionId ? data.question : q));
      }
    } catch (err) {
      console.error('Failed to post answer:', err);
    }
  };

  const handleVote = async (questionId) => {
    try {
      const response = await fetch(`/api/questions/${questionId}/vote`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setQuestions(prev => prev.map(q => {
          if (q._id === questionId) {
            return { ...q, votes: data.votes, upvotedBy: data.upvotedBy };
          }
          return q;
        }));
      }
    } catch (err) {
      console.error('Failed to upvote:', err);
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Campus Discussion Forum</h1>
          <p>Ask doubts, check requirements, and get help from organizers & seniors.</p>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setFormError('');
          setShowAskModal(true);
        }}>
          <PlusCircle size={18} /> Ask Question
        </button>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearchSubmit} className="glass" style={{
        padding: '16px 20px',
        borderRadius: '16px',
        display: 'flex',
        gap: '16px',
        marginBottom: '32px',
        border: '1px solid var(--color-overlay)'
      }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '12px', color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            placeholder="Search discussion threads, questions, or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '44px', width: '100%' }}
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ minWidth: '120px' }}>
          Search
        </button>
      </form>

      {/* Questions list */}
      {loading ? (
        <div style={{ display: 'flex', minHeight: '40vh', alignItems: 'center', justifyContent: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-headings)' }}>Loading Discussions...</h2>
        </div>
      ) : questions.length === 0 ? (
        <div className="glass" style={{ textAlign: 'center', padding: '64px 0' }}>
          <HelpCircle size={48} color="var(--color-text-muted)" style={{ marginBottom: '16px' }} />
          <h3>No discussion threads found</h3>
          <p style={{ color: 'var(--color-text-muted)' }}>Type another keyword or start a new discussion.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {questions.map(q => {
            const isExpanded = expandedQuestionId === q._id;
            const hasUpvoted = q.upvotedBy?.includes(user.id);

            return (
              <div key={q._id} className="glass panel" style={{ 
                margin: 0, 
                transition: 'all 0.3s',
                border: isExpanded ? '2px solid var(--color-accent)' : '1px solid var(--color-overlay)'
              }}>
                {/* Thread Overview */}
                <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                  {/* Vote button */}
                  <button 
                    onClick={() => handleVote(q._id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      background: hasUpvoted ? 'var(--color-accent-light)' : 'var(--color-bg)',
                      border: `1px solid ${hasUpvoted ? 'var(--color-accent)' : 'var(--color-overlay)'}`,
                      borderRadius: '12px',
                      padding: '10px 14px',
                      cursor: 'pointer',
                      color: hasUpvoted ? 'var(--color-accent)' : 'var(--color-text-muted)',
                      transition: 'all 0.2s',
                      minWidth: '52px'
                    }}
                  >
                    <ThumbsUp size={18} style={{ marginBottom: '4px' }} fill={hasUpvoted ? 'var(--color-accent)' : 'none'} />
                    <strong style={{ fontSize: '15px' }}>{q.votes}</strong>
                  </button>

                  {/* Text contents */}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                      {q.eventId && (
                        <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={11} /> {q.eventId?.title || 'Linked Event'}
                        </span>
                      )}
                      {q.tags.map((tag, i) => (
                        <span key={i} className="badge badge-success" style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-secondary)', border: '1px solid var(--color-overlay)' }}>
                          <Tag size={10} style={{ marginRight: '2px' }} /> {tag}
                        </span>
                      ))}
                    </div>

                    <h3 
                      style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px', cursor: 'pointer', color: 'var(--color-primary)' }}
                      onClick={() => setExpandedQuestionId(isExpanded ? null : q._id)}
                    >
                      {q.title}
                    </h3>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', marginBottom: '16px' }}>
                      {q.content}
                    </p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      <span>Asked by <strong>{q.askedBy?.name}</strong> ({q.askedBy?.department || 'CSE'}) • {new Date(q.createdAt).toLocaleDateString()}</span>
                      <button 
                        onClick={() => setExpandedQuestionId(isExpanded ? null : q._id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-accent)',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <MessageCircle size={14} /> 
                        {q.answers.length} {q.answers.length === 1 ? 'Answer' : 'Answers'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Answers Section */}
                {isExpanded && (
                  <div style={{ marginTop: '24px', borderTop: '1px solid var(--color-overlay)', paddingTop: '24px' }}>
                    <h4 style={{ marginBottom: '16px', fontSize: '15px' }}>Answers Thread ({q.answers.length})</h4>
                    
                    {q.answers.length === 0 ? (
                      <p style={{ color: 'var(--color-text-muted)', fontStyle: 'italic', marginBottom: '24px', fontSize: '13px' }}>
                        No answers posted yet. Help this peer out by posting a response!
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                        {q.answers.map(ans => (
                          <div key={ans._id} style={{
                            padding: '16px',
                            backgroundColor: ans.answeredBy?.role === 'organizer' ? 'var(--color-accent-light)' : 'var(--color-bg)',
                            borderRadius: '12px',
                            border: `1px solid ${ans.answeredBy?.role === 'organizer' ? 'var(--color-accent)' : 'var(--color-overlay)'}`
                          }}>
                            <p style={{ fontSize: '14px', marginBottom: '8px' }}>{ans.content}</p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                              <span>
                                By <strong>{ans.answeredBy?.name}</strong> ({ans.answeredBy?.department || 'Faculty'}) 
                                {ans.answeredBy?.role === 'organizer' && <span className="badge badge-success" style={{ marginLeft: '8px', fontSize: '8px' }}>Organizer</span>}
                              </span>
                              <span>{new Date(ans.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Submit Answer Form */}
                    <form onSubmit={(e) => handlePostAnswer(e, q._id)} style={{ display: 'flex', gap: '12px' }}>
                      <input
                        type="text"
                        placeholder="Write a clear, helpful answer..."
                        value={answerContent}
                        onChange={(e) => setAnswerContent(e.target.value)}
                        className="form-input"
                        style={{ flex: 1 }}
                      />
                      <button type="submit" className="btn btn-primary">
                        Post Answer
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Ask Question Modal */}
      {showAskModal && (
        <div className="modal-overlay" onClick={() => setShowAskModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <form onSubmit={handleAskQuestion} style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '22px' }}>Ask the Campus Community</h2>
                <button type="button" className="modal-close" onClick={() => setShowAskModal(false)}>
                  <X size={24} />
                </button>
              </div>

              {formError && (
                <div style={{
                  backgroundColor: 'rgba(231, 76, 60, 0.1)',
                  color: 'var(--color-danger)',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}>
                  {formError}
                </div>
              )}

              <div className="form-group">
                <label>Question Summary Title</label>
                <input
                  type="text"
                  placeholder="e.g. Will laptops be provided for ML workshop labs?"
                  value={newQuestion.title}
                  onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Details & Context</label>
                <textarea
                  rows="4"
                  placeholder="Explain your doubt in detail so organizers or peers can assist you effectively..."
                  value={newQuestion.content}
                  onChange={(e) => setNewQuestion({ ...newQuestion, content: e.target.value })}
                  className="form-input"
                  style={{ resize: 'none' }}
                ></textarea>
              </div>

              <div className="form-group">
                <label>Link to Specific Campus Event (Optional)</label>
                <select
                  value={newQuestion.eventId}
                  onChange={(e) => setNewQuestion({ ...newQuestion, eventId: e.target.value })}
                  className="form-input"
                >
                  <option value="">-- General / College-Wide --</option>
                  {events.map(evt => (
                    <option key={evt._id} value={evt._id}>
                      {evt.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. workshop, python, venue"
                  value={newQuestion.tags}
                  onChange={(e) => setNewQuestion({ ...newQuestion, tags: e.target.value })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '32px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAskModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QAForum;

import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const Forum = () => {
  const { eventId } = useParams();
  const { user, token } = useSelector(state => state.auth);
  
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswers, setNewAnswers] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  const fetchQuestions = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/forum/questions/${eventId}`);
      setQuestions(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [eventId]);

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      await axios.post('http://localhost:5000/api/forum/question', {
        eventId,
        title: 'Question',
        description: newQuestion
      }, config);
      setNewQuestion('');
      fetchQuestions();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAnswer = async (e, qId) => {
    e.preventDefault();
    if (!newAnswers[qId]?.trim()) return;
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      await axios.post('http://localhost:5000/api/forum/answer', {
        questionId: qId,
        answer: newAnswers[qId]
      }, config);
      setNewAnswers({ ...newAnswers, [qId]: '' });
      fetchQuestions();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredQuestions = questions.filter(q => q.description.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Event Q&A Forum</h1>
          <p className="text-gray-500">Ask questions and interact with the organizers.</p>
        </div>

        {/* Search */}
        <div className="mb-8 relative">
          <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">🔍</span>
          <input 
            type="text" 
            placeholder="Search questions..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-2xl text-sm shadow-sm focus:ring-brand-accent focus:border-brand-accent"
          />
        </div>

        {/* Ask Question (Students Only) */}
        {user?.role === 'student' && (
          <form onSubmit={handleAskQuestion} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm mb-8 flex gap-4">
            <input 
              type="text" 
              placeholder="What would you like to know?" 
              value={newQuestion}
              onChange={e => setNewQuestion(e.target.value)}
              className="flex-grow px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm"
              required
            />
            <button type="submit" className="bg-brand-dark text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-opacity-90 shadow-sm">
              Ask
            </button>
          </form>
        )}

        {/* Questions List */}
        <div className="space-y-6">
          {filteredQuestions.map(q => (
            <div key={q._id} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-brand-accent text-white rounded-full flex items-center justify-center font-bold">
                    {q.askedBy.name[0]}
                  </div>
                  <div>
                    <p className="font-bold text-brand-dark text-sm">{q.askedBy.name}</p>
                    <p className="text-xs text-gray-500">{new Date(q.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
              <p className="text-gray-700 mb-6">{q.description}</p>

              {/* Answers */}
              <div className="bg-[#f4f3f0] rounded-2xl p-4 space-y-4 mb-4">
                {q.answers.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-2">No answers yet.</p>
                ) : (
                  q.answers.map(a => (
                    <div key={a._id} className="flex space-x-3 items-start">
                      <div className="w-8 h-8 bg-brand-dark text-white rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {a.answeredBy.name[0]}
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-gray-200 flex-grow shadow-sm">
                        <div className="flex justify-between items-baseline mb-1">
                          <p className="font-bold text-xs text-brand-dark">{a.answeredBy.name} <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded text-[10px] ml-1 uppercase">{a.answeredBy.role}</span></p>
                        </div>
                        <p className="text-sm text-gray-600">{a.answer}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Answer Form (Organizers) */}
              {(user?.role === 'organizer' || user?.role === 'admin') && (
                <form onSubmit={(e) => handleAnswer(e, q._id)} className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Type an official answer..." 
                    value={newAnswers[q._id] || ''}
                    onChange={e => setNewAnswers({...newAnswers, [q._id]: e.target.value})}
                    className="flex-grow px-4 py-2 border border-gray-200 rounded-lg text-sm"
                    required
                  />
                  <button type="submit" className="bg-brand-accent text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90">Reply</button>
                </form>
              )}
            </div>
          ))}
          {filteredQuestions.length === 0 && (
            <p className="text-center text-gray-500 py-12">No questions found.</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Forum;

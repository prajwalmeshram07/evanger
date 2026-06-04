import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle, RefreshCw, AlertCircle, HelpCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

const quizData = {
  java: [
    {
      q: "Which of the following is NOT a concept of Object Oriented Programming in Java?",
      o: ["Inheritance", "Compilation", "Polymorphism", "Encapsulation"],
      a: 1,
      e: "OOP concepts are Inheritance, Polymorphism, Encapsulation, and Abstraction. Compilation is a process of converting code to bytecode."
    },
    {
      q: "What is the size of 'float' data type in Java?",
      o: ["4 bytes", "8 bytes", "2 bytes", "1 byte"],
      a: 0,
      e: "In Java, float is 32-bit single-precision (4 bytes), whereas double is 64-bit (8 bytes)."
    },
    {
      q: "Which keyword is used to prevent method overriding in Java?",
      o: ["static", "abstract", "final", "private"],
      a: 2,
      e: "The 'final' keyword on a method declaration prevents it from being overridden by subclasses."
    },
    {
      q: "What is the parent class of all Exceptions in Java?",
      o: ["Error", "RuntimeException", "Throwable", "Exception"],
      a: 2,
      e: "The 'Throwable' class is the superclass of all errors and exceptions in the Java language."
    },
    {
      q: "Which of these is stored in the Stack memory?",
      o: ["Object Instances", "Local Variables", "Class Definitions", "Static Variables"],
      a: 1,
      e: "Java Stack memory is used for the execution of threads. It stores local variables and method call stacks. Objects are stored in the Heap."
    }
  ],
  react: [
    {
      q: "What is the primary benefit of the Virtual DOM in React?",
      o: [
        "It directly updates the browser HTML in real-time.",
        "It improves performance by minimizing direct DOM manipulation.",
        "It replaces CSS animations.",
        "It automates backend API queries."
      ],
      a: 1,
      e: "Virtual DOM compares changes using a diffing algorithm and updates only the modified parts in the actual DOM, which is much faster."
    },
    {
      q: "Which Hook is used to perform side effects in a functional React component?",
      o: ["useState", "useContext", "useEffect", "useMemo"],
      a: 2,
      e: "useEffect Hook lets you perform side effects (fetching data, subscriptions, DOM changes) in functional components."
    },
    {
      q: "What is the strict rule about calling React Hooks?",
      o: [
        "They can only be called inside loops.",
        "They must be called at the top level of React functions.",
        "They should be called inside standard JS helper functions.",
        "They can only be called in class components."
      ],
      a: 1,
      e: "Hooks must be called at the top level of functional components. Do not call Hooks inside loops, conditions, or nested functions."
    },
    {
      q: "How do you pass data from a parent component down to a child component?",
      o: ["Using Context", "Using State", "Using Props", "Using Redux"],
      a: 2,
      e: "Props (properties) are read-only variables passed from a parent component to a child component."
    },
    {
      q: "What does useMemo hook return?",
      o: ["A state variable", "A memoized callback function", "A memoized value", "A reference to a DOM node"],
      a: 2,
      e: "useMemo returns a memoized value, while useCallback returns a memoized callback function."
    }
  ],
  node: [
    {
      q: "What design pattern is Node.js built around for handling concurrency?",
      o: ["Multi-threaded blocking", "Single-threaded Event Loop", "Fork-join parallelism", "Publish-subscribe sync"],
      a: 1,
      e: "Node.js uses a single-threaded Event Loop with non-blocking I/O to handle thousands of concurrent connections efficiently."
    },
    {
      q: "Which of the following Core modules in Node.js handles file path operations?",
      o: ["fs", "path", "url", "http"],
      a: 1,
      e: "The 'path' module provides utilities for working with file and directory paths."
    },
    {
      q: "What command is used to install project dependencies listed in package.json?",
      o: ["npm run install", "npm install", "npm start", "node install"],
      a: 1,
      e: "'npm install' reads the dependencies object in package.json and installs all listed packages."
    },
    {
      q: "What is the purpose of 'module.exports' in Node.js CommonJS?",
      o: ["To run a shell script", "To expose functions/objects for import in other files", "To install a global package", "To define package metadata"],
      a: 1,
      e: "'module.exports' is the object that gets returned when another file requires that module."
    },
    {
      q: "Which npm command is used to run custom scripts defined in package.json?",
      o: ["npm <script-name>", "npm start only", "npm run <script-name>", "node run <script-name>"],
      a: 2,
      e: "To run custom scripts (e.g., dev, test, build), you use 'npm run <script-name>'."
    }
  ],
  dbms: [
    {
      q: "Which of the following SQL constraints ensures all values in a column are distinct?",
      o: ["UNIQUE", "NOT NULL", "CHECK", "FOREIGN KEY"],
      a: 0,
      e: "The UNIQUE constraint ensures that all values in a column are different from each other."
    },
    {
      q: "What does the 'A' in ACID transactions stand for?",
      o: ["Availability", "Atomicity", "Association", "Agreement"],
      a: 1,
      e: "Atomicity ensures that all statements within a transaction are completed successfully; otherwise, the entire transaction is rolled back."
    },
    {
      q: "Which SQL clause is used to filter records in a group generated by GROUP BY?",
      o: ["WHERE", "ORDER BY", "HAVING", "LIMIT"],
      a: 2,
      e: "The HAVING clause was added to SQL because the WHERE keyword could not be used with aggregate functions. HAVING filters groups."
    },
    {
      q: "In MongoDB, what is equivalent to a 'Table' in relational databases?",
      o: ["Document", "Field", "Collection", "Schema"],
      a: 2,
      e: "A MongoDB collection is a group of BSON documents. It is equivalent to a Table in RDBMS."
    },
    {
      q: "What is a Foreign Key?",
      o: [
        "A key that uniquely identifies a row in the same table.",
        "A key used for indexing files.",
        "A column in one table that links to the primary key of another table.",
        "A key used to encrypt passwords."
      ],
      a: 2,
      e: "A Foreign Key is a field in one table that uniquely identifies a row in another table, establishing a logical link between them."
    }
  ],
  os: [
    {
      q: "What is a deadlock in Operating Systems?",
      o: [
        "When the CPU temperature gets too high.",
        "A state where a set of processes are blocked because each process holds a resource and waits for another resource held by another process.",
        "When the hard disk drive is full.",
        "A standard process termination sequence."
      ],
      a: 1,
      e: "Deadlock occurs when processes are unable to proceed because they are mutually waiting for resources held by each other."
    },
    {
      q: "What is Virtual Memory?",
      o: [
        "Memory stored in cloud services.",
        "Memory allocated by external GPU.",
        "A storage allocation scheme in which secondary memory can be addressed as though it were part of primary memory.",
        "Virtual reality simulator memory."
      ],
      a: 2,
      e: "Virtual memory allows the execution of processes that may not be completely in physical main memory by mapping virtual pages to disk blocks."
    },
    {
      q: "Which CPU scheduling algorithm gives the lowest average waiting time?",
      o: ["First-Come First-Served (FCFS)", "Round Robin (RR)", "Shortest Job First (SJF)", "Priority Scheduling"],
      a: 2,
      e: "Shortest Job First (SJF) scheduling is optimal, giving the minimum average waiting time for a given set of processes."
    },
    {
      q: "What is the purpose of a Semaphore in OS concurrency?",
      o: [
        "To allocate CPU cycles.",
        "To solve the critical section problem and synchronize process actions.",
        "To encrypt files on disk.",
        "To handle page faults."
      ],
      a: 1,
      e: "A semaphore is a variable or abstract data type used to control access to a common resource by multiple processes in concurrent systems."
    },
    {
      q: "What is a Page Fault?",
      o: [
        "An error in coding syntax.",
        "When a requested page is not loaded in the physical RAM main memory.",
        "A hardware sector failure.",
        "When a web page fails to load in a browser."
      ],
      a: 1,
      e: "A page fault occurs when a program attempts to access a block of memory that is mapped in virtual memory but not loaded in physical RAM."
    }
  ]
};

const PracticeZone = () => {
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const handleSelectTopic = (topic) => {
    setSelectedTopic(topic);
    setAnswers({});
    setSubmitted(false);
    setScore(0);
  };

  const handleAnswerSelect = (questionIndex, optionIndex) => {
    if (submitted) return;
    setAnswers({ ...answers, [questionIndex]: optionIndex });
  };

  const handleSubmitQuiz = () => {
    const questions = quizData[selectedTopic];
    let correctCount = 0;
    
    questions.forEach((q, idx) => {
      if (answers[idx] === q.a) {
        correctCount++;
      }
    });

    setScore(correctCount);
    setSubmitted(true);

    // Confetti effect on high score
    if (correctCount >= 4) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setScore(0);
  };

  const topics = [
    { id: 'java', name: 'Java Core', desc: 'Object-Oriented Programming, Memory models, exceptions & streams.' },
    { id: 'react', name: 'React JS', desc: 'Hooks, Virtual DOM, components lifecycle, state & rendering.' },
    { id: 'node', name: 'Node.js', desc: 'Event Loop, non-blocking I/O, package manager, standard modules.' },
    { id: 'dbms', name: 'DBMS / SQL', desc: 'Relational design, normalization, ACID transactions & querying.' },
    { id: 'os', name: 'Operating Systems', desc: 'Processes, CPU scheduling, deadlocks, page faults & memory.' }
  ];

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Anti-Grill Practice Zone</h1>
          <p>Prepare for technical placement interviews with core computer science quizzes.</p>
        </div>
      </div>

      {!selectedTopic ? (
        /* Topic Selection */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '32px' }}>
          {topics.map(t => (
            <div key={t.id} className="glass panel hover-scale" style={{
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'pointer',
              border: '1px solid var(--color-overlay)'
            }} onClick={() => handleSelectTopic(t.id)}>
              <div>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--color-accent-light)',
                  color: 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px'
                }}>
                  <BookOpen size={24} />
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>{t.name}</h3>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '13px', lineHeight: '1.6' }}>{t.desc}</p>
              </div>

              <button className="btn btn-secondary" style={{ width: '100%', marginTop: '24px', fontWeight: '600' }}>
                Start Practice Quiz
              </button>
            </div>
          ))}
        </div>
      ) : (
        /* Quiz Mode */
        <div className="glass panel" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-overlay)', paddingBottom: '20px', marginBottom: '32px' }}>
            <div>
              <span className="badge badge-info" style={{ marginBottom: '4px' }}>Topic: {selectedTopic.toUpperCase()}</span>
              <h3>Technical Interview Quiz</h3>
            </div>
            <button className="btn btn-secondary" onClick={() => setSelectedTopic(null)}>
              Back to Topics
            </button>
          </div>

          {/* Score banner */}
          {submitted && (
            <div style={{
              backgroundColor: score >= 4 ? 'var(--color-success-light)' : 'rgba(241,196,15,0.1)',
              border: `1px solid ${score >= 4 ? 'var(--color-success)' : 'var(--color-warning)'}`,
              color: score >= 4 ? 'var(--color-success)' : '#D4AC0D',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'center',
              marginBottom: '32px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Award size={36} />
              <h2 style={{ color: 'inherit' }}>You Scored {score} / 5</h2>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>
                {score === 5 && "Flawless score! You are fully prepared to answer interview grills on this topic."}
                {score === 4 && "Great job! A few reviews and you will be perfect."}
                {score < 4 && "Solid effort. Read the detailed explanations below to improve your knowledge."}
              </p>
              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button className="btn btn-secondary" onClick={resetQuiz}>
                  <RefreshCw size={14} /> Retry Quiz
                </button>
                <button className="btn btn-primary" onClick={() => setSelectedTopic(null)}>
                  Try Another Topic
                </button>
              </div>
            </div>
          )}

          {/* Question blocks */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
            {quizData[selectedTopic].map((item, qIdx) => {
              const isUnanswered = answers[qIdx] === undefined;
              return (
                <div key={qIdx} style={{
                  paddingBottom: '32px',
                  borderBottom: qIdx < 4 ? '1px solid var(--color-overlay)' : 'none'
                }}>
                  <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', display: 'flex', gap: '8px' }}>
                    <span style={{ color: 'var(--color-accent)' }}>Q{qIdx + 1}.</span>
                    <span>{item.q}</span>
                  </h4>

                  {/* Options */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {item.o.map((opt, oIdx) => {
                      const isSelected = answers[qIdx] === oIdx;
                      const isCorrect = item.a === oIdx;
                      
                      let optionBg = 'var(--color-bg)';
                      let optionBorder = '1px solid var(--color-overlay)';
                      let optionColor = 'var(--color-text)';

                      if (submitted) {
                        if (isCorrect) {
                          optionBg = 'var(--color-success-light)';
                          optionBorder = '1px solid var(--color-success)';
                          optionColor = 'var(--color-success)';
                        } else if (isSelected) {
                          optionBg = 'var(--color-danger-light)';
                          optionBorder = '1px solid var(--color-danger)';
                          optionColor = 'var(--color-danger)';
                        }
                      } else if (isSelected) {
                        optionBg = 'rgba(0, 180, 216, 0.08)';
                        optionBorder = '2px solid var(--color-accent)';
                        optionColor = 'var(--color-accent)';
                      }

                      return (
                        <div
                          key={oIdx}
                          onClick={() => handleAnswerSelect(qIdx, oIdx)}
                          style={{
                            padding: '14px 20px',
                            borderRadius: '12px',
                            backgroundColor: optionBg,
                            border: optionBorder,
                            color: optionColor,
                            fontWeight: isSelected || (submitted && isCorrect) ? '600' : '400',
                            fontSize: '14px',
                            cursor: submitted ? 'default' : 'pointer',
                            transition: 'all 0.2s',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                        >
                          <span>{opt}</span>
                          {submitted && isCorrect && <span style={{ fontSize: '12px', fontWeight: '700' }}>CORRECT</span>}
                          {submitted && isSelected && !isCorrect && <span style={{ fontSize: '12px', fontWeight: '700' }}>INCORRECT</span>}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation box */}
                  {submitted && (
                    <div style={{
                      marginTop: '16px',
                      padding: '16px',
                      backgroundColor: 'rgba(119, 141, 169, 0.05)',
                      borderLeft: '4px solid var(--color-secondary)',
                      borderRadius: '0 8px 8px 0',
                      fontSize: '13px',
                      lineHeight: '1.6'
                    }}>
                      <strong>Explanation:</strong> {item.e}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Submit Action */}
          {!submitted && (
            <div style={{ marginTop: '36px', borderTop: '1px solid var(--color-overlay)', paddingTop: '24px', textAlign: 'right' }}>
              <button
                className="btn btn-primary"
                onClick={handleSubmitQuiz}
                disabled={Object.keys(answers).length < 5}
                style={{
                  padding: '14px 32px',
                  fontSize: '15px',
                  fontWeight: '700',
                  opacity: Object.keys(answers).length < 5 ? 0.5 : 1,
                  cursor: Object.keys(answers).length < 5 ? 'not-allowed' : 'pointer'
                }}
              >
                Submit Answers
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PracticeZone;

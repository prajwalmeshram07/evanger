import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const VoiceRoom = ({ channelId, userId, token }) => {
  const [inRoom, setInRoom] = useState(false);
  const [peers, setPeers] = useState([]);
  const socketRef = useRef();
  const localStreamRef = useRef();
  const peersRef = useRef({});

  const joinVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
      localStreamRef.current = stream;
      setInRoom(true);

      socketRef.current = io('http://localhost:5000', {
        auth: { token }
      });

      socketRef.current.emit('join_voice', { channelId, userId });

      socketRef.current.on('user_joined_voice', async ({ userId: joinedUserId, socketId }) => {
        const peerConnection = createPeer(socketId, socketRef.current.id, stream);
        peersRef.current[socketId] = peerConnection;
        setPeers(prev => [...prev, { id: socketId, pc: peerConnection }]);
        
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        socketRef.current.emit('webrtc_offer', {
          targetSocketId: socketId,
          offer
        });
      });

      socketRef.current.on('webrtc_offer', async ({ offer, senderSocketId }) => {
        const peerConnection = createPeer(senderSocketId, socketRef.current.id, stream);
        peersRef.current[senderSocketId] = peerConnection;
        setPeers(prev => [...prev, { id: senderSocketId, pc: peerConnection }]);

        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        socketRef.current.emit('webrtc_answer', {
          targetSocketId: senderSocketId,
          answer
        });
      });

      socketRef.current.on('webrtc_answer', async ({ answer, senderSocketId }) => {
        const peerConnection = peersRef.current[senderSocketId];
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      });

      socketRef.current.on('webrtc_ice_candidate', async ({ candidate, senderSocketId }) => {
        const peerConnection = peersRef.current[senderSocketId];
        if (peerConnection) {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        }
      });

      socketRef.current.on('user_left_voice', ({ socketId }) => {
        if (peersRef.current[socketId]) {
          peersRef.current[socketId].close();
          delete peersRef.current[socketId];
        }
        setPeers(prev => prev.filter(p => p.id !== socketId));
      });

    } catch (err) {
      console.error('Error joining voice', err);
      alert('Could not access microphone.');
    }
  };

  const createPeer = (targetSocketId, callerSocketId, stream) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('webrtc_ice_candidate', {
          targetSocketId,
          candidate: event.candidate
        });
      }
    };

    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      const audioId = `audio-${targetSocketId}`;
      let audio = document.getElementById(audioId);
      if (!audio) {
        audio = document.createElement('audio');
        audio.id = audioId;
        audio.autoplay = true;
        document.body.appendChild(audio);
      }
      audio.srcObject = event.streams[0];
    };

    return pc;
  };

  const leaveVoice = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (socketRef.current) {
      socketRef.current.emit('leave_voice', { channelId, userId });
      socketRef.current.disconnect();
    }
    Object.values(peersRef.current).forEach(pc => pc.close());
    peersRef.current = {};
    setPeers([]);
    setInRoom(false);
  };

  useEffect(() => {
    return () => {
      leaveVoice(); // cleanup on unmount
    };
  }, []);

  return (
    <div className="flex flex-col h-full bg-[#18191c] text-gray-300 p-8 items-center justify-center">
      <h2 className="text-2xl font-bold text-white mb-6">Voice Channel</h2>
      
      {!inRoom ? (
        <button 
          onClick={joinVoice}
          className="px-6 py-3 bg-brand-accent text-brand-dark font-bold rounded-lg hover:bg-opacity-90"
        >
          Join Voice
        </button>
      ) : (
        <div className="flex flex-col items-center">
          <div className="flex items-center space-x-4 mb-8">
            <div className="w-20 h-20 bg-green-500 rounded-full border-4 border-green-300 animate-pulse flex items-center justify-center">
               <span className="text-3xl">🎤</span>
            </div>
            <span className="text-green-400 font-bold">You are connected</span>
          </div>
          <div className="text-gray-400 mb-8">
            {peers.length} other participant(s) in the room.
          </div>
          <button 
            onClick={leaveVoice}
            className="px-6 py-3 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600"
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
};

export default VoiceRoom;

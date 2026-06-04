import { useEffect } from 'react';
import { useSocket } from '../context/SocketContext';

/**
 * Hook to manage Socket.io attendance updates for a specific event room.
 * @param {string} eventId - The current active event ID
 * @param {function} onAttendanceUpdate - Callback triggered when attendance statistics update
 */
export const useAttendanceSocket = (eventId, onAttendanceUpdate) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !eventId) return;

    // Join the event-specific socket channel room
    socket.emit('join_event', eventId);
    
    // Register the attendance updates listener
    socket.on('attendance_update', (data) => {
      if (data.eventId === eventId) {
        onAttendanceUpdate(data);
      }
    });

    // Cleanup: leave event room and remove listener
    return () => {
      socket.emit('leave_event', eventId);
      socket.off('attendance_update');
    };
  }, [socket, eventId, onAttendanceUpdate]);
};

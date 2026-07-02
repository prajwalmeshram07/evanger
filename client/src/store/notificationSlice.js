import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Fetch initial notifications
export const fetchNotifications = createAsyncThunk(
  'notifications/fetchNotifications',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth: { token } } = getState();
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const [notifRes, unreadRes] = await Promise.all([
        axios.get('http://localhost:5000/api/notifications', config),
        axios.get('http://localhost:5000/api/notifications/unread-count', config)
      ]);

      return {
        notifications: notifRes.data.data,
        unreadCount: unreadRes.data.data.count
      };
    } catch (err) {
      return rejectWithValue(err.response.data);
    }
  }
);

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (id, { getState, rejectWithValue }) => {
    try {
      const { auth: { token } } = getState();
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.patch(`http://localhost:5000/api/notifications/read/${id}`, {}, config);
      return id;
    } catch (err) {
      return rejectWithValue(err.response.data);
    }
  }
);

export const markAllAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth: { token } } = getState();
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.patch('http://localhost:5000/api/notifications/read-all', {}, config);
      return true;
    } catch (err) {
      return rejectWithValue(err.response.data);
    }
  }
);

const initialState = {
  items: [],
  unreadCount: 0,
  isDrawerOpen: false,
  loading: false
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    toggleDrawer: (state) => {
      state.isDrawerOpen = !state.isDrawerOpen;
    },
    closeDrawer: (state) => {
      state.isDrawerOpen = false;
    },
    addRealtimeNotification: (state, action) => {
      state.items.unshift(action.payload);
      state.unreadCount += 1;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.notifications;
        state.unreadCount = action.payload.unreadCount;
      })
      .addCase(markAsRead.fulfilled, (state, action) => {
        const notif = state.items.find(n => n._id === action.payload);
        if (notif && !notif.isRead) {
          notif.isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAllAsRead.fulfilled, (state) => {
        state.items.forEach(n => n.isRead = true);
        state.unreadCount = 0;
      });
  }
});

export const { toggleDrawer, closeDrawer, addRealtimeNotification } = notificationSlice.actions;
export default notificationSlice.reducer;

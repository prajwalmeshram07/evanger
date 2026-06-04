import express from 'express';
import { 
  getChatRooms, 
  getRoomMessages, 
  postMessage 
} from '../controllers/chat/chatController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/rooms', getChatRooms);
router.get('/rooms/:roomId/messages', getRoomMessages);
router.post('/rooms/:roomId/messages', postMessage);

export default router;

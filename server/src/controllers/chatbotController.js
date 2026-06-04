import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../utils/logger.js';

export const handleChatbotMessage = async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    if (!process.env.GEMINI_API_KEY) {
      logger.error('Gemini API key is not configured');
      return res.status(500).json({ success: false, message: 'Chatbot service unavailable' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Convert frontend history format to Gemini format if provided
    let chat;
    if (history && history.length > 0) {
      const formattedHistory = history.map(msg => ({
        role: msg.role === 'bot' ? 'model' : 'user',
        parts: [{ text: msg.text }],
      }));
      chat = model.startChat({
        history: formattedHistory,
      });
    } else {
      chat = model.startChat({
        history: [
          {
            role: "user",
            parts: [{ text: "You are a helpful event management assistant for Evanger. Be polite and concise." }],
          },
          {
            role: "model",
            parts: [{ text: "Understood. I am ready to help users with their event management queries on Evanger." }],
          }
        ]
      });
    }

    const result = await chat.sendMessage(message);
    const response = await result.response;
    const text = response.text();

    res.status(200).json({ success: true, response: text });
  } catch (error) {
    logger.error(`Chatbot Error: ${error.message}`);
    res.status(500).json({ success: false, message: 'Failed to process chat message' });
  }
};

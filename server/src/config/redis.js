import { createClient } from 'redis';
import logger from '../utils/logger.js';

let redisClient = null;
let isMock = false;

class MemoryRedisClient {
  constructor() {
    this.store = new Map();
    this.ttls = new Map();
    logger.warn('Initialized in-memory Redis fallback cache.');
    isMock = true;
  }

  async connect() {
    return this;
  }

  async get(key) {
    if (!this.store.has(key)) return null;
    const expiry = this.ttls.get(key);
    if (expiry && Date.now() > expiry) {
      this.store.delete(key);
      this.ttls.delete(key);
      return null;
    }
    return this.store.get(key);
  }

  async set(key, value, options = {}) {
    this.store.set(key, String(value));
    if (options.EX) {
      const expiry = Date.now() + options.EX * 1000;
      this.ttls.set(key, expiry);
    } else {
      this.ttls.delete(key); // Remove any old TTL
    }
    return 'OK';
  }

  async del(key) {
    const existed = this.store.has(key);
    this.store.delete(key);
    this.ttls.delete(key);
    return existed ? 1 : 0;
  }

  async ttl(key) {
    if (!this.store.has(key)) return -2;
    const expiry = this.ttls.get(key);
    if (!expiry) return -1;
    const remaining = Math.round((expiry - Date.now()) / 1000);
    if (remaining <= 0) {
      this.store.delete(key);
      this.ttls.delete(key);
      return -2;
    }
    return remaining;
  }

  async keys(pattern) {
    const regexStr = '^' + pattern.replace(/\*/g, '.*') + '$';
    const regex = new RegExp(regexStr);
    const results = [];
    const now = Date.now();
    for (const key of this.store.keys()) {
      const expiry = this.ttls.get(key);
      if (expiry && now > expiry) {
        this.store.delete(key);
        this.ttls.delete(key);
        continue;
      }
      if (regex.test(key)) {
        results.push(key);
      }
    }
    return results;
  }

  on(event, handler) {
    return this;
  }
}

const initRedis = async () => {
  const url = process.env.REDIS_URL;
  if (!url) {
    redisClient = new MemoryRedisClient();
    return redisClient;
  }

  try {
    const client = createClient({
      url,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 2) {
            // Stop reconnecting after 2 attempts
            return false;
          }
          return 1000; // Retry after 1 second
        }
      }
    });
    
    client.on('error', async (err) => {
      logger.error(`Redis Server error: ${err.message}. Switching to memory client fallback.`);
      if (!redisClient || !(redisClient instanceof MemoryRedisClient)) {
        redisClient = new MemoryRedisClient();
      }
    });
    
    await client.connect();
    logger.info('Connected to Redis Server successfully.');
    redisClient = client;
    isMock = false;
  } catch (error) {
    logger.error(`Failed to connect to Redis server: ${error.message}. Initializing memory client fallback.`);
    redisClient = new MemoryRedisClient();
  }
  return redisClient;
};

const getRedisClient = () => {
  if (!redisClient) {
    redisClient = new MemoryRedisClient();
  }
  return redisClient;
};

export { initRedis, getRedisClient, isMock };

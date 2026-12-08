import mongoose from 'mongoose';
import { env } from '../config/env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function normalizeMongoUri(uri) {
  const schemeMatch = uri.match(/^(mongodb(?:\+srv)?:\/\/)(.+)$/);
  if (!schemeMatch) {
    return uri;
  }

  const [, scheme, rest] = schemeMatch;
  const slashIndex = rest.indexOf('/');
  const authority = slashIndex === -1 ? rest : rest.slice(0, slashIndex);
  const pathAndQuery = slashIndex === -1 ? '' : rest.slice(slashIndex);

  const lastAtIndex = authority.lastIndexOf('@');
  if (lastAtIndex === -1) {
    return uri;
  }

  const userInfo = authority.slice(0, lastAtIndex);
  const hostPart = authority.slice(lastAtIndex + 1);
  const colonIndex = userInfo.indexOf(':');
  if (colonIndex === -1) {
    return uri;
  }

  const encodeSegment = (segment) => {
    try {
      return encodeURIComponent(decodeURIComponent(segment));
    } catch {
      return encodeURIComponent(segment);
    }
  };

  const user = encodeSegment(userInfo.slice(0, colonIndex));
  const pass = encodeSegment(userInfo.slice(colonIndex + 1));

  return `${scheme}${user}:${pass}@${hostPart}${pathAndQuery}`;
}

export async function connectDatabase(overrideDbName) {
  mongoose.set('strictQuery', true);

  const dbName = overrideDbName || env.MONGODB_DB_NAME;
  const connection = await mongoose.connect(normalizeMongoUri(env.MONGODB_URI), {
    dbName,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  if (env.NODE_ENV !== 'test') {
    console.log(
      `[DB] Connected to MongoDB (${connection.connection.host}/${connection.connection.name})`
    );
  }

  return connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const { readyState, name, host } = mongoose.connection;
  return {
    state: READY_STATES[readyState] || 'unknown',
    readyState,
    name: name || null,
    host: host || null,
  };
}

export async function checkDatabaseHealth() {
  const base = getDatabaseStatus();
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return { ...base, pingMs: null };
  }

  const start = process.hrtime.bigint();
  try {
    await mongoose.connection.db.admin().ping();
    const pingMs = Number(process.hrtime.bigint() - start) / 1e6;
    return {
      ...base,
      pingMs: Number(pingMs.toFixed(2)),
    };
  } catch {
    return {
      ...base,
      state: 'degraded',
      pingMs: null,
    };
  }
}

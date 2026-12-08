import mongoose from 'mongoose';
import { AppError } from '../errors/AppError.js';

export function isValidObjectId(value) {
  return (
    typeof value === 'string' &&
    mongoose.Types.ObjectId.isValid(value) &&
    String(new mongoose.Types.ObjectId(value)) === value
  );
}

export function assertObjectId(value, label = 'Resource ID') {
  if (!isValidObjectId(value)) {
    throw new AppError(`Invalid ${label}`, 400, 'INVALID_OBJECT_ID');
  }
  return new mongoose.Types.ObjectId(value);
}

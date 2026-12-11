import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler.js';

export function assertValidObjectId(id, label = 'ID') {
  if (!id || typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
}

export function validateString(
  value,
  { field, required = false, min = 0, max = 500, defaultValue = '' }
) {
  if (value === undefined || value === null) {
    if (required) {
      throw new AppError(`${field} is required`, 400);
    }
    return defaultValue;
  }

  if (typeof value !== 'string') {
    throw new AppError(`${field} must be a string`, 400);
  }

  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    throw new AppError(`${field} is required`, 400);
  }

  if (trimmed.length > 0 && trimmed.length < min) {
    throw new AppError(`${field} must be at least ${min} characters`, 400);
  }

  if (trimmed.length > max) {
    throw new AppError(`${field} cannot exceed ${max} characters`, 400);
  }

  return trimmed;
}

export function normalizeAndValidateEmail(email) {
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError('Email is required', 400);
  }

  const normalized = email.trim().toLowerCase();
  if (normalized.length > 120) {
    throw new AppError('Email cannot exceed 120 characters', 400);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalized)) {
    throw new AppError('Please provide a valid email address', 400);
  }

  return normalized;
}

export function validateEnum(value, allowed, field) {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new AppError(`${field} must be one of: ${allowed.join(', ')}`, 400);
  }
  return value;
}

export function parseOptionalDate(value, field = 'Due date') {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new AppError(`${field} must be a valid date`, 400);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`${field} must be a valid date`, 400);
  }

  return parsed;
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getStartOfTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

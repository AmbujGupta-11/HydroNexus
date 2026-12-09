import crypto from 'node:crypto';
import path from 'node:path';

export const ALLOWED_EMAIL_DOMAIN = '@gla.ac.in';

export const SESSION_SECRET: string =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export const DB_PATH = path.resolve(process.cwd(), 'hydronexus.db');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export const HOSTEL_OPTIONS = [
  'Kalpana Chawla Hostel',
  'Ganga Hostel',
  'Yamuna Hostel',
  'Godavari Hostel',
  'Wings Hostel-1',
  'Wings Hostel-2',
  "Boy's Hostel A-Block",
  "Boy's Hostel B-Block",
  "Boy's Hostel C-Block",
  "Boy's Hostel D-Block",
  "Boy's Hostel E-Block",
  "Boy's Hostel F-Block",
  "Boy's Hostel G-Block",
  "Boy's Hostel H-Block",
];

export const DEPARTMENT_OPTIONS = [
  'Computer Engineering & Applications',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Biotechnology',
  'Institute of Business Management',
];

export const CLUB_OPTIONS = [
  'Jal Rakshak Club',
  'GLA Eco-Warriors',
  'Green Campus Society',
  'NSS Water Wing',
];

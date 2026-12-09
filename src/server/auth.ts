import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { SubRole, UserProfile } from '../shared/types.ts';
import { SESSION_SECRET } from './config.ts';
import { getDb } from './db.ts';

interface TokenPayload {
  uid: number;
  subRole: SubRole;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function createSessionToken(userId: number, subRole: SubRole): string {
  const payload: TokenPayload = {
    uid: userId,
    subRole,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as TokenPayload;
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function mapDbUserToProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: Number(row.id),
    full_name: String(row.full_name),
    college_id: String(row.college_id),
    email: String(row.email),
    role: row.role as UserProfile['role'],
    sub_role: row.sub_role as UserProfile['sub_role'],
    hostel: row.hostel ? String(row.hostel) : null,
    department: row.department ? String(row.department) : null,
    club_name: row.club_name ? String(row.club_name) : null,
    is_active: Boolean(row.is_active),
    must_change_password: Boolean(row.must_change_password),
  };
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }

  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, full_name, college_id, email, role, sub_role, hostel, department, club_name, is_active, must_change_password FROM users WHERE id = ?'
    )
    .get(payload.uid) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }

  if (!row.is_active) {
    res.status(403).json({ error: 'This account has been deactivated by the administrator.' });
    return;
  }

  req.user = mapDbUserToProfile(row);
  next();
}

export function requireRoles(...allowed: SubRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowed.includes(req.user.sub_role)) {
      res.status(403).json({
        error: `Access denied. Role "${req.user.sub_role}" is not permitted to perform this action.`,
      });
      return;
    }
    next();
  };
}

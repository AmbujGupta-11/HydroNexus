import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  ALLOWED_EMAIL_DOMAIN,
  CLUB_OPTIONS,
  DEPARTMENT_OPTIONS,
  HOSTEL_OPTIONS,
  UPLOADS_DIR,
} from './src/server/config.ts';
import { getDb } from './src/server/db.ts';
import { seedDatabase } from './src/server/seedData.ts';
import {
  createSessionToken,
  mapDbUserToProfile,
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import type { MainRole, SubRole } from './src/shared/types.ts';

dotenv.config();

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const db = getDb();
seedDatabase(false);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const extMap: Record<string, string> = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
      };
      const ext = extMap[file.mimetype] || '.jpg';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB limit
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed.'));
      return;
    }
    cb(null, true);
  },
});

const aiUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024, // 4 MB limit for AI photo inspection
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed.'));
      return;
    }
    cb(null, true);
  },
});

function getRewardPoints(actionKey: string, fallback: number): number {
  const row = db
    .prepare('SELECT points FROM reward_rules WHERE action_key = ?')
    .get(actionKey) as { points: number } | undefined;
  return row ? Number(row.points) : fallback;
}

function addNotification(userId: number, message: string): void {
  db.prepare('INSERT INTO notifications (user_id, message, is_read) VALUES (?, ?, 0)').run(
    userId,
    message
  );
}

function addPoints(userId: number, reason: string, points: number): void {
  if (points <= 0) return;
  db.prepare('INSERT INTO points_log (user_id, reason, points) VALUES (?, ?, ?)').run(
    userId,
    reason,
    points
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Serve uploaded leak/repair images safely with directory confinement
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(String(req.params.filename || ''));
    if (!safeName) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // Public metadata for dropdowns & homepage stats
  app.get('/api/public/meta', (_req: Request, res: Response) => {
    const hostels = db.prepare('SELECT id, name FROM hostels ORDER BY id ASC').all();
    const departments = db.prepare('SELECT id, name FROM departments ORDER BY id ASC').all();
    const totals = {
      tipsCount: (db.prepare('SELECT COUNT(*) as cnt FROM tips').get() as { cnt: number }).cnt,
      pledgesCount: (db.prepare('SELECT COUNT(*) as cnt FROM pledges').get() as { cnt: number }).cnt,
      resolvedLeaksCount: (
        db.prepare("SELECT COUNT(*) as cnt FROM leaks WHERE status = 'Resolved'").get() as {
          cnt: number;
        }
      ).cnt,
      activeCampaignsCount: (
        db.prepare("SELECT COUNT(*) as cnt FROM campaigns WHERE status = 'Active'").get() as {
          cnt: number;
        }
      ).cnt,
    };
    res.json({
      allowedEmailDomain: ALLOWED_EMAIL_DOMAIN,
      hostels,
      departments,
      clubs: CLUB_OPTIONS,
      totals,
    });
  });

  // Role-based Login Endpoint (Section 5 validation rules)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const {
      role,
      subRole,
      collegeId,
      email,
      password,
      hostel,
      department,
      clubName,
      fullName,
    } = req.body as {
      role?: MainRole;
      subRole?: SubRole;
      collegeId?: string;
      email?: string;
      password?: string;
      hostel?: string;
      department?: string;
      clubName?: string;
      fullName?: string;
    };

    const trimmedId = (collegeId || '').trim();
    const trimmedEmail = (email || '').trim().toLowerCase();
    const rawPassword = password || '';

    if (!role || !subRole) {
      res.status(400).json({ error: 'Please select your login role and sub-role.' });
      return;
    }

    if (!trimmedId) {
      res.status(400).json({ error: 'College / Admin ID is required.' });
      return;
    }

    if (!rawPassword || rawPassword.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    // Email is required for Student, Faculty, Volunteer, Admin; optional check if provided
    const requiresEmail = subRole !== 'Warden' && subRole !== 'Maintenance';
    if (requiresEmail) {
      if (!trimmedEmail) {
        res.status(400).json({ error: 'College email is required.' });
        return;
      }
      if (!trimmedEmail.endsWith(ALLOWED_EMAIL_DOMAIN)) {
        res.status(400).json({
          error: `College email must end with ${ALLOWED_EMAIL_DOMAIN}.`,
        });
        return;
      }
    }

    if (subRole === 'Student' && (!hostel || !HOSTEL_OPTIONS.includes(hostel))) {
      res.status(400).json({ error: 'Please choose a valid hostel from the dropdown list.' });
      return;
    }

    if (subRole === 'Faculty' && (!department || !DEPARTMENT_OPTIONS.includes(department))) {
      res.status(400).json({ error: 'Please choose a valid department from the dropdown list.' });
      return;
    }

    if ((subRole === 'Warden' || subRole === 'Maintenance') && (!hostel || !HOSTEL_OPTIONS.includes(hostel))) {
      res.status(400).json({ error: 'Please choose a valid assigned hostel from the dropdown list.' });
      return;
    }

    if (subRole === 'Volunteer') {
      if (!fullName || !fullName.trim()) {
        res.status(400).json({ error: 'Full name is required for Volunteer login.' });
        return;
      }
      if (!clubName || !clubName.trim()) {
        res.status(400).json({ error: 'Sustainability club name is required.' });
        return;
      }
    }

    // 1. Validate against seeded valid_college_ids
    const validRecord = db
      .prepare('SELECT college_id, role, sub_role, name FROM valid_college_ids WHERE college_id = ?')
      .get(trimmedId) as
      | { college_id: string; role: string; sub_role: string; name: string }
      | undefined;

    if (!validRecord) {
      res.status(401).json({ error: 'Unknown College ID. This ID is not in GLA University records.' });
      return;
    }

    if (validRecord.role !== role || validRecord.sub_role !== subRole) {
      res.status(403).json({
        error: `Role mismatch: ID "${trimmedId}" is registered as ${validRecord.sub_role}, not ${subRole}.`,
      });
      return;
    }

    // 2. Fetch user record
    const userRow = db
      .prepare('SELECT * FROM users WHERE college_id = ?')
      .get(trimmedId) as Record<string, unknown> | undefined;

    if (!userRow) {
      res.status(401).json({ error: 'Account record not found.' });
      return;
    }

    if (!userRow.is_active) {
      res.status(403).json({
        error: 'This account has been deactivated. Contact the system administrator.',
      });
      return;
    }

    if (requiresEmail && String(userRow.email).toLowerCase() !== trimmedEmail) {
      res.status(401).json({
        error: 'College email does not match the seeded record for this College ID.',
      });
      return;
    }

    if (subRole === 'Faculty' && department && userRow.department !== department) {
      res.status(401).json({
        error: `Selected department does not match faculty record (${String(userRow.department)}).`,
      });
      return;
    }

    if (subRole === 'Volunteer') {
      if (clubName && userRow.club_name !== clubName) {
        res.status(401).json({
          error: `Selected sustainability club does not match volunteer record (${String(userRow.club_name)}).`,
        });
        return;
      }
      if (fullName && String(userRow.full_name).toLowerCase() !== fullName.trim().toLowerCase()) {
        res.status(401).json({
          error: 'Full name does not match the seeded volunteer record.',
        });
        return;
      }
    }

    const passwordValid = bcrypt.compareSync(rawPassword, String(userRow.password_hash));
    if (!passwordValid) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }

    if (
      (subRole === 'Student' || subRole === 'Warden' || subRole === 'Maintenance') &&
      hostel &&
      HOSTEL_OPTIONS.includes(hostel)
    ) {
      db.prepare('UPDATE users SET hostel = ? WHERE id = ?').run(hostel, Number(userRow.id));
      userRow.hostel = hostel;
    }

    const user = mapDbUserToProfile(userRow);
    const token = createSessionToken(user.id, user.sub_role);
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(req.user!.id) as { password_hash: string } | undefined;
    if (!row || !bcrypt.compareSync(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const newHash = bcrypt.hashSync(newPassword, 10);
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?').run(
      newHash,
      req.user!.id
    );
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  // Learn: Tips endpoint (Allowed: Student, Faculty, Volunteer, Admin)
  app.get(
    '/api/tips',
    requireAuth,
    requireRoles('Student', 'Faculty', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const hostel = typeof req.query.hostel === 'string' ? req.query.hostel.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let sql = 'SELECT id, title, action, source, category, hostel_area, litres_saved_per_day FROM tips WHERE 1=1';
      const params: unknown[] = [];

      if (category && category !== 'all') {
        sql += ' AND category = ?';
        params.push(category);
      }
      if (hostel && hostel !== 'all') {
        sql += ' AND hostel_area = ?';
        params.push(hostel);
      }
      if (q) {
        sql += ' AND (LOWER(title) LIKE ? OR LOWER(action) LIKE ? OR LOWER(source) LIKE ? OR LOWER(hostel_area) LIKE ?)';
        const like = `%${q}%`;
        params.push(like, like, like, like);
      }
      sql += ' ORDER BY id ASC';

      const tips = db.prepare(sql).all(...params);
      res.json({ tips });
    }
  );

  // Quiz Questions & Answers (Allowed: Student, Faculty, Volunteer, Admin)
  app.get(
    '/api/quiz',
    requireAuth,
    requireRoles('Student', 'Faculty', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const questions = db
        .prepare(
          'SELECT id, question, option_a, option_b, option_c, option_d, correct_choice, explanation FROM quiz_questions ORDER BY id ASC'
        )
        .all();

      const history = db
        .prepare(
          `SELECT qa.id, qa.user_id, qa.question_id, qa.choice, qa.is_correct, qa.answered_at,
                  qq.question, qq.correct_choice, qq.explanation
           FROM quiz_answers qa
           JOIN quiz_questions qq ON qq.id = qa.question_id
           WHERE qa.user_id = ?
           ORDER BY qa.id DESC
           LIMIT 50`
        )
        .all(req.user!.id);

      res.json({ questions, history });
    }
  );

  app.post(
    '/api/quiz/submit',
    requireAuth,
    requireRoles('Student', 'Faculty', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const { answers } = req.body as {
        answers?: Array<{ questionId: number; choice: 'A' | 'B' | 'C' | 'D' }>;
      };

      if (!Array.isArray(answers) || answers.length === 0) {
        res.status(400).json({ error: 'Please answer at least one quiz question.' });
        return;
      }

      const validChoices = new Set(['A', 'B', 'C', 'D']);
      const getQuestion = db.prepare(
        'SELECT id, question, correct_choice, explanation FROM quiz_questions WHERE id = ?'
      );
      const insertAnswer = db.prepare(
        'INSERT INTO quiz_answers (user_id, question_id, choice, is_correct) VALUES (?, ?, ?, ?)'
      );

      const perQuestionPoints = getRewardPoints('quiz_correct', 10);
      let correctCount = 0;
      const results: Array<{
        questionId: number;
        question: string;
        choice: string;
        correctChoice: string;
        isCorrect: boolean;
        explanation: string;
      }> = [];

      const tx = db.transaction(() => {
        for (const item of answers) {
          if (!item || typeof item.questionId !== 'number' || !validChoices.has(item.choice)) {
            throw new Error('Invalid quiz answer submission.');
          }
          const q = getQuestion.get(item.questionId) as
            | { id: number; question: string; correct_choice: string; explanation: string }
            | undefined;
          if (!q) {
            throw new Error(`Question #${item.questionId} not found.`);
          }
          const isCorrect = q.correct_choice === item.choice;
          if (isCorrect) correctCount += 1;
          insertAnswer.run(req.user!.id, q.id, item.choice, isCorrect ? 1 : 0);
          results.push({
            questionId: q.id,
            question: q.question,
            choice: item.choice,
            correctChoice: q.correct_choice,
            isCorrect,
            explanation: q.explanation,
          });
        }
        const earned = correctCount * perQuestionPoints;
        if (earned > 0) {
          addPoints(
            req.user!.id,
            `Quiz completed (${correctCount}/${answers.length} correct)`,
            earned
          );
        }
      });

      try {
        tx();
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Quiz submission failed.' });
        return;
      }

      res.json({
        total: answers.length,
        correctCount,
        pointsEarned: correctCount * perQuestionPoints,
        results,
      });
    }
  );

  // Pledges (Allowed: Student, Volunteer, Admin)
  app.get(
    '/api/pledges',
    requireAuth,
    requireRoles('Student', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const pledges = db
        .prepare(
          `SELECT p.id, p.user_id, p.tip_id, p.start_date, p.completed, p.completed_date,
                  t.title as tip_title, t.action as tip_action, t.category as tip_category, t.hostel_area as tip_hostel_area
           FROM pledges p
           JOIN tips t ON t.id = p.tip_id
           WHERE p.user_id = ?
           ORDER BY p.completed ASC, p.id DESC`
        )
        .all(req.user!.id)
        .map((r: unknown) => {
          const row = r as Record<string, unknown>;
          return {
            ...row,
            completed: Boolean(row.completed),
          };
        });

      const availableTips = db
        .prepare('SELECT id, title, action, source, category, hostel_area, litres_saved_per_day FROM tips ORDER BY id ASC')
        .all();

      res.json({ pledges, availableTips });
    }
  );

  app.post(
    '/api/pledges',
    requireAuth,
    requireRoles('Student', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const { tipId } = req.body as { tipId?: number };
      const numericTipId = Number(tipId);
      if (!numericTipId) {
        res.status(400).json({ error: 'Valid tipId is required to take a pledge.' });
        return;
      }

      const tip = db
        .prepare('SELECT id, title FROM tips WHERE id = ?')
        .get(numericTipId) as { id: number; title: string } | undefined;
      if (!tip) {
        res.status(404).json({ error: 'Selected water-saving tip was not found.' });
        return;
      }

      const activeDuplicate = db
        .prepare('SELECT id FROM pledges WHERE user_id = ? AND tip_id = ? AND completed = 0')
        .get(req.user!.id, numericTipId);
      if (activeDuplicate) {
        res.status(409).json({
          error: 'You already have this pledge active. Complete it before taking it again.',
        });
        return;
      }

      const result = db
        .prepare("INSERT INTO pledges (user_id, tip_id, start_date, completed) VALUES (?, ?, date('now'), 0)")
        .run(req.user!.id, numericTipId);

      const created = db
        .prepare(
          `SELECT p.id, p.user_id, p.tip_id, p.start_date, p.completed, p.completed_date,
                  t.title as tip_title, t.action as tip_action, t.category as tip_category, t.hostel_area as tip_hostel_area
           FROM pledges p
           JOIN tips t ON t.id = p.tip_id
           WHERE p.id = ?`
        )
        .get(result.lastInsertRowid) as Record<string, unknown>;

      res.status(201).json({
        pledge: { ...created, completed: Boolean(created.completed) },
        message: `Pledge recorded: "${tip.title}"`,
      });
    }
  );

  app.patch(
    '/api/pledges/:id/complete',
    requireAuth,
    requireRoles('Student', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const pledgeId = Number(req.params.id);
      const existing = db
        .prepare(
          `SELECT p.id, p.user_id, p.completed, t.title
           FROM pledges p JOIN tips t ON t.id = p.tip_id
           WHERE p.id = ?`
        )
        .get(pledgeId) as { id: number; user_id: number; completed: number; title: string } | undefined;

      if (!existing) {
        res.status(404).json({ error: 'Pledge not found.' });
        return;
      }
      if (existing.user_id !== req.user!.id && req.user!.sub_role !== 'Admin') {
        res.status(403).json({ error: 'You can only complete your own pledges.' });
        return;
      }
      if (existing.completed) {
        res.status(400).json({ error: 'This pledge is already marked complete.' });
        return;
      }

      const pts = getRewardPoints('pledge_complete', 25);
      db.transaction(() => {
        db.prepare("UPDATE pledges SET completed = 1, completed_date = date('now') WHERE id = ?").run(
          pledgeId
        );
        addPoints(existing.user_id, `Completed pledge: ${existing.title}`, pts);
        addNotification(existing.user_id, `Pledge completed: "${existing.title}" (+${pts} pts).`);
      })();

      res.json({ ok: true, pointsEarned: pts, message: `Pledge completed! +${pts} points awarded.` });
    }
  );

  // Leaks & Repair Lifecycle (Section 7.4 & Section 8)
  app.get('/api/leaks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const role = req.user!.sub_role;
    const baseSelect = `
      SELECT l.*, u.full_name as reporter_name, u.college_id as reporter_college_id,
             m.full_name as assigned_to_name
      FROM leaks l
      JOIN users u ON u.id = l.reporter_id
      LEFT JOIN users m ON m.id = l.assigned_to
    `;

    let rows: unknown[] = [];
    if (role === 'Admin') {
      rows = db.prepare(`${baseSelect} ORDER BY l.id DESC`).all();
    } else if (role === 'Warden') {
      rows = db
        .prepare(`${baseSelect} WHERE l.hostel = ? ORDER BY l.id DESC`)
        .all(req.user!.hostel || '');
    } else if (role === 'Maintenance') {
      rows = db
        .prepare(`${baseSelect} WHERE l.assigned_to = ? ORDER BY l.id DESC`)
        .all(req.user!.id);
    } else if (role === 'Student' || role === 'Faculty' || role === 'Volunteer') {
      rows = db
        .prepare(`${baseSelect} WHERE l.reporter_id = ? ORDER BY l.id DESC`)
        .all(req.user!.id);
    }

    res.json({ leaks: rows });
  });

  app.post(
    '/api/leaks',
    requireAuth,
    requireRoles('Student', 'Faculty', 'Warden', 'Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      upload.single('photo')(req, res, (err: unknown) => {
        if (err) {
          const msg = err instanceof Error ? err.message : 'File upload failed.';
          res.status(400).json({ error: msg });
          return;
        }
        next();
      });
    },
    (req: AuthenticatedRequest, res: Response) => {
      const { hostel, location, description } = req.body as {
        hostel?: string;
        location?: string;
        description?: string;
      };

      const cleanHostel = (hostel || '').trim();
      const cleanLocation = (location || '').trim();
      const cleanDescription = (description || '').trim();

      if (!cleanHostel || !HOSTEL_OPTIONS.includes(cleanHostel)) {
        res.status(400).json({ error: 'Please select a valid hostel or block from the dropdown.' });
        return;
      }
      if (!cleanLocation || cleanLocation.length < 4) {
        res.status(400).json({
          error: 'Location (block, floor, room or area) is required (minimum 4 characters).',
        });
        return;
      }
      if (!cleanDescription || cleanDescription.length < 15) {
        res.status(400).json({
          error: 'Please provide a clear leak description (minimum 15 characters).',
        });
        return;
      }

      const photoPath = req.file ? `/uploads/${req.file.filename}` : null;
      const reportPts = getRewardPoints('leak_report', 15);

      let insertedId = 0;
      db.transaction(() => {
        const result = db
          .prepare(
            `INSERT INTO leaks (reporter_id, hostel, location, description, status, photo_path)
             VALUES (?, ?, ?, ?, 'Pending', ?)`
          )
          .run(req.user!.id, cleanHostel, cleanLocation, cleanDescription, photoPath);
        insertedId = Number(result.lastInsertRowid);

        if (req.user!.sub_role === 'Student' || req.user!.sub_role === 'Volunteer') {
          addPoints(req.user!.id, `Leak report submitted (${cleanLocation})`, reportPts);
        }

        // Notify hostel wardens
        const wardens = db
          .prepare("SELECT id FROM users WHERE sub_role = 'Warden' AND hostel = ? AND is_active = 1")
          .all(cleanHostel) as Array<{ id: number }>;
        for (const w of wardens) {
          addNotification(
            w.id,
            `New leak reported in ${cleanHostel} (${cleanLocation}) by ${req.user!.full_name}.`
          );
        }
      })();

      const created = db
        .prepare(
          `SELECT l.*, u.full_name as reporter_name, u.college_id as reporter_college_id
           FROM leaks l JOIN users u ON u.id = l.reporter_id WHERE l.id = ?`
        )
        .get(insertedId);

      res.status(201).json({
        leak: created,
        pointsEarned: req.user!.sub_role === 'Student' || req.user!.sub_role === 'Volunteer' ? reportPts : 0,
        message: 'Leak report submitted with Pending status. Hostel warden notified.',
      });
    }
  );

  // List Maintenance Staff (for Warden & Admin assignment dropdowns)
  app.get(
    '/api/maintenance-staff',
    requireAuth,
    requireRoles('Warden', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const staff = db
        .prepare(
          "SELECT id, full_name, college_id, hostel FROM users WHERE sub_role = 'Maintenance' AND is_active = 1 ORDER BY full_name ASC"
        )
        .all();
      res.json({ staff });
    }
  );

  // Assign Maintenance Worker (Warden for own hostel, or Admin)
  app.patch(
    '/api/leaks/:id/assign',
    requireAuth,
    requireRoles('Warden', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const leakId = Number(req.params.id);
      const { assignedTo, repairNotes } = req.body as {
        assignedTo?: number;
        repairNotes?: string;
      };

      const leak = db
        .prepare('SELECT id, hostel, location, reporter_id, status FROM leaks WHERE id = ?')
        .get(leakId) as
        | { id: number; hostel: string; location: string; reporter_id: number; status: string }
        | undefined;

      if (!leak) {
        res.status(404).json({ error: 'Leak report not found.' });
        return;
      }

      if (req.user!.sub_role === 'Warden' && leak.hostel !== req.user!.hostel) {
        res.status(403).json({ error: 'Wardens can only assign leaks in their own hostel.' });
        return;
      }

      const worker = db
        .prepare("SELECT id, full_name FROM users WHERE id = ? AND sub_role = 'Maintenance' AND is_active = 1")
        .get(Number(assignedTo)) as { id: number; full_name: string } | undefined;

      if (!worker) {
        res.status(400).json({ error: 'Please select an active Maintenance Staff member.' });
        return;
      }

      const notes = (repairNotes || `Assigned to ${worker.full_name} by ${req.user!.full_name}.`).trim();
      db.transaction(() => {
        db.prepare(
          `UPDATE leaks SET assigned_to = ?, status = 'Assigned', repair_notes = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(worker.id, notes, leakId);

        addNotification(
          worker.id,
          `New repair task assigned: ${leak.hostel} — ${leak.location}.`
        );
        addNotification(
          leak.reporter_id,
          `Your leak report at ${leak.location} has been assigned to ${worker.full_name}.`
        );
      })();

      res.json({ ok: true, message: `Assigned to ${worker.full_name}.` });
    }
  );

  // Update Repair Status (Maintenance for assigned tasks only, or Admin)
  app.patch(
    '/api/leaks/:id/status',
    requireAuth,
    requireRoles('Maintenance', 'Admin'),
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      upload.single('afterPhoto')(req, res, (err: unknown) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
          return;
        }
        next();
      });
    },
    (req: AuthenticatedRequest, res: Response) => {
      const leakId = Number(req.params.id);
      const { status, repairNotes } = req.body as {
        status?: string;
        repairNotes?: string;
      };

      const validStatuses = new Set(['Pending', 'Assigned', 'In Progress', 'Resolved']);
      if (!status || !validStatuses.has(status)) {
        res.status(400).json({ error: 'Invalid repair status.' });
        return;
      }

      const leak = db
        .prepare('SELECT id, hostel, location, reporter_id, assigned_to, after_photo_path FROM leaks WHERE id = ?')
        .get(leakId) as
        | {
            id: number;
            hostel: string;
            location: string;
            reporter_id: number;
            assigned_to: number | null;
            after_photo_path: string | null;
          }
        | undefined;

      if (!leak) {
        res.status(404).json({ error: 'Leak report not found.' });
        return;
      }

      if (req.user!.sub_role === 'Maintenance' && leak.assigned_to !== req.user!.id) {
        res.status(403).json({ error: 'You can only update tasks assigned to you.' });
        return;
      }

      const afterPhotoPath = req.file ? `/uploads/${req.file.filename}` : leak.after_photo_path;
      const cleanNotes = (repairNotes || '').trim() || null;

      db.transaction(() => {
        db.prepare(
          `UPDATE leaks SET status = ?, repair_notes = COALESCE(?, repair_notes), after_photo_path = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(status, cleanNotes, afterPhotoPath, leakId);

        addNotification(
          leak.reporter_id,
          `Repair update for ${leak.location}: status changed to ${status}.`
        );

        const wardens = db
          .prepare("SELECT id FROM users WHERE sub_role = 'Warden' AND hostel = ? AND is_active = 1")
          .all(leak.hostel) as Array<{ id: number }>;
        for (const w of wardens) {
          addNotification(w.id, `Leak #${leak.id} (${leak.location}) updated to ${status}.`);
        }
      })();

      res.json({ ok: true, message: `Repair status updated to ${status}.` });
    }
  );

  // Campaigns (Volunteer, Admin, and Student/Faculty participation)
  app.get('/api/campaigns', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const isPrivileged = req.user!.sub_role === 'Admin' || req.user!.sub_role === 'Volunteer';
    const sql = `
      SELECT c.*, u.full_name as creator_name, u.club_name as club_name,
             (SELECT COUNT(*) FROM campaign_registrations cr WHERE cr.campaign_id = c.id) as participants_count,
             EXISTS(SELECT 1 FROM campaign_registrations cr2 WHERE cr2.campaign_id = c.id AND cr2.user_id = ?) as is_registered
      FROM campaigns c
      JOIN users u ON u.id = c.created_by
      ${isPrivileged ? '' : "WHERE c.status != 'Pending Approval'"}
      ORDER BY c.id DESC
    `;
    const campaigns = db
      .prepare(sql)
      .all(req.user!.id)
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { ...row, is_registered: Boolean(row.is_registered) };
      });
    res.json({ campaigns });
  });

  app.post(
    '/api/campaigns',
    requireAuth,
    requireRoles('Volunteer', 'Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const { title, description, campaignType, targetHostel, startDate, endDate } = req.body as {
        title?: string;
        description?: string;
        campaignType?: 'Campaign' | 'Daily Challenge' | 'Awareness Event';
        targetHostel?: string;
        startDate?: string;
        endDate?: string;
      };

      if (!title || title.trim().length < 4) {
        res.status(400).json({ error: 'Campaign title is required (minimum 4 characters).' });
        return;
      }
      if (!description || description.trim().length < 15) {
        res.status(400).json({ error: 'Campaign description is required (minimum 15 characters).' });
        return;
      }

      const initialStatus = req.user!.sub_role === 'Admin' ? 'Active' : 'Pending Approval';
      const cleanType = campaignType || 'Campaign';
      const cleanTarget = targetHostel || 'All Hostels';
      const sDate = startDate || new Date().toISOString().slice(0, 10);
      const eDate = endDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

      const resDb = db
        .prepare(
          `INSERT INTO campaigns (title, description, created_by, status, campaign_type, target_hostel, start_date, end_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          title.trim(),
          description.trim(),
          req.user!.id,
          initialStatus,
          cleanType,
          cleanTarget,
          sDate,
          eDate
        );

      if (initialStatus === 'Pending Approval') {
        const admins = db
          .prepare("SELECT id FROM users WHERE sub_role = 'Admin' AND is_active = 1")
          .all() as Array<{ id: number }>;
        for (const a of admins) {
          addNotification(
            a.id,
            `Volunteer ${req.user!.full_name} submitted "${title.trim()}" for official campaign approval.`
          );
        }
      }

      res.status(201).json({
        id: resDb.lastInsertRowid,
        status: initialStatus,
        message:
          initialStatus === 'Active'
            ? 'Campaign published immediately.'
            : 'Campaign submitted and awaiting administrator approval for campus-wide launch.',
      });
    }
  );

  app.post(
    '/api/campaigns/:id/register',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const campaignId = Number(req.params.id);
      const campaign = db
        .prepare('SELECT id, title, status FROM campaigns WHERE id = ?')
        .get(campaignId) as { id: number; title: string; status: string } | undefined;
      if (!campaign) {
        res.status(404).json({ error: 'Campaign not found.' });
        return;
      }
      if (campaign.status !== 'Active') {
        res.status(400).json({ error: 'Registration is only open for Active campaigns.' });
        return;
      }
      db.prepare('INSERT OR IGNORE INTO campaign_registrations (campaign_id, user_id) VALUES (?, ?)').run(
        campaignId,
        req.user!.id
      );
      res.json({ ok: true, message: `Registered for "${campaign.title}".` });
    }
  );

  // Rewards, Points & Leaderboard Summary
  app.get('/api/rewards', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const logs = db
      .prepare('SELECT id, user_id, reason, points, created_at FROM points_log WHERE user_id = ? ORDER BY id DESC')
      .all(req.user!.id);
    const totalPoints = (
      db.prepare('SELECT COALESCE(SUM(points), 0) as total FROM points_log WHERE user_id = ?').get(
        req.user!.id
      ) as { total: number }
    ).total;
    const rules = db.prepare('SELECT id, action_key, label, points FROM reward_rules ORDER BY id ASC').all();

    const leaderboard = db
      .prepare(
        `SELECT u.id, u.full_name, u.sub_role, u.hostel, u.club_name, COALESCE(SUM(p.points), 0) as total_points
         FROM users u
         LEFT JOIN points_log p ON p.user_id = u.id
         WHERE u.is_active = 1 AND u.sub_role IN ('Student', 'Volunteer')
         GROUP BY u.id
         ORDER BY total_points DESC, u.full_name ASC
         LIMIT 10`
      )
      .all();

    res.json({ totalPoints, logs, rules, leaderboard });
  });

  // Notifications
  app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const notifications = db
      .prepare('SELECT id, user_id, message, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30')
      .all(req.user!.id)
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { ...row, is_read: Boolean(row.is_read) };
      });
    res.json({ notifications });
  });

  app.patch('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
    res.json({ ok: true });
  });

  // Faculty & Warden Analytics / Participation Summaries
  app.get(
    '/api/department-summary',
    requireAuth,
    requireRoles('Faculty', 'Warden', 'Admin', 'Volunteer'),
    (req: AuthenticatedRequest, res: Response) => {
      const hostelSummary = db
        .prepare(
          `SELECT h.name as hostel,
                  (SELECT COUNT(*) FROM pledges p JOIN users u ON u.id = p.user_id WHERE u.hostel = h.name) as total_pledges,
                  (SELECT COUNT(*) FROM pledges p JOIN users u ON u.id = p.user_id WHERE u.hostel = h.name AND p.completed = 1) as completed_pledges,
                  (SELECT COUNT(*) FROM leaks l WHERE l.hostel = h.name) as total_leaks,
                  (SELECT COUNT(*) FROM leaks l WHERE l.hostel = h.name AND l.status = 'Resolved') as resolved_leaks
           FROM hostels h
           ORDER BY h.id ASC`
        )
        .all();

      const studentEngagement = db
        .prepare(
          `SELECT u.id, u.full_name, u.college_id, u.hostel, u.department,
                  (SELECT COUNT(*) FROM pledges p WHERE p.user_id = u.id) as pledges_count,
                  (SELECT COUNT(*) FROM pledges p WHERE p.user_id = u.id AND p.completed = 1) as completed_count,
                  (SELECT COUNT(*) FROM quiz_answers qa WHERE qa.user_id = u.id AND qa.is_correct = 1) as quiz_correct
           FROM users u
           WHERE u.sub_role = 'Student' AND u.is_active = 1
           ORDER BY completed_count DESC, quiz_correct DESC`
        )
        .all();

      res.json({ hostelSummary, studentEngagement });
    }
  );

  // Administrator Protected Routes (Strictly Admin Only!)
  app.get('/api/admin/overview', requireAuth, requireRoles('Admin'), (_req: AuthenticatedRequest, res: Response) => {
    const stats = {
      totalUsers: (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt,
      activeUsers: (db.prepare('SELECT COUNT(*) as cnt FROM users WHERE is_active = 1').get() as { cnt: number }).cnt,
      totalLeaks: (db.prepare('SELECT COUNT(*) as cnt FROM leaks').get() as { cnt: number }).cnt,
      pendingLeaks: (db.prepare("SELECT COUNT(*) as cnt FROM leaks WHERE status = 'Pending'").get() as { cnt: number }).cnt,
      resolvedLeaks: (db.prepare("SELECT COUNT(*) as cnt FROM leaks WHERE status = 'Resolved'").get() as { cnt: number }).cnt,
      totalPledges: (db.prepare('SELECT COUNT(*) as cnt FROM pledges').get() as { cnt: number }).cnt,
      completedPledges: (db.prepare('SELECT COUNT(*) as cnt FROM pledges WHERE completed = 1').get() as { cnt: number }).cnt,
      totalCampaigns: (db.prepare('SELECT COUNT(*) as cnt FROM campaigns').get() as { cnt: number }).cnt,
      totalTips: (db.prepare('SELECT COUNT(*) as cnt FROM tips').get() as { cnt: number }).cnt,
      totalQuestions: (db.prepare('SELECT COUNT(*) as cnt FROM quiz_questions').get() as { cnt: number }).cnt,
    };
    res.json({ stats });
  });

  app.get('/api/admin/users', requireAuth, requireRoles('Admin'), (_req: AuthenticatedRequest, res: Response) => {
    const users = db
      .prepare(
        'SELECT id, full_name, college_id, email, role, sub_role, hostel, department, club_name, is_active, must_change_password, created_at FROM users ORDER BY id ASC'
      )
      .all()
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          ...row,
          is_active: Boolean(row.is_active),
          must_change_password: Boolean(row.must_change_password),
        };
      });
    res.json({ users });
  });

  app.post('/api/admin/users', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    const { fullName, collegeId, email, password, role, subRole, hostel, department, clubName } = req.body as {
      fullName?: string;
      collegeId?: string;
      email?: string;
      password?: string;
      role?: MainRole;
      subRole?: SubRole;
      hostel?: string;
      department?: string;
      clubName?: string;
    };

    if (!fullName || !collegeId || !email || !password || !role || !subRole) {
      res.status(400).json({ error: 'All required user fields must be filled.' });
      return;
    }
    if (!email.toLowerCase().endsWith(ALLOWED_EMAIL_DOMAIN)) {
      res.status(400).json({ error: `Email must end with ${ALLOWED_EMAIL_DOMAIN}.` });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Temporary password must be at least 8 characters.' });
      return;
    }

    const hash = bcrypt.hashSync(password, 10);
    try {
      db.transaction(() => {
        db.prepare(
          'INSERT INTO valid_college_ids (college_id, role, sub_role, name) VALUES (?, ?, ?, ?)'
        ).run(collegeId.trim(), role, subRole, fullName.trim());

        db.prepare(
          `INSERT INTO users (full_name, college_id, email, password_hash, role, sub_role, hostel, department, club_name, is_active, must_change_password)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`
        ).run(
          fullName.trim(),
          collegeId.trim(),
          email.trim().toLowerCase(),
          hash,
          role,
          subRole,
          hostel || null,
          department || null,
          clubName || null
        );
      })();
    } catch {
      res.status(409).json({ error: 'College ID or Email already exists.' });
      return;
    }

    res.status(201).json({ ok: true, message: `Added ${fullName.trim()} (${subRole}).` });
  });

  app.patch('/api/admin/users/:id/toggle', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    const userId = Number(req.params.id);
    if (userId === req.user!.id) {
      res.status(400).json({ error: 'You cannot deactivate your own active Admin account.' });
      return;
    }
    const existing = db.prepare('SELECT id, is_active, full_name FROM users WHERE id = ?').get(userId) as
      | { id: number; is_active: number; full_name: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const nextState = existing.is_active ? 0 : 1;
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(nextState, userId);
    res.json({
      ok: true,
      is_active: Boolean(nextState),
      message: `${existing.full_name} is now ${nextState ? 'Active' : 'Deactivated'}.`,
    });
  });

  // Admin Content Management (Tips)
  app.post('/api/admin/tips', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    const { title, action, source, category, hostelArea, litresSavedPerDay } = req.body as {
      title?: string;
      action?: string;
      source?: string;
      category?: string;
      hostelArea?: string;
      litresSavedPerDay?: number;
    };
    if (!title || !action || !source || !category || !hostelArea) {
      res.status(400).json({ error: 'Title, action, source, category, and hostel area are required.' });
      return;
    }
    const result = db
      .prepare(
        'INSERT INTO tips (title, action, source, category, hostel_area, litres_saved_per_day) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        title.trim(),
        action.trim(),
        source.trim(),
        category,
        hostelArea,
        Number(litresSavedPerDay) || 15
      );
    res.status(201).json({ id: result.lastInsertRowid, message: 'Tip created.' });
  });

  app.delete('/api/admin/tips/:id', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    db.prepare('DELETE FROM tips WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, message: 'Tip removed.' });
  });

  // Admin Quiz Management
  app.post('/api/admin/quiz', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    const { question, optionA, optionB, optionC, optionD, correctChoice, explanation } = req.body as {
      question?: string;
      optionA?: string;
      optionB?: string;
      optionC?: string;
      optionD?: string;
      correctChoice?: 'A' | 'B' | 'C' | 'D';
      explanation?: string;
    };
    if (!question || !optionA || !optionB || !optionC || !optionD || !correctChoice || !explanation) {
      res.status(400).json({ error: 'All question fields, options, answer, and explanation are required.' });
      return;
    }
    const result = db
      .prepare(
        `INSERT INTO quiz_questions (question, option_a, option_b, option_c, option_d, correct_choice, explanation)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        question.trim(),
        optionA.trim(),
        optionB.trim(),
        optionC.trim(),
        optionD.trim(),
        correctChoice,
        explanation.trim()
      );
    res.status(201).json({ id: result.lastInsertRowid, message: 'Quiz question added.' });
  });

  app.delete('/api/admin/quiz/:id', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    db.prepare('DELETE FROM quiz_questions WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true, message: 'Question removed.' });
  });

  // Admin Campaign Approval
  app.patch(
    '/api/admin/campaigns/:id/status',
    requireAuth,
    requireRoles('Admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const id = Number(req.params.id);
      const { status } = req.body as { status?: 'Active' | 'Completed' | 'Pending Approval' };
      if (!status || !['Active', 'Completed', 'Pending Approval'].includes(status)) {
        res.status(400).json({ error: 'Invalid campaign status.' });
        return;
      }
      const campaign = db.prepare('SELECT id, title, created_by FROM campaigns WHERE id = ?').get(id) as
        | { id: number; title: string; created_by: number }
        | undefined;
      if (!campaign) {
        res.status(404).json({ error: 'Campaign not found.' });
        return;
      }
      db.prepare('UPDATE campaigns SET status = ? WHERE id = ?').run(status, id);
      addNotification(campaign.created_by, `Campaign "${campaign.title}" status updated to ${status}.`);
      res.json({ ok: true, message: `Campaign updated to ${status}.` });
    }
  );

  // Admin Reward Rules & Broadcast Announcements
  app.patch('/api/admin/reward-rules/:id', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    const points = Number((req.body as { points?: number }).points);
    if (!Number.isFinite(points) || points < 1 || points > 500) {
      res.status(400).json({ error: 'Points must be between 1 and 500.' });
      return;
    }
    db.prepare('UPDATE reward_rules SET points = ? WHERE id = ?').run(Math.round(points), id);
    res.json({ ok: true, message: 'Reward rule updated.' });
  });

  app.post('/api/admin/announcements', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res: Response) => {
    const { message } = req.body as { message?: string };
    if (!message || message.trim().length < 5) {
      res.status(400).json({ error: 'Announcement text is required.' });
      return;
    }
    const activeUsers = db.prepare('SELECT id FROM users WHERE is_active = 1').all() as Array<{ id: number }>;
    const clean = `[Campus Announcement] ${message.trim()}`;
    db.transaction(() => {
      for (const u of activeUsers) {
        addNotification(u.id, clean);
      }
    })();
    res.status(201).json({ ok: true, recipients: activeUsers.length, message: 'Announcement sent.' });
  });

  // Server-side Gemini AI Assistant (Multimodal text + leak image inspection across all roles)
  app.post(
    '/api/ai-assistant',
    requireAuth,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      aiUpload.single('image')(req, res, (err: unknown) => {
        if (err) {
          const msg = err instanceof Error ? err.message : 'Image upload failed.';
          res.status(400).json({ error: msg });
          return;
        }
        next();
      });
    },
    async (req: AuthenticatedRequest, res: Response) => {
      const { prompt } = (req.body || {}) as { prompt?: string };
      const cleanPrompt = (prompt || '').trim();
      const uploadedFile = req.file;

      if (!uploadedFile && (!cleanPrompt || cleanPrompt.length < 2)) {
        res.status(400).json({
          error: 'Please enter a water-conservation question or upload a photo to check for leakage.',
        });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured yet. Set GEMINI_API_KEY in Settings > Secrets to use the AI Assistant.',
        });
        return;
      }

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const contents = uploadedFile
          ? {
              parts: [
                {
                  inlineData: {
                    mimeType: uploadedFile.mimetype,
                    data: uploadedFile.buffer.toString('base64'),
                  },
                },
                {
                  text:
                    cleanPrompt ||
                    'Please inspect this image and explain whether there appears to be any water leakage, dripping, pipe damage, dampness, or overflow, along with recommended next steps.',
                },
              ],
            }
          : cleanPrompt;

        const userRole = req.user?.sub_role || 'Campus Member';
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction:
              `You are the HydroNexus Water Conservation & Leak Inspection Assistant for GLA University, Mathura (currently assisting a ${userRole}). ` +
              'Answer ONLY questions about practical water conservation, hostel taps, showers, cisterns, laundry, campus gardening, ' +
              'rainwater harvesting, maintenance troubleshooting, water audits, and inspecting uploaded images for potential water leaks, drips, dampness, pipe damage, or tank overflow. ' +
              'When an image is provided: clearly state whether visible signs of a leak, moisture, corrosion, or overflow appear present (or if the image is unclear/shows no obvious leak), describe what you observe, and recommend practical next steps (e.g., logging or assigning a leak report in HydroNexus). ' +
              'If a user asks about anything unrelated to water conservation, campus plumbing/leaks, or water management, politely refuse and guide them back to HydroNexus water topics. ' +
              'Keep answers practical, concise (max 150 words), and accurate.',
          },
        });

        res.json({
          reply: response.text || 'I could not generate a response right now. Please try again.',
          model: 'gemini-4-hydrogen',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'AI service error';
        res.status(502).json({ error: `AI Assistant request failed: ${message}` });
      }
    }
  );

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HydroNexus server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HydroNexus server:', err);
  process.exit(1);
});

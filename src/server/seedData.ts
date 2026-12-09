import bcrypt from 'bcryptjs';
import { DEPARTMENT_OPTIONS, HOSTEL_OPTIONS } from './config.ts';
import { getDb } from './db.ts';

interface SeedUser {
  full_name: string;
  college_id: string;
  email: string;
  temp_password: string;
  role: string;
  sub_role: string;
  hostel: string | null;
  department: string | null;
  club_name: string | null;
}

export const DEMO_USERS: SeedUser[] = [
  {
    full_name: 'Aarav Sharma',
    college_id: '2615000101',
    email: 'aarav.sharma_cs26@gla.ac.in',
    temp_password: 'Student@123',
    role: 'Hostel Resident',
    sub_role: 'Student',
    hostel: "Boy's Hostel F-Block",
    department: 'Computer Engineering & Applications',
    club_name: null,
  },
  {
    full_name: 'Ambuj Gupta',
    college_id: '2615000102',
    email: 'ambuj.gupta_cs26@gla.ac.in',
    temp_password: 'Student@123',
    role: 'Hostel Resident',
    sub_role: 'Student',
    hostel: "Boy's Hostel F-Block",
    department: 'Computer Engineering & Applications',
    club_name: null,
  },
  {
    full_name: 'Neha Kushwaha',
    college_id: '2615000188',
    email: 'neha.kushwaha_ec26@gla.ac.in',
    temp_password: 'Student@123',
    role: 'Hostel Resident',
    sub_role: 'Student',
    hostel: "Boy's Hostel F-Block",
    department: 'Electronics & Communication',
    club_name: null,
  },
  {
    full_name: 'Dr. Priya Verma',
    college_id: 'FAC2041',
    email: 'priya.verma@gla.ac.in',
    temp_password: 'Faculty@123',
    role: 'Hostel Resident',
    sub_role: 'Faculty',
    hostel: null,
    department: 'Computer Engineering & Applications',
    club_name: null,
  },
  {
    full_name: 'Rakesh Tiwari',
    college_id: 'WRD101',
    email: 'rakesh.tiwari@gla.ac.in',
    temp_password: 'Warden@123',
    role: 'Warden and Maintenance',
    sub_role: 'Warden',
    hostel: "Boy's Hostel F-Block",
    department: null,
    club_name: null,
  },
  {
    full_name: 'Sunita Chauhan',
    college_id: 'WRD102',
    email: 'sunita.chauhan@gla.ac.in',
    temp_password: 'Warden@123',
    role: 'Warden and Maintenance',
    sub_role: 'Warden',
    hostel: "Boy's Hostel F-Block",
    department: null,
    club_name: null,
  },
  {
    full_name: 'Mohan Lal',
    college_id: 'MNT301',
    email: 'mohan.lal@gla.ac.in',
    temp_password: 'Maint@1234',
    role: 'Warden and Maintenance',
    sub_role: 'Maintenance',
    hostel: "Boy's Hostel F-Block",
    department: null,
    club_name: null,
  },
  {
    full_name: 'Ramesh Yadav',
    college_id: 'MNT302',
    email: 'ramesh.yadav@gla.ac.in',
    temp_password: 'Maint@1234',
    role: 'Warden and Maintenance',
    sub_role: 'Maintenance',
    hostel: "Boy's Hostel F-Block",
    department: null,
    club_name: null,
  },
  {
    full_name: 'Ananya Singh',
    college_id: '2515000405',
    email: 'ananya.singh_cs25@gla.ac.in',
    temp_password: 'Volunt@123',
    role: 'Campus Sustainability Volunteer',
    sub_role: 'Volunteer',
    hostel: 'Ganga Hostel',
    department: 'Computer Engineering & Applications',
    club_name: 'Jal Rakshak Club',
  },
  {
    full_name: 'Dr. Vikram Saxena',
    college_id: 'ADM001',
    email: 'admin@gla.ac.in',
    temp_password: 'Admin@1234',
    role: 'Administrator',
    sub_role: 'Admin',
    hostel: null,
    department: 'Computer Engineering & Applications',
    club_name: null,
  },
];

const SEED_TIPS = [
  {
    title: 'Turn the tap off while brushing',
    action: 'Shut the washbasin tap completely while brushing teeth or lathering soap. A running hostel tap loses up to 6 litres per minute.',
    source: 'EPA WaterSense / CGWB India',
    category: 'tap',
    hostel_area: 'Wings Hostel-1',
    litres_saved_per_day: 24,
  },
  {
    title: 'Close spring-loaded cooler taps gently',
    action: 'Ensure drinking water cooler push-taps release cleanly after filling your bottle instead of jamming open.',
    source: 'GLA Campus Facility Guidelines',
    category: 'tap',
    hostel_area: 'Wings Hostel-2',
    litres_saved_per_day: 18,
  },
  {
    title: 'Use a mug when shaving or washing hands',
    action: 'Fill a reusable mug for rinsing instead of letting the basin tap run continuously during morning rush hours.',
    source: 'Ministry of Jal Shakti — Catch the Rain',
    category: 'tap',
    hostel_area: 'Kalpana Chawla Hostel',
    litres_saved_per_day: 20,
  },
  {
    title: 'Report slow-dripping basin faucets early',
    action: 'A single tap dripping once per second wastes over 30 litres daily—log it in Report a Leak the same day.',
    source: 'USGS Water Science School',
    category: 'tap',
    hostel_area: 'Ganga Hostel',
    litres_saved_per_day: 30,
  },
  {
    title: 'Request low-flow aerator checks in washrooms',
    action: 'Check if common washbasin taps splash heavily; aerators mix air with water to cut tap flow by 40% without losing pressure.',
    source: 'Bureau of Water Efficiency (BWE)',
    category: 'tap',
    hostel_area: 'Yamuna Hostel',
    litres_saved_per_day: 22,
  },
  {
    title: 'Wash lab glassware in a rinsed tub',
    action: 'Pre-rinse mugs and steel plates in a single basin of water rather than under a full-stream tap in Academic Block pantries.',
    source: 'Central Ground Water Board (CGWB)',
    category: 'tap',
    hostel_area: "Boy's Hostel A-Block",
    litres_saved_per_day: 16,
  },
  {
    title: 'Cap hostel showers at 5 minutes',
    action: 'Switch from a 12-minute shower to a timed 5-minute shower or use a 15-litre bucket to save up to 60 litres per bath.',
    source: 'EPA WaterSense',
    category: 'shower',
    hostel_area: 'Wings Hostel-1',
    litres_saved_per_day: 60,
  },
  {
    title: 'Turn off the shower while soaping up',
    action: 'Pause the shower valve while applying soap or shampoo, then reopen only for the final rinse.',
    source: 'Ministry of Jal Shakti',
    category: 'shower',
    hostel_area: 'Wings Hostel-2',
    litres_saved_per_day: 35,
  },
  {
    title: 'Collect cold shower warm-up water in a bucket',
    action: 'Catch the initial cool water from hot-water lines in a hostel bucket and reuse it for floor mopping or potted plants.',
    source: 'Centre for Science and Environment (CSE)',
    category: 'shower',
    hostel_area: 'Kalpana Chawla Hostel',
    litres_saved_per_day: 12,
  },
  {
    title: 'Use the half-flush button for liquid waste',
    action: 'Press the smaller half-flush actuator on dual-flush hostel cisterns (3L vs 6L) whenever full flush is unnecessary.',
    source: 'Indian Plumbing Association (IPA)',
    category: 'flush',
    hostel_area: 'Wings Hostel-1',
    litres_saved_per_day: 18,
  },
  {
    title: 'Check for silent toilet cistern leaks',
    action: 'Watch for faint ripples in the toilet bowl after flushing; a leaking flapper valve wastes 200+ litres a day silently.',
    source: 'EPA WaterSense',
    category: 'flush',
    hostel_area: 'Ganga Hostel',
    litres_saved_per_day: 45,
  },
  {
    title: 'Never dispose tissues or wrappers in commodes',
    action: 'Use washroom bins instead of flushing solid litter—avoiding double flushes saves 6–9 litres per visit.',
    source: 'GLA Hostel Sanitation Code',
    category: 'flush',
    hostel_area: "Boy's Hostel A-Block",
    litres_saved_per_day: 14,
  },
  {
    title: 'Run hostel washing machines only on full loads',
    action: 'Combine laundry with a roommate or wait for a full drum rather than running half-empty quick cycles.',
    source: 'Bureau of Energy & Water Efficiency',
    category: 'laundry',
    hostel_area: 'Wings Hostel-2',
    litres_saved_per_day: 40,
  },
  {
    title: 'Use cold water and single-rinse cycles for daily wear',
    action: 'Select the eco or single-rinse setting on hostel washers for lightly worn cotton clothes to save 25–35 litres per wash.',
    source: 'CSE Sustainable Campuses',
    category: 'laundry',
    hostel_area: 'Yamuna Hostel',
    litres_saved_per_day: 28,
  },
  {
    title: 'Reuse final laundry rinse water for corridor cleaning',
    action: 'Collect clean final-rinse bucket water for wiping hostel shoes or balcony tiles instead of drawing fresh tap water.',
    source: 'Jal Shakti Abhiyan',
    category: 'laundry',
    hostel_area: 'Kalpana Chawla Hostel',
    litres_saved_per_day: 15,
  },
  {
    title: 'Water hostel lawns before 8 AM or after 6 PM',
    action: 'Early-morning or evening watering cuts evaporation loss by up to 30% in Mathura’s warm semi-arid climate.',
    source: 'CGWB Uttar Pradesh Advisory',
    category: 'garden',
    hostel_area: 'Ganga Hostel',
    litres_saved_per_day: 50,
  },
  {
    title: 'Use drip hoses and mulch around courtyard planters',
    action: 'Apply dry leaf mulch around courtyard shrubs so soil retains moisture twice as long between watering rounds.',
    source: 'TERI Campus Sustainability Guide',
    category: 'garden',
    hostel_area: 'Yamuna Hostel',
    litres_saved_per_day: 32,
  },
  {
    title: 'Never hose down paved hostel walkways',
    action: 'Use a broom to sweep hostel porches and parking paths instead of spraying fresh water hoses.',
    source: 'EPA WaterSense',
    category: 'garden',
    hostel_area: "Boy's Hostel F-Block",
    litres_saved_per_day: 45,
  },
];

const SEED_QUIZ_QUESTIONS = [
  {
    question: 'Which action saves water while brushing your teeth?',
    option_a: 'Keep the tap running',
    option_b: 'Turn off the tap while brushing',
    option_c: 'Rinse the sink repeatedly',
    option_d: 'Use hot water continuously',
    correct_choice: 'B',
    explanation:
      'Turning off the tap avoids running water when it is not needed. EPA guidance estimates this can save up to 8 US gallons per day in the circumstances described.',
  },
  {
    question:
      'A faucet dripping once every second can waste approximately how much water per year, according to US EPA guidance?',
    option_a: '30 US gallons',
    option_b: '300 US gallons',
    option_c: 'More than 3,000 US gallons',
    option_d: '30,000 US gallons',
    correct_choice: 'C',
    explanation:
      'The EPA says a faucet dripping once per second can waste more than 3,000 US gallons annually. Actual loss varies with the leak.',
  },
  {
    question: 'What should you do when you notice a leaking tap in your hostel?',
    option_a: 'Ignore it',
    option_b: 'Try to dismantle it yourself',
    option_c: 'Report its location to the warden or maintenance team',
    option_d: 'Cover it with paper',
    correct_choice: 'C',
    explanation:
      'Report the location and describe the problem. Repairs should be handled by authorized maintenance personnel.',
  },
  {
    question: 'Why are full loads generally recommended for washing machines?',
    option_a: 'They can reduce the number of wash cycles needed',
    option_b: 'They increase water pressure',
    option_c: 'They remove the need for detergent',
    option_d: 'They make clothes heavier',
    correct_choice: 'A',
    explanation: 'Running full loads when appropriate can avoid unnecessary separate wash cycles.',
  },
  {
    question: 'What is rainwater harvesting?',
    option_a: 'Collecting and storing rainwater or directing it for groundwater recharge',
    option_b: 'Making artificial rain',
    option_c: 'Filtering seawater',
    option_d: 'Sending rain directly into drains',
    correct_choice: 'A',
    explanation:
      'Rainwater harvesting collects rainfall, often from rooftops, for storage or recharge depending on the system and water quality.',
  },
  {
    question: 'Which campus measure helps track water use?',
    option_a: 'Decorative fountains',
    option_b: 'Water meters and flow meters',
    option_c: 'More outdoor taps',
    option_d: 'Overflowing tanks',
    correct_choice: 'B',
    explanation:
      "India's Jal Shakti Campus guidance recommends metering and monitoring water use at bulk dispensing locations and tanks.",
  },
  {
    question: 'What is a water audit?',
    option_a: 'Reviewing water sources, uses, consumption and possible losses',
    option_b: 'A competition to use the most water',
    option_c: 'Measuring rainfall only',
    option_d: 'Colouring drinking water',
    correct_choice: 'A',
    explanation:
      'A water audit helps an institution understand its water use and identify opportunities to improve management.',
  },
  {
    question: 'Which practice can reduce water use when washing dishes by hand?',
    option_a: 'Leave the tap running while scrubbing',
    option_b: 'Turn off the tap while scrubbing or use a basin',
    option_c: 'Rinse every item for several minutes',
    option_d: 'Wash one item at a time under running water',
    correct_choice: 'B',
    explanation:
      'Avoiding continuous flow while scrubbing reduces unnecessary use. Follow good hygiene practices.',
  },
  {
    question: 'Why should an overflowing overhead tank be reported?',
    option_a: 'It cools the building',
    option_b: 'It wastes water and may indicate a faulty control',
    option_c: 'It improves water quality',
    option_d: 'It increases groundwater recharge',
    correct_choice: 'B',
    explanation:
      'Overflow is avoidable water loss. Campus guidance recommends monitoring overhead tank levels and water use.',
  },
  {
    question: 'Which statement about freshwater is most accurate?',
    option_a: "All Earth's water is fresh and easy to use",
    option_b: "Most of Earth's water is salty, and accessible freshwater is limited",
    option_c: 'Freshwater cannot be polluted',
    option_d: 'Water never moves through a cycle',
    correct_choice: 'B',
    explanation:
      "Most of Earth's water is saline. Much freshwater is stored in ice or underground, so readily accessible freshwater is limited.",
  },
  {
    question: 'What is one benefit of repairing leaks promptly?',
    option_a: 'It prevents ongoing water loss',
    option_b: 'It makes taps use more water',
    option_c: 'It increases evaporation',
    option_d: 'It removes the need for meters',
    correct_choice: 'A',
    explanation:
      'A small leak can continue for a long time. USGS explains that persistent leaks can add up to substantial water loss.',
  },
  {
    question: 'Which is the best approach to watering campus plants?',
    option_a: 'Water during the hottest part of the day',
    option_b: 'Water according to plant needs and local conditions',
    option_c: 'Leave hoses running',
    option_d: 'Water paved areas too',
    correct_choice: 'B',
    explanation:
      'Water plants according to their needs and avoid runoff. Timing and methods should suit local conditions.',
  },
  {
    question: 'What does reuse of treated wastewater mean?',
    option_a: 'Use untreated sewage anywhere',
    option_b: 'Use appropriately treated wastewater for suitable non-drinking purposes',
    option_c: 'Mix wastewater with drinking water',
    option_d: 'Release all wastewater into storm drains',
    correct_choice: 'B',
    explanation:
      'Treated wastewater may be reused for suitable purposes when treatment quality and local rules allow.',
  },
  {
    question: 'Which information is most useful in a campus leak report?',
    option_a: "'Somewhere is leaking'",
    option_b: 'Building/hostel location, nearby landmark and short description',
    option_c: "A student's password",
    option_d: 'An unrelated photo',
    correct_choice: 'B',
    explanation:
      'A precise location and description help the responsible team find and assess the issue.',
  },
  {
    question: 'What is groundwater recharge?',
    option_a: 'Adding water back into underground water-bearing layers',
    option_b: 'Pumping all groundwater out',
    option_c: 'Heating groundwater',
    option_d: 'Turning groundwater into rain',
    correct_choice: 'A',
    explanation:
      'Rainwater harvesting and suitable recharge structures can help replenish groundwater, depending on local geology and design.',
  },
  {
    question: 'Why should a campus prepare a water budget?',
    option_a: 'To plan and compare water needs, use and conservation targets',
    option_b: 'To choose tank colours',
    option_c: 'To increase wastage',
    option_d: 'To avoid monitoring',
    correct_choice: 'A',
    explanation:
      'Jal Shakti Campus guidance recommends water budgets and targets to support planning and monitoring.',
  },
  {
    question: 'What should you do if you see a broken pipe in a restricted maintenance area?',
    option_a: 'Enter and attempt a repair',
    option_b: 'Notify the warden, security or maintenance team',
    option_c: 'Touch nearby electrical equipment',
    option_d: 'Ignore it',
    correct_choice: 'B',
    explanation:
      'Keep a safe distance from restricted or potentially hazardous areas and notify authorized campus staff.',
  },
  {
    question: 'What is the main purpose of a water-saving pledge?',
    option_a: 'Commit to a practical habit',
    option_b: 'Guarantee a fixed saving without measurement',
    option_c: 'Replace maintenance work',
    option_d: 'Avoid learning',
    correct_choice: 'A',
    explanation:
      'A pledge turns awareness into action. Any estimated saving should be labelled as an estimate unless measured.',
  },
  {
    question: 'Which statement about water-saving estimates is correct?',
    option_a: 'Everyone saves exactly the same amount',
    option_b: 'Savings depend on flow rate, duration, equipment and behaviour',
    option_c: 'Estimates are always measured facts',
    option_d: 'A calculator proves actual savings without data',
    correct_choice: 'B',
    explanation:
      'Estimates rely on assumptions. Actual savings require suitable measurements, such as reliable meter readings.',
  },
  {
    question: 'Which combination best supports a water-wise campus?',
    option_a: 'Ignore leaks and avoid measuring',
    option_b: 'Awareness, leak reporting, metering, audits and suitable rainwater harvesting',
    option_c: 'Leave taps open',
    option_d: 'Use drinking-quality water for every purpose',
    correct_choice: 'B',
    explanation:
      'A coordinated approach combines individual habits with planning, monitoring, maintenance and appropriate reuse.',
  },
];

export function seedDatabase(forceReset = false): void {
  const db = getDb();

  const existingUserCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
  if (!forceReset && existingUserCount > 0) {
    return;
  }

  const runSeed = db.transaction(() => {
    if (forceReset) {
      db.exec(`
        DELETE FROM points_log;
        DELETE FROM notifications;
        DELETE FROM campaign_registrations;
        DELETE FROM campaigns;
        DELETE FROM leaks;
        DELETE FROM pledges;
        DELETE FROM quiz_answers;
        DELETE FROM quiz_questions;
        DELETE FROM tips;
        DELETE FROM users;
        DELETE FROM valid_college_ids;
        DELETE FROM hostels;
        DELETE FROM departments;
        DELETE FROM reward_rules;
      `);
    }

    const insertHostel = db.prepare('INSERT OR IGNORE INTO hostels (name) VALUES (?)');
    for (const h of HOSTEL_OPTIONS) {
      insertHostel.run(h);
    }

    const insertDept = db.prepare('INSERT OR IGNORE INTO departments (name) VALUES (?)');
    for (const d of DEPARTMENT_OPTIONS) {
      insertDept.run(d);
    }

    const insertValidId = db.prepare(
      'INSERT OR REPLACE INTO valid_college_ids (college_id, role, sub_role, name) VALUES (?, ?, ?, ?)'
    );
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, college_id, email, password_hash, role, sub_role, hostel, department, club_name, is_active, must_change_password)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
    `);

    const userIdsByCollegeId = new Map<string, number>();

    for (const u of DEMO_USERS) {
      insertValidId.run(u.college_id, u.role, u.sub_role, u.full_name);
      const hash = bcrypt.hashSync(u.temp_password, 10);
      const res = insertUser.run(
        u.full_name,
        u.college_id,
        u.email.toLowerCase(),
        hash,
        u.role,
        u.sub_role,
        u.hostel,
        u.department,
        u.club_name
      );
      userIdsByCollegeId.set(u.college_id, Number(res.lastInsertRowid));
    }

    const insertTip = db.prepare(`
      INSERT INTO tips (title, action, source, category, hostel_area, litres_saved_per_day)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const tipIds: number[] = [];
    for (const t of SEED_TIPS) {
      const res = insertTip.run(t.title, t.action, t.source, t.category, t.hostel_area, t.litres_saved_per_day);
      tipIds.push(Number(res.lastInsertRowid));
    }

    const insertQuestion = db.prepare(`
      INSERT INTO quiz_questions (question, option_a, option_b, option_c, option_d, correct_choice, explanation)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const questionIds: number[] = [];
    for (const q of SEED_QUIZ_QUESTIONS) {
      const res = insertQuestion.run(
        q.question,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.correct_choice,
        q.explanation
      );
      questionIds.push(Number(res.lastInsertRowid));
    }

    const insertRule = db.prepare('INSERT OR REPLACE INTO reward_rules (action_key, label, points) VALUES (?, ?, ?)');
    insertRule.run('quiz_correct', 'Correct Quiz Answer', 10);
    insertRule.run('pledge_complete', 'Completed Water Pledge', 25);
    insertRule.run('leak_report', 'Verified Leak Report Submitted', 15);

    const aaravId = userIdsByCollegeId.get('2615000101')!;
    const ambujId = userIdsByCollegeId.get('2615000102')!;
    const nehaId = userIdsByCollegeId.get('2615000188')!;
    const priyaId = userIdsByCollegeId.get('FAC2041')!;
    const mohanId = userIdsByCollegeId.get('MNT301')!;
    const rameshId = userIdsByCollegeId.get('MNT302')!;
    const ananyaId = userIdsByCollegeId.get('2515000405')!;
    const adminId = userIdsByCollegeId.get('ADM001')!;

    // Sample pledges
    const insertPledge = db.prepare(`
      INSERT INTO pledges (user_id, tip_id, start_date, completed, completed_date)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertPledge.run(aaravId, tipIds[0], '2026-12-01', 1, '2026-12-04');
    insertPledge.run(aaravId, tipIds[6], '2026-12-06', 0, null);
    insertPledge.run(ambujId, tipIds[0], '2026-12-05', 0, null);
    insertPledge.run(nehaId, tipIds[2], '2026-12-02', 1, '2026-12-05');

    // Sample quiz answers
    const insertQuizAns = db.prepare(`
      INSERT INTO quiz_answers (user_id, question_id, choice, is_correct, answered_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertQuizAns.run(aaravId, questionIds[0], 'B', 1, '2026-12-03 10:15:00');
    insertQuizAns.run(aaravId, questionIds[1], 'C', 1, '2026-12-03 10:16:00');
    insertQuizAns.run(ambujId, questionIds[0], 'B', 1, '2026-12-04 14:20:00');

    // Sample leaks covering all 4 lifecycle statuses
    const insertLeak = db.prepare(`
      INSERT INTO leaks (reporter_id, hostel, location, description, status, photo_path, after_photo_path, assigned_to, repair_notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?)
    `);
    insertLeak.run(
      aaravId,
      "Boy's Hostel F-Block",
      '2nd Floor, Washroom Basin #3',
      'Cold water push-tap is stuck open and dripping steadily since morning.',
      'Pending',
      null,
      null,
      '2026-12-08 09:10:00',
      '2026-12-08 09:10:00'
    );
    insertLeak.run(
      ambujId,
      "Boy's Hostel F-Block",
      'Ground Floor, Water Cooler Station',
      'Outlet pipe underneath the drinking water cooler is leaking onto the corridor floor.',
      'Assigned',
      mohanId,
      'Assigned to Mohan Lal for washer replacement.',
      '2026-12-07 16:40:00',
      '2026-12-07 18:05:00'
    );
    insertLeak.run(
      nehaId,
      "Boy's Hostel F-Block",
      '1st Floor East Wing, Shower Cubicle #2',
      'Overhead shower mixer valve keeps running even when turned completely clockwise.',
      'In Progress',
      rameshId,
      'Shut off wing sub-valve; replacing worn cartridge spindle.',
      '2026-12-06 11:30:00',
      '2026-12-07 10:15:00'
    );
    insertLeak.run(
      priyaId,
      "Boy's Hostel F-Block",
      'Terrace Overhead Tank Overflow Pipe',
      'Float valve failed causing continuous overflow down the north wall.',
      'Resolved',
      mohanId,
      'Installed new brass float ball valve and verified tank shut-off level.',
      '2026-12-03 08:00:00',
      '2026-12-04 13:20:00'
    );

    // Sample campaigns
    const insertCampaign = db.prepare(`
      INSERT INTO campaigns (title, description, created_by, status, campaign_type, target_hostel, start_date, end_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const c1 = Number(
      insertCampaign.run(
        'Zero-Drip Hostel Week',
        'Student volunteers inspect every hostel washbasin and cooler station to log dripping taps and encourage 5-minute shower pledges.',
        ananyaId,
        'Active',
        'Campaign',
        'All Hostels',
        '2026-12-01',
        '2026-12-15'
      ).lastInsertRowid
    );
    const c2 = Number(
      insertCampaign.run(
        '48-Hour Mug-Only Brushing Challenge',
        'Commit to turning off the tap while brushing for two full days and record your pledge inside HydroNexus.',
        ananyaId,
        'Active',
        'Daily Challenge',
        "Boy's Hostel F-Block",
        '2026-12-08',
        '2026-12-12'
      ).lastInsertRowid
    );
    insertCampaign.run(
      'Rainwater Harvesting Audit Walk',
      'Guided campus walk led by Jal Rakshak Club and Civil Engineering faculty to inspect recharge pits across Academic Blocks.',
      ananyaId,
      'Pending Approval',
      'Awareness Event',
      'Godavari Hostel',
      '2026-12-18',
      '2026-12-19'
    );

    const insertReg = db.prepare(
      'INSERT OR IGNORE INTO campaign_registrations (campaign_id, user_id) VALUES (?, ?)'
    );
    insertReg.run(c1, aaravId);
    insertReg.run(c1, ambujId);
    insertReg.run(c1, nehaId);
    insertReg.run(c2, aaravId);

    // Sample points log
    const insertPts = db.prepare('INSERT INTO points_log (user_id, reason, points, created_at) VALUES (?, ?, ?, ?)');
    insertPts.run(aaravId, 'Completed pledge: Turn the tap off while brushing', 25, '2026-12-04 18:00:00');
    insertPts.run(aaravId, 'Quiz answers (2 correct)', 20, '2026-12-03 10:16:00');
    insertPts.run(aaravId, 'Leak report submitted (Block A Basin #3)', 15, '2026-12-08 09:10:00');
    insertPts.run(ambujId, 'Quiz answer (1 correct)', 10, '2026-12-04 14:20:00');
    insertPts.run(ambujId, 'Leak report submitted (Water Cooler Station)', 15, '2026-12-07 16:40:00');

    // Sample notifications
    const insertNotif = db.prepare('INSERT INTO notifications (user_id, message, is_read) VALUES (?, ?, ?)');
    insertNotif.run(aaravId, 'Welcome to HydroNexus! Zero-Drip Hostel Week is active across GLA University.', 0);
    insertNotif.run(ambujId, 'Your leak report at Block B Water Cooler Station was assigned to Mohan Lal.', 0);
    insertNotif.run(mohanId, "New task assigned: Ground Floor Water Cooler Station (Boy's Hostel F-Block).", 0);
    insertNotif.run(adminId, 'New campus-wide awareness event "Rainwater Harvesting Audit Walk" is awaiting your approval.', 0);
  });

  runSeed();
}

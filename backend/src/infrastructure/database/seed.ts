import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import { tasks, users } from '../../adapter/repository/db/schema';
import { TASK_STATUS } from '../../shared/constant/strings';
import { config } from '../config';
import { closeDatabase, db } from './client';
import { log } from '../logger';

const DEMO_EMAIL = process.env.SEED_DEMO_EMAIL ?? 'demo@kanggo.test';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'demo1234';
const DEMO_NAME = process.env.SEED_DEMO_NAME ?? 'Demo User';

const SAMPLE_TITLES = [
  'Draft project brief',
  'Review API contracts',
  'Polish login UI',
  'Write unit tests',
  'Prepare demo script',
  'Fix pagination bug',
  'Update README',
  'Seed sample data',
  'Configure Docker',
  'Design kanban board',
];

async function seed() {
  const existing = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
  let userId = existing[0]?.id;

  if (!userId) {
    userId = randomUUID();
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, config.BCRYPT_ROUNDS);
    await db.insert(users).values({
      id: userId,
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash,
    });
    log.info({ email: DEMO_EMAIL }, 'demo user created');
  } else {
    log.info({ email: DEMO_EMAIL }, 'demo user already exists');
  }

  const existingTasks = await db.select().from(tasks).where(eq(tasks.userId, userId)).limit(1);
  if (existingTasks.length > 0) {
    log.info('tasks already seeded, skipping');
    return;
  }

  const statuses = [TASK_STATUS.PENDING, TASK_STATUS.IN_PROGRESS, TASK_STATUS.DONE];
  const rows = Array.from({ length: 100 }, (_, i) => {
    const dayOffset = (i % 14) - 3;
    const deadline = new Date();
    deadline.setUTCDate(deadline.getUTCDate() + dayOffset);
    deadline.setUTCHours(0, 0, 0, 0);

    return {
      id: randomUUID(),
      userId: userId!,
      title: `${SAMPLE_TITLES[i % SAMPLE_TITLES.length]} #${i + 1}`,
      description: `Sample task description for item ${i + 1}`,
      status: statuses[i % statuses.length],
      deadline,
    };
  });

  await db.insert(tasks).values(rows);
  log.info({ count: rows.length }, 'sample tasks seeded');
}

seed()
  .then(async () => {
    await closeDatabase();
  })
  .catch(async (err) => {
    log.fatal({ err }, 'seed failed');
    await closeDatabase().catch(() => undefined);
    process.exit(1);
  });

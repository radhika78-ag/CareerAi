import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initDatabase } from '../src/db/init.js';
import { closeDb, getDb } from '../src/db/connection.js';
import { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';
import { setGeminiTestGenerator } from '../src/services/geminiService.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcc-api-test-'));
const testDbPath = path.join(tmpDir, 'test.db');

// Override config paths explicitly because ES module imports evaluate env.js before this file body runs
config.dbPath = testDbPath;
config.resumeStorageDir = path.join(tmpDir, 'resumes');
config.tempUploadDir = path.join(tmpDir, 'temp-uploads');
config.nodeEnv = 'test';

function extractCookie(response) {
  const raw = response.headers.getSetCookie?.() || [];
  const match = raw.find((c) => c.startsWith('arcc_session='));
  return match ? match.split(';')[0] : '';
}

async function runTests() {
  initDatabase(testDbPath);
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  let passed = 0;

  async function test(name, fn) {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  }

  try {
    let userACookie = '';
    let userBCookie = '';

    await test('GET /api/health returns 200 and connected database', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.database, 'connected');
    });

    await test('SQLite schema created all 8 expected tables', async () => {
      const db = getDb();
      const rows = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((r) => r.name);
      for (const expected of [
        'users',
        'sessions',
        'user_profiles',
        'resumes',
        'resume_analyses',
        'projects',
        'job_applications',
        'career_roadmaps',
        'job_matches',
        'career_gap_analyses',
        'recommended_projects',
        'recommended_certifications',
      ]) {
        assert.ok(rows.includes(expected), `Missing table: ${expected}`);
      }
    });

    await test('GET /api/auth/me without cookie returns 401', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`);
      assert.equal(res.status, 401);
    });

    await test('GET /api/profile without cookie returns 401', async () => {
      const res = await fetch(`${baseUrl}/api/profile`);
      assert.equal(res.status, 401);
    });

    await test('POST /api/auth/signup validates bad input (400)', async () => {
      const res = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'A', email: 'bad', password: '123' }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.details.fullName);
      assert.ok(body.details.email);
      assert.ok(body.details.password);
    });

    await test('POST /api/auth/signup creates User A, hashes password, sets HttpOnly cookie', async () => {
      const res = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Ananya Tester',
          email: 'ananya.test@example.com',
          password: 'SecurePassword1!',
        }),
      });
      assert.equal(res.status, 201);
      const setCookies = res.headers.getSetCookie?.() || [];
      assert.ok(setCookies.some((c) => /HttpOnly/i.test(c)), 'Cookie must be HttpOnly');
      userACookie = extractCookie(res);
      assert.ok(userACookie.startsWith('arcc_session='));

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.user.email, 'ananya.test@example.com');
      assert.equal(body.user.password_hash, undefined);

      const stored = getDb()
        .prepare('SELECT password_hash FROM users WHERE email = ?')
        .get('ananya.test@example.com');
      assert.ok(stored.password_hash.startsWith('scrypt$'));
      assert.notEqual(stored.password_hash, 'SecurePassword1!');
    });

    await test('POST /api/auth/signup rejects duplicate email (409)', async () => {
      const res = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Duplicate',
          email: 'ANANYA.TEST@example.com',
          password: 'AnotherPassword1!',
        }),
      });
      assert.equal(res.status, 409);
    });

    await test('POST /api/auth/signup handles concurrent duplicate requests cleanly (201 + 409, no 500)', async () => {
      const payload = JSON.stringify({
        fullName: 'Concurrent Signup',
        email: 'concurrent.test@example.com',
        password: 'ConcurrentPassword1!',
      });
      const [r1, r2] = await Promise.all([
        fetch(`${baseUrl}/api/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }),
        fetch(`${baseUrl}/api/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }),
      ]);
      const statuses = [r1.status, r2.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [201, 409]);
    });

    await test('GET /api/auth/me returns authenticated User A', async () => {
      const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.user.email, 'ananya.test@example.com');
    });

    await test('PUT /api/profile updates User A profile and persists via GET /api/profile', async () => {
      const putRes = await fetch(`${baseUrl}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: userACookie,
        },
        body: JSON.stringify({
          headline: 'CS Senior · Backend Track',
          targetCareer: 'Java Developer',
          location: 'Bengaluru, India',
          skills: ['Core Java', 'Spring Boot', 'SQL'],
          github: 'https://github.com/ananya-test',
        }),
      });
      assert.equal(putRes.status, 200);
      const putBody = await putRes.json();
      assert.equal(putBody.profile.targetCareer, 'Java Developer');
      assert.deepEqual(putBody.profile.skills, ['Core Java', 'Spring Boot', 'SQL']);

      const getRes = await fetch(`${baseUrl}/api/profile`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(getRes.status, 200);
      const getBody = await getRes.json();
      assert.equal(getBody.profile.headline, 'CS Senior · Backend Track');
      assert.equal(getBody.profile.github, 'https://github.com/ananya-test');
    });

    await test('User data isolation: User B cannot see User A profile data', async () => {
      const signupB = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Rohan Isolated',
          email: 'rohan.test@example.com',
          password: 'RohanPassword1!',
        }),
      });
      assert.equal(signupB.status, 201);
      userBCookie = extractCookie(signupB);

      const resB = await fetch(`${baseUrl}/api/profile`, {
        headers: { Cookie: userBCookie },
      });
      const bodyB = await resB.json();
      assert.equal(bodyB.profile.email, 'rohan.test@example.com');
      assert.equal(bodyB.profile.targetCareer, '');
      assert.deepEqual(bodyB.profile.skills, []);
    });

    await test('POST /api/auth/login rejects wrong password (401)', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ananya.test@example.com',
          password: 'WrongPassword!',
        }),
      });
      assert.equal(res.status, 401);
    });

    await test('POST /api/auth/login succeeds with correct password', async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ananya.test@example.com',
          password: 'SecurePassword1!',
        }),
      });
      assert.equal(res.status, 200);
      const cookie = extractCookie(res);
      assert.ok(cookie.startsWith('arcc_session='));
      userACookie = cookie;
    });

    await test('POST /api/auth/logout clears session and invalidates /api/auth/me', async () => {
      const outRes = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: userACookie },
      });
      assert.equal(outRes.status, 200);

      const meRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(meRes.status, 401);
    });

    // Re-login User A for Phase 3 Resume & AI endpoint tests
    const relogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ananya.test@example.com',
        password: 'SecurePassword1!',
      }),
    });
    assert.equal(relogin.status, 200);
    userACookie = extractCookie(relogin);

    await test('Resume routes reject unauthenticated access (401)', async () => {
      assert.equal((await fetch(`${baseUrl}/api/resumes`)).status, 401);
      assert.equal(
        (await fetch(`${baseUrl}/api/resumes/ai/summary`, { method: 'POST' })).status,
        401
      );
    });

    let createdResumeId = null;

    await test('POST /api/resumes validates title and template (400)', async () => {
      const res = await fetch(`${baseUrl}/api/resumes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify({ title: '', template: 'invalid-template' }),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.details.title);
      assert.ok(body.details.template);
    });

    await test('POST /api/resumes creates a resume in SQLite (201)', async () => {
      const res = await fetch(`${baseUrl}/api/resumes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify({
          title: 'Java Backend Campus Resume',
          template: 'modern',
          data: {
            personal: { fullName: 'Ananya Tester', title: 'Java Developer' },
            summary: 'CS student focused on backend Java.',
            technicalSkills: ['Core Java', 'SQL'],
            projects: [
              {
                id: 'p1',
                name: 'Library System',
                tech: 'Java, JDBC, MySQL',
                description: 'Built search and issue tracking.',
              },
            ],
          },
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.resume.title, 'Java Backend Campus Resume');
      assert.equal(body.resume.template, 'modern');
      createdResumeId = body.resume.id;
      assert.equal(typeof createdResumeId, 'number');
    });

    await test('GET /api/resumes lists only User A resumes and isolates User B', async () => {
      const resA = await fetch(`${baseUrl}/api/resumes`, {
        headers: { Cookie: userACookie },
      });
      assert.equal(resA.status, 200);
      const bodyA = await resA.json();
      assert.equal(bodyA.resumes.length, 1);

      const resB = await fetch(`${baseUrl}/api/resumes`, {
        headers: { Cookie: userBCookie },
      });
      assert.equal(resB.status, 200);
      const bodyB = await resB.json();
      assert.equal(bodyB.resumes.length, 0);

      const crossGet = await fetch(`${baseUrl}/api/resumes/${createdResumeId}`, {
        headers: { Cookie: userBCookie },
      });
      assert.equal(crossGet.status, 404);
    });

    await test('PUT /api/resumes/:id updates resume title, template, and content', async () => {
      const res = await fetch(`${baseUrl}/api/resumes/${createdResumeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify({
          title: 'Java Backend — Updated',
          template: 'executive',
          data: {
            personal: { fullName: 'Ananya Tester', title: 'Junior Java Developer' },
            summary: 'Updated truthful summary.',
            technicalSkills: ['Core Java', 'SQL', 'Git'],
          },
        }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.resume.title, 'Java Backend — Updated');
      assert.equal(body.resume.template, 'executive');
      assert.equal(body.resume.summary, 'Updated truthful summary.');
    });

    await test('AI summary rejects empty input (400)', async () => {
      const res = await fetch(`${baseUrl}/api/resumes/ai/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 400);
    });

    await test('AI endpoints fail clearly with 503 when GEMINI_API_KEY is missing (no mock fallback)', async () => {
      const prevKey = config.geminiApiKey;
      config.geminiApiKey = '';
      setGeminiTestGenerator(null);
      try {
        const res = await fetch(`${baseUrl}/api/resumes/ai/summary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: userACookie },
          body: JSON.stringify({ targetRole: 'Java Developer', technicalSkills: ['Java'] }),
        });
        assert.equal(res.status, 503);
        const body = await res.json();
        assert.match(body.error, /GEMINI_API_KEY/i);
      } finally {
        config.geminiApiKey = prevKey;
      }
    });

    await test('AI summary, project, and experience endpoints return clean structured output', async () => {
      setGeminiTestGenerator(async (prompt) => {
        if (prompt.includes('"summary"')) {
          return { summary: 'CS student with Core Java and SQL skills seeking a Java Developer role.' };
        }
        if (prompt.includes('Project details')) {
          return {
            description: 'Built a library search and issue tracker using Java, JDBC, and MySQL.',
            bullets: ['Implemented book search and issue tracking.', 'Stored records in MySQL via JDBC.'],
          };
        }
        return {
          description: 'Supported REST endpoint validation and SQL query clean-up.',
          bullets: ['Validated REST endpoints during internship.', 'Cleaned up SQL lookup queries.'],
        };
      });
      try {
        const sumRes = await fetch(`${baseUrl}/api/resumes/ai/summary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: userACookie },
          body: JSON.stringify({ targetRole: 'Java Developer', technicalSkills: ['Core Java', 'SQL'] }),
        });
        assert.equal(sumRes.status, 200);
        const sumBody = await sumRes.json();
        assert.ok(sumBody.summary.includes('Core Java'));

        const projRes = await fetch(`${baseUrl}/api/resumes/ai/project-description`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: userACookie },
          body: JSON.stringify({
            name: 'Library System',
            tech: 'Java, JDBC, MySQL',
            currentDescription: 'Built search and issue tracking.',
          }),
        });
        assert.equal(projRes.status, 200);
        const projBody = await projRes.json();
        assert.equal(projBody.bullets.length, 2);

        const expRes = await fetch(`${baseUrl}/api/resumes/ai/experience-bullets`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: userACookie },
          body: JSON.stringify({
            role: 'Backend Intern',
            company: 'PixelCraft',
            currentDescription: 'Tested REST endpoints and cleaned SQL queries.',
          }),
        });
        assert.equal(expRes.status, 200);
        const expBody = await expRes.json();
        assert.equal(expBody.bullets.length, 2);
      } finally {
        setGeminiTestGenerator(null);
      }
    });

    await test('DELETE /api/resumes/:id blocks User B (404) and allows User A (200)', async () => {
      const crossDel = await fetch(`${baseUrl}/api/resumes/${createdResumeId}`, {
        method: 'DELETE',
        headers: { Cookie: userBCookie },
      });
      assert.equal(crossDel.status, 404);

      const delRes = await fetch(`${baseUrl}/api/resumes/${createdResumeId}`, {
        method: 'DELETE',
        headers: { Cookie: userACookie },
      });
      assert.equal(delRes.status, 200);

      const afterRes = await fetch(`${baseUrl}/api/resumes`, {
        headers: { Cookie: userACookie },
      });
      const afterBody = await afterRes.json();
      assert.equal(afterBody.resumes.length, 0);
    });

    await test('Fresh user gets completely empty/zero dashboard, lists, and no demo data', async () => {
      const signupFresh = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Fresh User',
          email: 'fresh.user@example.com',
          password: 'FreshPassword1!',
        }),
      });
      assert.equal(signupFresh.status, 201);
      const freshCookie = extractCookie(signupFresh);

      const dashRes = await fetch(`${baseUrl}/api/dashboard/summary`, {
        headers: { Cookie: freshCookie },
      });
      assert.equal(dashRes.status, 200);
      const { summary } = await dashRes.json();
      assert.equal(summary.stats.resumeCount, 0);
      assert.equal(summary.stats.latestResumeScore, null);
      assert.equal(summary.stats.skillsCount, 0);
      assert.equal(summary.stats.applicationsCount, 0);
      assert.equal(summary.stats.projectsCount, 0);
      assert.equal(summary.roadmap, null);
      assert.deepEqual(summary.jobMatches, []);
      assert.deepEqual(summary.recommendations, []);
      assert.deepEqual(summary.recentActivity, []);

      assert.equal((await (await fetch(`${baseUrl}/api/resumes`, { headers: { Cookie: freshCookie } })).json()).resumes.length, 0);
      assert.equal((await (await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: freshCookie } })).json()).projects.length, 0);
      assert.equal((await (await fetch(`${baseUrl}/api/applications`, { headers: { Cookie: freshCookie } })).json()).applications.length, 0);
      assert.equal((await (await fetch(`${baseUrl}/api/roadmaps`, { headers: { Cookie: freshCookie } })).json()).roadmaps.length, 0);
      assert.equal((await (await fetch(`${baseUrl}/api/analyses`, { headers: { Cookie: freshCookie } })).json()).analyses.length, 0);
    });

    await test('Projects & Job Applications CRUD persist and isolate per user', async () => {
      const projCreate = await fetch(`${baseUrl}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify({
          title: 'My Real API Project',
          category: 'Backend',
          technologies: ['Node.js', 'SQLite'],
        }),
      });
      assert.equal(projCreate.status, 201);
      const projId = (await projCreate.json()).project.id;

      const appCreate = await fetch(`${baseUrl}/api/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify({
          company: 'Real Corp',
          role: 'Junior Engineer',
          status: 'Interview',
        }),
      });
      assert.equal(appCreate.status, 201);
      const appId = (await appCreate.json()).application.id;

      // Dashboard reflects real counts for User A
      const dashA = (await (await fetch(`${baseUrl}/api/dashboard/summary`, { headers: { Cookie: userACookie } })).json()).summary;
      assert.equal(dashA.stats.projectsCount, 1);
      assert.equal(dashA.stats.applicationsCount, 1);
      assert.equal(dashA.stats.interviewsCount, 1);
      assert.equal(dashA.applicationCounts.Interview, 1);

      // User B sees 0 projects and 0 applications and cannot delete User A records
      assert.equal((await (await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: userBCookie } })).json()).projects.length, 0);
      assert.equal((await (await fetch(`${baseUrl}/api/applications`, { headers: { Cookie: userBCookie } })).json()).applications.length, 0);
      assert.equal((await fetch(`${baseUrl}/api/projects/${projId}`, { method: 'DELETE', headers: { Cookie: userBCookie } })).status, 404);
      assert.equal((await fetch(`${baseUrl}/api/applications/${appId}`, { method: 'DELETE', headers: { Cookie: userBCookie } })).status, 404);
    });

    // =========================================================================
    // Resume Upload & AI Analysis Tests (PDF, DOCX, Scanned, Invalid, Oversized)
    // =========================================================================
    function createSimplePdfBuffer(textLines) {
      const escapePdf = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      const streamLines = textLines.length
        ? ['BT', '/F1 12 Tf', '50 750 Td', '16 TL', ...textLines.map((l) => `(${escapePdf(l)}) Tj T*`), 'ET']
        : [];
      const stream = streamLines.join('\n');
      const objs = [
        '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
        '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
        '3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj',
        '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
        `5 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`,
      ];
      let pdf = '%PDF-1.4\n';
      const offsets = [0];
      for (const obj of objs) {
        offsets.push(Buffer.byteLength(pdf, 'utf8'));
        pdf += obj + '\n';
      }
      const xrefOffset = Buffer.byteLength(pdf, 'utf8');
      pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
      for (let i = 1; i <= objs.length; i += 1) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
      }
      pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
      return Buffer.from(pdf, 'utf8');
    }

    function crc32(buf) {
      let crc = 0xffffffff;
      for (let i = 0; i < buf.length; i += 1) {
        crc ^= buf[i];
        for (let j = 0; j < 8; j += 1) {
          crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
        }
      }
      return (crc ^ 0xffffffff) >>> 0;
    }

    function createSimpleZipBuffer(entries) {
      const localParts = [];
      const centralParts = [];
      let offset = 0;
      for (const { name, content } of entries) {
        const nameBuf = Buffer.from(name, 'utf8');
        const dataBuf = Buffer.from(content, 'utf8');
        const crc = crc32(dataBuf);

        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4);
        localHeader.writeUInt16LE(0, 6);
        localHeader.writeUInt16LE(0, 8);
        localHeader.writeUInt16LE(0, 10);
        localHeader.writeUInt16LE(0, 12);
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(dataBuf.length, 18);
        localHeader.writeUInt32LE(dataBuf.length, 22);
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28);
        localParts.push(localHeader, nameBuf, dataBuf);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(20, 4);
        centralHeader.writeUInt16LE(20, 6);
        centralHeader.writeUInt16LE(0, 8);
        centralHeader.writeUInt16LE(0, 10);
        centralHeader.writeUInt16LE(0, 12);
        centralHeader.writeUInt16LE(0, 14);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(dataBuf.length, 20);
        centralHeader.writeUInt32LE(dataBuf.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30);
        centralHeader.writeUInt16LE(0, 32);
        centralHeader.writeUInt16LE(0, 34);
        centralHeader.writeUInt16LE(0, 36);
        centralHeader.writeUInt32LE(0, 38);
        centralHeader.writeUInt32LE(offset, 42);
        centralParts.push(centralHeader, nameBuf);

        offset += localHeader.length + nameBuf.length + dataBuf.length;
      }
      const centralDir = Buffer.concat(centralParts);
      const endRecord = Buffer.alloc(22);
      endRecord.writeUInt32LE(0x06054b50, 0);
      endRecord.writeUInt16LE(0, 4);
      endRecord.writeUInt16LE(0, 6);
      endRecord.writeUInt16LE(entries.length, 8);
      endRecord.writeUInt16LE(entries.length, 10);
      endRecord.writeUInt32LE(centralDir.length, 12);
      endRecord.writeUInt32LE(offset, 16);
      endRecord.writeUInt16LE(0, 20);
      return Buffer.concat([...localParts, centralDir, endRecord]);
    }

    function createSimpleDocxBuffer(paragraphs) {
      const escapeXml = (s) =>
        s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      const bodyXml = paragraphs
        .map((p) => `<w:p><w:r><w:t>${escapeXml(p)}</w:t></w:r></w:p>`)
        .join('');
      return createSimpleZipBuffer([
        {
          name: '[Content_Types].xml',
          content:
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
            '<Default Extension="xml" ContentType="application/xml"/>' +
            '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
            '</Types>',
        },
        {
          name: '_rels/.rels',
          content:
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
            '</Relationships>',
        },
        {
          name: 'word/document.xml',
          content:
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
            `<w:body>${bodyXml}</w:body></w:document>`,
        },
      ]);
    }

    await test('POST /api/analyses/upload rejects unauthenticated request (401)', async () => {
      const form = new FormData();
      form.append('resume', new Blob([createSimplePdfBuffer(['Hello world resume test content line'])], { type: 'application/pdf' }), 'test.pdf');
      const res = await fetch(`${baseUrl}/api/analyses/upload`, { method: 'POST', body: form });
      assert.equal(res.status, 401);
    });

    await test('POST /api/analyses/upload rejects invalid file type (.txt) with 400', async () => {
      const form = new FormData();
      form.append('resume', new Blob(['plain text not a resume pdf'], { type: 'text/plain' }), 'notes.txt');
      const res = await fetch(`${baseUrl}/api/analyses/upload`, {
        method: 'POST',
        headers: { Cookie: userACookie },
        body: form,
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.match(body.error, /Unsupported file type/i);
    });

    await test('POST /api/analyses/upload rejects spoofed PDF (wrong magic bytes) with 400', async () => {
      const form = new FormData();
      form.append('resume', new Blob(['not really a pdf file'], { type: 'application/pdf' }), 'fake.pdf');
      const res = await fetch(`${baseUrl}/api/analyses/upload`, {
        method: 'POST',
        headers: { Cookie: userACookie },
        body: form,
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.match(body.error, /valid PDF/i);
    });

    await test('POST /api/analyses/upload rejects oversized file (> 5 MB) with 413', async () => {
      const big = Buffer.alloc(5 * 1024 * 1024 + 1024, 0x41);
      big.write('%PDF-1.4\n', 0, 'utf8');
      const form = new FormData();
      form.append('resume', new Blob([big], { type: 'application/pdf' }), 'huge.pdf');
      const res = await fetch(`${baseUrl}/api/analyses/upload`, {
        method: 'POST',
        headers: { Cookie: userACookie },
        body: form,
      });
      assert.equal(res.status, 413);
      const body = await res.json();
      assert.match(body.error, /5 MB/i);
    });

    await test('POST /api/analyses/upload explains scanned/image-only PDF (422)', async () => {
      const emptyPdf = createSimplePdfBuffer([]);
      const form = new FormData();
      form.append('resume', new Blob([emptyPdf], { type: 'application/pdf' }), 'scanned.pdf');
      const res = await fetch(`${baseUrl}/api/analyses/upload`, {
        method: 'POST',
        headers: { Cookie: userACookie },
        body: form,
      });
      assert.equal(res.status, 422);
      const body = await res.json();
      assert.match(body.error, /scanned/i);
    });

    await test('POST /api/analyses/upload returns 503 when GEMINI_API_KEY is missing (no mock fallback)', async () => {
      const prevKey = config.geminiApiKey;
      config.geminiApiKey = '';
      setGeminiTestGenerator(null);
      try {
        const pdf = createSimplePdfBuffer([
          'Rohan Verma - Backend Engineer',
          'Skills: Java, Spring Boot, SQL, Git, Docker',
          'Education: B.Tech Computer Science 2022 - 2026',
          'Project: Built REST API for student attendance tracking with MySQL',
        ]);
        const form = new FormData();
        form.append('resume', new Blob([pdf], { type: 'application/pdf' }), 'rohan.pdf');
        const res = await fetch(`${baseUrl}/api/analyses/upload`, {
          method: 'POST',
          headers: { Cookie: userACookie },
          body: form,
        });
        assert.equal(res.status, 503);
        const body = await res.json();
        assert.match(body.error, /GEMINI_API_KEY/i);
      } finally {
        config.geminiApiKey = prevKey;
      }
    });

    let pdfAnalysisId = null;

    await test('Upload valid PDF & DOCX analyzes actual content, persists, cleans temp files, and isolates users', async () => {
      const seenPrompts = [];
      setGeminiTestGenerator(async (prompt) => {
        seenPrompts.push(prompt);
        const isJava = prompt.includes('Spring Boot');
        return {
          summaryVerdict: isJava ? 'Grounded Java backend evaluation.' : 'Grounded UI design evaluation.',
          atsEstimate: isJava ? 84 : 76,
          atsFeedback: 'Estimated based on clear standard headings.',
          scores: {
            skills: isJava ? 82 : 74,
            education: 85,
            experienceProjects: isJava ? 78 : 70,
            formatting: 80,
          },
          skillsAnalysis: {
            detected: isJava ? ['Java', 'Spring Boot', 'MySQL'] : ['Figma', 'UI Design', 'CSS'],
            summary: 'Extracted strictly from uploaded text.',
            strengths: 'Clear listed tools.',
            gaps: 'Add concrete context where relevant.',
          },
          educationEvaluation: { feedback: 'Degree clearly listed.', highlights: ['University present'] },
          experienceProjectEvaluation: { feedback: 'Project listed.', highlights: ['Add outcomes'] },
          strengths: [isJava ? 'Strong Java stack' : 'Strong design focus'],
          weaknesses: ['Could clarify project scope'],
          formattingFeedback: { feedback: 'Readable layout.', checklist: ['Keep consistent dates'] },
          missingKeywords: [isJava ? 'JUnit' : 'Accessibility'],
          recommendations: [{ priority: 'High', area: 'Projects', action: 'Clarify project impact', reason: 'Improves clarity' }],
          suggestedRewrites: [{ section: 'Projects', original: 'Built app', suggested: 'Built and tested app', rationale: 'Stronger action verb' }],
        };
      });

      try {
        // 1. Valid PDF
        const pdfBuf = createSimplePdfBuffer([
          'Aarav Mehta - Java Backend Developer',
          'Skills: Java, Spring Boot, SQL, MySQL, REST APIs',
          'Education: B.Tech Computer Science, 2022 - 2026',
          'Projects: Built a REST API inventory service using Spring Boot and MySQL.',
        ]);
        const pdfForm = new FormData();
        pdfForm.append('resume', new Blob([pdfBuf], { type: 'application/pdf' }), 'arbitrary-name-1.pdf');
        const pdfRes = await fetch(`${baseUrl}/api/analyses/upload`, {
          method: 'POST',
          headers: { Cookie: userACookie },
          body: pdfForm,
        });
        assert.equal(pdfRes.status, 201);
        const pdfBody = await pdfRes.json();
        pdfAnalysisId = pdfBody.analysis.id;
        assert.equal(pdfBody.analysis.sourceType, 'upload');
        assert.equal(pdfBody.analysis.meta.fileType, 'pdf');
        assert.deepEqual(pdfBody.analysis.skillsAnalysis.detected, ['Java', 'Spring Boot', 'MySQL']);
        assert.equal(pdfBody.analysis.overallScore, Math.round(82 * 0.2 + 85 * 0.15 + 78 * 0.3 + 80 * 0.15 + 84 * 0.2));

        // 2. Valid DOCX
        const docxBuf = createSimpleDocxBuffer([
          'Kavya Rao — Product & UI Designer',
          'Skills: Figma, Wireframing, UI Design, CSS, Prototyping',
          'Education: B.Des Visual Communication, 2021 - 2025',
          'Projects: Redesigned a student event registration portal prototype in Figma.',
        ]);
        const docxForm = new FormData();
        docxForm.append(
          'resume',
          new Blob([docxBuf], {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          }),
          'totally-different-filename.docx'
        );
        const docxRes = await fetch(`${baseUrl}/api/analyses/upload`, {
          method: 'POST',
          headers: { Cookie: userACookie },
          body: docxForm,
        });
        assert.equal(docxRes.status, 201);
        const docxBody = await docxRes.json();
        assert.equal(docxBody.analysis.meta.fileType, 'docx');
        assert.deepEqual(docxBody.analysis.skillsAnalysis.detected, ['Figma', 'UI Design', 'CSS']);
        assert.notEqual(docxBody.analysis.overallScore, pdfBody.analysis.overallScore);

        // Verify filenames were NOT passed in prompt to Gemini
        assert.ok(!seenPrompts[0].includes('arbitrary-name-1.pdf'));
        assert.ok(!seenPrompts[1].includes('totally-different-filename.docx'));

        // Verify isolated test temp directory is clean (no leaked uploaded files)
        if (fs.existsSync(config.tempUploadDir)) {
          assert.equal(
            fs.readdirSync(config.tempUploadDir).length,
            0,
            'Temp upload files must be cleaned up'
          );
        }

        // Cross-user isolation checks
        const listB = await (await fetch(`${baseUrl}/api/analyses`, { headers: { Cookie: userBCookie } })).json();
        assert.equal(listB.analyses.length, 0);
        assert.equal((await fetch(`${baseUrl}/api/analyses/${pdfAnalysisId}`, { headers: { Cookie: userBCookie } })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/analyses/${pdfAnalysisId}`, { method: 'DELETE', headers: { Cookie: userBCookie } })).status, 404);

        // Owner can delete their analysis
        assert.equal((await fetch(`${baseUrl}/api/analyses/${pdfAnalysisId}`, { method: 'DELETE', headers: { Cookie: userACookie } })).status, 200);
      } finally {
        setGeminiTestGenerator(null);
      }
    });

    // =========================================================================
    // Central Resume Library & Shared Resume Context (End-to-End Workflow)
    // =========================================================================
    await test('Central Resume Library: empty state, upload v1 PDF, active context across all 7 features, v2 versioning, isolation, delete', async () => {
      // 1. Fresh account for clean library workflow
      const freshLibSignup = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Library Tester',
          email: 'lib.tester@example.com',
          password: 'LibPassword1!',
        }),
      });
      assert.equal(freshLibSignup.status, 201);
      const libCookie = extractCookie(freshLibSignup);

      // 2. Empty library + activeResume null + active analysis returns 422
      const emptyLib = await (await fetch(`${baseUrl}/api/library`, { headers: { Cookie: libCookie } })).json();
      assert.equal(emptyLib.resumes.length, 0);
      assert.equal(emptyLib.activeResume, null);

      const noActiveAnalyze = await fetch(`${baseUrl}/api/analyses/active`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: libCookie },
        body: JSON.stringify({}),
      });
      assert.equal(noActiveAnalyze.status, 422);

      // 3. Upload v1 PDF -> auto-active, persisted privately on disk, temp clean
      const v1Pdf = createSimplePdfBuffer([
        'Meera Nair - Java Backend Engineer',
        'Skills: Java, Spring Boot, SQL, MySQL, Git',
        'Education: B.Tech Computer Science, 2022 - 2026',
        'Project: Order Tracker REST API built with Spring Boot and MySQL.',
      ]);
      const v1Form = new FormData();
      v1Form.append('resume', new Blob([v1Pdf], { type: 'application/pdf' }), 'meera_cv_2026.pdf');
      v1Form.append('title', 'Meera Java CV');
      v1Form.append('setActive', 'true');

      const v1Res = await fetch(`${baseUrl}/api/library/upload`, {
        method: 'POST',
        headers: { Cookie: libCookie },
        body: v1Form,
      });
      assert.equal(v1Res.status, 201);
      const v1Body = await v1Res.json();
      const v1Id = v1Body.resume.id;
      assert.equal(v1Body.resume.isActive, true);
      assert.equal(v1Body.resume.version, 1);
      assert.equal(v1Body.resume.fileType, 'pdf');
      assert.equal(v1Body.resume.storedFilename, undefined, 'Must never expose stored filename');

      const v1StoredRow = getDb().prepare('SELECT stored_filename FROM resumes WHERE id = ?').get(v1Id);
      assert.ok(v1StoredRow?.stored_filename);
      const userIdRow = getDb().prepare('SELECT user_id FROM resumes WHERE id = ?').get(v1Id);
      const v1DiskPath = path.join(config.resumeStorageDir, `user-${userIdRow.user_id}`, v1StoredRow.stored_filename);
      assert.ok(fs.existsSync(v1DiskPath), 'Private resume file must persist on disk');

      // Isolated test temp upload dir must be clean
      if (fs.existsSync(config.tempUploadDir)) {
        assert.equal(
          fs.readdirSync(config.tempUploadDir).length,
          0,
          'Temp upload files must be cleaned up'
        );
      }

      // 4. Preview & rename
      const prevBody = await (await fetch(`${baseUrl}/api/library/${v1Id}/preview`, { headers: { Cookie: libCookie } })).json();
      assert.ok(prevBody.resume.previewText.includes('Order Tracker REST API'));

      const renRes = await fetch(`${baseUrl}/api/library/${v1Id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: libCookie },
        body: JSON.stringify({ title: 'Meera Backend CV' }),
      });
      assert.equal(renRes.status, 200);
      assert.equal((await renRes.json()).resume.title, 'Meera Backend CV');

      // 5. Connect deterministic Gemini test double capturing actual prompt text
      const promptsSeen = [];
      setGeminiTestGenerator(async (prompt) => {
        promptsSeen.push(prompt);
        const isV2 = prompt.includes('React') && prompt.includes('TypeScript');
        if (prompt.includes('"atsEstimate"')) {
          return {
            summaryVerdict: isV2 ? 'Frontend v2 evaluation' : 'Java v1 evaluation',
            atsEstimate: isV2 ? 88 : 79,
            atsFeedback: 'Clear headings',
            scores: { skills: isV2 ? 90 : 80, education: 85, experienceProjects: 80, formatting: 82 },
            skillsAnalysis: {
              detected: isV2 ? ['React', 'TypeScript'] : ['Java', 'Spring Boot'],
              summary: 'Grounded',
              strengths: 'Strong',
              gaps: 'None major',
            },
            educationEvaluation: { feedback: 'Listed', highlights: ['B.Tech'] },
            experienceProjectEvaluation: { feedback: 'Listed', highlights: ['Project'] },
            strengths: ['Clear structure'],
            weaknesses: ['Add metrics'],
            formattingFeedback: { feedback: 'Clean', checklist: ['Consistent dates'] },
            missingKeywords: [],
            recommendations: [],
            suggestedRewrites: [],
          };
        }
        if (prompt.includes('"skillsMatch"')) {
          return {
            summary: isV2 ? 'Matches React JD' : 'Matches Java JD',
            scores: { skillsMatch: isV2 ? 90 : 75, educationMatch: 85, experienceMatch: 70, projectRelevance: 80, keywordMatch: 75 },
            matchedSkills: isV2 ? ['React', 'TypeScript'] : ['Java', 'Spring Boot'],
            partialSkills: [{ skill: 'SQL', note: 'Basic mention' }],
            missingSkills: ['Docker'],
            missingQualifications: [],
            suggestedCertifications: [],
            recommendedProjects: ['Build a containerized service'],
            improvementSuggestions: ['Highlight testing'],
          };
        }
        if (prompt.includes('"readinessEstimate"')) {
          return {
            summary: isV2 ? 'Gap for Frontend v2' : 'Gap for Java v1',
            readinessEstimate: isV2 ? 82 : 70,
            currentSkills: [{ name: isV2 ? 'React' : 'Java', evidence: 'Resume', level: 80 }],
            comparisonChart: [{ skill: isV2 ? 'React' : 'Java', current: 80, required: 90 }],
            missingSkills: ['Kubernetes'],
            recommendations: [{ title: 'Learn Docker', category: 'Missing Skill', priority: 'High', why: 'Deployment', duration: '2 weeks', resources: ['Docker Docs'] }],
          };
        }
        if (prompt.includes('"phases"')) {
          return {
            phases: [
              { id: 'phase-1', phase: 'Phase 1', title: 'Core Foundations', duration: '2 weeks', status: 'completed', progress: 100, topics: ['Java'], projects: ['CLI'], resources: [{ title: 'Docs', type: 'Docs' }] },
              { id: 'phase-2', phase: 'Phase 2', title: 'Spring Testing', duration: '2 weeks', status: 'upcoming', progress: 0, topics: ['JUnit'], projects: ['API Tests'], resources: [] },
            ],
          };
        }
        if (prompt.includes('"questions"')) {
          return {
            questions: [
              { question: 'Explain your Order Tracker API design.', category: 'Technical', groundedIn: 'Order Tracker REST API', hint: 'Discuss endpoints' },
              { question: 'How did you structure MySQL tables?', category: 'Technical', groundedIn: 'MySQL', hint: 'Normalization' },
            ],
          };
        }
        if (prompt.includes('"suggestedAnswer"')) {
          return {
            scores: { relevance: 85, technical: 80, communication: 88 },
            strengths: ['Clear explanation'],
            improvements: ['Mention validation'],
            suggestedAnswer: 'I structured the Order Tracker REST API with clean layered routes.',
          };
        }
        if (prompt.includes('"alignedRoles"')) {
          return {
            summary: 'Aligned with backend and full-stack tracks.',
            alignedRoles: [{ roleTitle: 'Backend Engineer', alignmentLevel: 'Strong Fit', matchedSkills: ['Java'], skillsToCheck: ['Docker'], companyTypes: ['SaaS'], prepTopics: ['REST'] }],
            researchChecklist: ['Check tech stack on engineering blog'],
          };
        }
        return {
          headline: 'Backend Developer',
          skills: ['Java', 'Spring Boot'],
          projects: [{ title: 'Order Tracker REST API', category: 'Backend', description: 'Built with Spring Boot and MySQL.', technologies: ['Java', 'Spring Boot', 'MySQL'] }],
        };
      });

      try {
        // 6. Analyze Active Resume (v1) WITHOUT re-upload
        const anaV1Res = await fetch(`${baseUrl}/api/analyses/active`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({}),
        });
        assert.equal(anaV1Res.status, 201);
        const anaV1 = (await anaV1Res.json()).analysis;
        assert.equal(anaV1.resumeId, v1Id);
        assert.equal(anaV1.resumeVersion, 1);
        assert.equal(anaV1.resumeTitleSnapshot, 'Meera Backend CV');

        // 7. Job Matcher using Active Resume (v1)
        const matchV1Res = await fetch(`${baseUrl}/api/features/job-match`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({
            jobRole: 'Java Developer',
            companyName: 'Acme Corp',
            jobDescription: 'Looking for a Java Developer experienced with Spring Boot, SQL, REST APIs, and Docker.',
          }),
        });
        assert.equal(matchV1Res.status, 201);
        const matchV1 = (await matchV1Res.json()).match;
        assert.equal(matchV1.resumeId, v1Id);
        assert.equal(matchV1.resumeVersion, 1);
        assert.equal(matchV1.resumeTitle, 'Meera Backend CV');
        assert.deepEqual(matchV1.matchedSkills, ['Java', 'Spring Boot']);

        // 8. Career Gap, Roadmap, Mock Interview, Portfolio Context, Company Research all use v1
        const gapRes = await fetch(`${baseUrl}/api/features/career-gap`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({ targetRole: 'Java Backend Engineer' }),
        });
        assert.equal(gapRes.status, 200);
        assert.equal((await gapRes.json()).usedResume.version, 1);

        const rmRes = await fetch(`${baseUrl}/api/features/career-roadmap`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({ targetRole: 'Java Backend Engineer' }),
        });
        assert.equal(rmRes.status, 201);
        const rm = (await rmRes.json()).roadmap;
        const rmPatch = await fetch(`${baseUrl}/api/features/roadmaps/${rm.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({
            phases: rm.phases.map((p) => ({ ...p, status: 'completed', progress: 100 })),
          }),
        });
        assert.equal(rmPatch.status, 200);
        assert.equal((await rmPatch.json()).roadmap.overallProgress, 100);

        const qRes = await fetch(`${baseUrl}/api/features/mock-interview/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({ targetRole: 'Java Developer', count: 2 }),
        });
        assert.equal(qRes.status, 200);
        assert.equal((await qRes.json()).questions.length, 2);

        const evalRes = await fetch(`${baseUrl}/api/features/mock-interview/evaluate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({
            question: 'Explain your Order Tracker API design.',
            userAnswer: 'I designed REST endpoints in Spring Boot backed by MySQL tables.',
          }),
        });
        assert.equal(evalRes.status, 200);

        const pfRes = await fetch(`${baseUrl}/api/features/portfolio-context`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({}),
        });
        assert.equal(pfRes.status, 200);
        assert.equal((await pfRes.json()).context.projects[0].title, 'Order Tracker REST API');

        const crRes = await fetch(`${baseUrl}/api/features/company-research`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({}),
        });
        assert.equal(crRes.status, 200);
        assert.equal((await crRes.json()).research.alignedRoles[0].roleTitle, 'Backend Engineer');

        // 9. Upload v2 DOCX as a NEW version -> v2 becomes active, v1 preserved
        const v2Docx = createSimpleDocxBuffer([
          'Meera Nair - Frontend Engineer',
          'Skills: React, TypeScript, Tailwind CSS, Vite, Git',
          'Education: B.Tech Computer Science, 2022 - 2026',
          'Project: Career Dashboard built with React and TypeScript.',
        ]);
        const v2Form = new FormData();
        v2Form.append(
          'resume',
          new Blob([v2Docx], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
          'meera_frontend_v2.docx'
        );
        v2Form.append('setActive', 'true');

        const v2Res = await fetch(`${baseUrl}/api/library/${v1Id}/version`, {
          method: 'POST',
          headers: { Cookie: libCookie },
          body: v2Form,
        });
        assert.equal(v2Res.status, 201);
        const v2Resume = (await v2Res.json()).resume;
        assert.equal(v2Resume.version, 2);
        assert.equal(v2Resume.parentResumeId, v1Id);
        assert.equal(v2Resume.isActive, true);

        // 10. New AI requests now automatically use v2 while historical reports STILL show v1!
        const anaV2 = (await (await fetch(`${baseUrl}/api/analyses/active`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({}),
        })).json()).analysis;
        assert.equal(anaV2.resumeVersion, 2);
        assert.deepEqual(anaV2.skillsAnalysis.detected, ['React', 'TypeScript']);

        const matchV2 = (await (await fetch(`${baseUrl}/api/features/job-match`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: libCookie },
          body: JSON.stringify({
            jobRole: 'Frontend Engineer',
            jobDescription: 'Seeking a Frontend Engineer skilled in React, TypeScript, and modern CSS.',
          }),
        })).json()).match;
        assert.equal(matchV2.resumeVersion, 2);
        assert.deepEqual(matchV2.matchedSkills, ['React', 'TypeScript']);

        const allAnalyses = (await (await fetch(`${baseUrl}/api/analyses`, { headers: { Cookie: libCookie } })).json()).analyses;
        const oldAna = allAnalyses.find((a) => a.id === anaV1.id);
        assert.equal(oldAna.resumeVersion, 1);
        assert.equal(oldAna.resumeTitleSnapshot, 'Meera Backend CV');

        const allMatches = (await (await fetch(`${baseUrl}/api/features/job-matches`, { headers: { Cookie: libCookie } })).json()).matches;
        const oldMatch = allMatches.find((m) => m.id === matchV1.id);
        assert.equal(oldMatch.resumeVersion, 1);
        assert.equal(oldMatch.resumeTitle, 'Meera Backend CV');

        // 11. Cross-user isolation: User B gets 404 on every endpoint targeting User A's resumes/reports
        assert.equal((await fetch(`${baseUrl}/api/library/${v1Id}/preview`, { headers: { Cookie: userBCookie } })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/library/${v1Id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: userBCookie },
          body: JSON.stringify({ title: 'Hacked' }),
        })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/library/${v1Id}/activate`, { method: 'POST', headers: { Cookie: userBCookie } })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/library/${v1Id}`, { method: 'DELETE', headers: { Cookie: userBCookie } })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/features/job-matches/${matchV1.id}`, { method: 'DELETE', headers: { Cookie: userBCookie } })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/analyses/active`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: userBCookie },
          body: JSON.stringify({ resumeId: v1Id }),
        })).status, 404);
        assert.equal((await fetch(`${baseUrl}/api/features/job-match`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: userBCookie },
          body: JSON.stringify({ resumeId: v1Id, jobDescription: 'Valid length job description text for testing isolation.' }),
        })).status, 404);

        // 12. Delete v1 -> disk file removed, historical v1 report preserved with snapshot!
        const delV1 = await fetch(`${baseUrl}/api/library/${v1Id}`, { method: 'DELETE', headers: { Cookie: libCookie } });
        assert.equal(delV1.status, 200);
        assert.equal(fs.existsSync(v1DiskPath), false, 'Deleted resume file must be removed from disk');

        const afterDelAnalyses = (await (await fetch(`${baseUrl}/api/analyses`, { headers: { Cookie: libCookie } })).json()).analyses;
        const stillThereV1 = afterDelAnalyses.find((a) => a.id === anaV1.id);
        assert.ok(stillThereV1, 'Historical v1 analysis must remain after deleting v1');
        assert.equal(stillThereV1.resumeVersion, 1);
        assert.equal(stillThereV1.resumeTitleSnapshot, 'Meera Backend CV');

        const afterDelMatches = (await (await fetch(`${baseUrl}/api/features/job-matches`, { headers: { Cookie: libCookie } })).json()).matches;
        const stillMatchV1 = afterDelMatches.find((m) => m.id === matchV1.id);
        assert.ok(stillMatchV1, 'Historical v1 job match must remain after deleting v1');
        assert.equal(stillMatchV1.resumeVersion, 1);
      } finally {
        setGeminiTestGenerator(null);
      }
    });

    // =========================================================================
    // Career Gap Analysis — Recommended Projects & Certifications Extension
    // =========================================================================
    await test('Career Gap Recommended Projects & Certifications: personalization, status persistence, URL sanitization, isolation', async () => {
      // Fresh user with NO active resume gets 422
      const signupGap = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Gap Student',
          email: 'gap.student@example.com',
          password: 'GapPassword1!',
        }),
      });
      assert.equal(signupGap.status, 201);
      const gapCookie = extractCookie(signupGap);

      assert.equal(
        (await fetch(`${baseUrl}/api/features/career-gap/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ targetRole: 'Java Backend Developer' }),
        })).status,
        422
      );
      assert.equal(
        (await fetch(`${baseUrl}/api/features/career-gap/certifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ targetRole: 'Java Backend Developer' }),
        })).status,
        422
      );

      // Upload Active Resume v1
      const cvPdf = createSimplePdfBuffer([
        'Priya Sharma - Junior Java Developer',
        'Skills: Java, Spring Boot, SQL, MySQL, Git',
        'Education: B.Tech Computer Science, 2022 - 2026',
        'Project: Library Management API built with Spring Boot and MySQL.',
      ]);
      const form = new FormData();
      form.append('resume', new Blob([cvPdf], { type: 'application/pdf' }), 'priya_cv.pdf');
      form.append('title', 'Priya Java CV');
      form.append('setActive', 'true');
      const upRes = await fetch(`${baseUrl}/api/library/upload`, {
        method: 'POST',
        headers: { Cookie: gapCookie },
        body: form,
      });
      assert.equal(upRes.status, 201);
      const priyaResumeId = (await upRes.json()).resume.id;

      // Save an existing project in Portfolio Builder so we verify it is excluded from prompt context
      const existingProjRes = await fetch(`${baseUrl}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
        body: JSON.stringify({
          title: 'Campus Event Scheduler',
          category: 'Backend',
          technologies: ['Java', 'SQL'],
        }),
      });
      assert.equal(existingProjRes.status, 201);

      // Missing GEMINI_API_KEY fails clearly with 503 (no mock fallback)
      const prevKey = config.geminiApiKey;
      config.geminiApiKey = '';
      setGeminiTestGenerator(null);
      try {
        const missRes = await fetch(`${baseUrl}/api/features/career-gap/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ targetRole: 'Java Backend Developer' }),
        });
        assert.equal(missRes.status, 503);
      } finally {
        config.geminiApiKey = prevKey;
      }

      const capturedPrompts = {};
      setGeminiTestGenerator(async (prompt) => {
        if (prompt.includes('"readinessEstimate"')) {
          capturedPrompts.gap = prompt;
          return {
            summary: 'Solid Java base; Docker, Redis, and CI/CD are missing.',
            readinessEstimate: 68,
            currentSkills: [{ name: 'Java', evidence: 'Spring Boot API project', level: 80 }],
            comparisonChart: [{ skill: 'Docker', current: 10, required: 75 }],
            missingSkills: ['Docker', 'Redis', 'CI/CD'],
            recommendations: [{
              title: 'Containerize Spring Services',
              category: 'Missing Skill',
              priority: 'High',
              why: 'Required for modern backend deployments.',
              duration: '2 weeks',
              resources: ['Docker Official Docs'],
            }],
          };
        }
        if (prompt.includes('"skillsDeveloped"')) {
          capturedPrompts.projects = prompt;
          return {
            projects: [
              {
                title: 'Distributed Rate-Limited URL Shortener',
                description: 'Build a Spring Boot URL shortener with Redis caching and Docker Compose.',
                skillsDeveloped: ['Redis', 'Docker', 'CI/CD'],
                difficulty: 'Intermediate',
                estimatedTime: '2-3 weeks',
                relevance: 'Directly closes caching and containerization gaps for Java Backend Developer roles.',
                techStack: ['Java 17', 'Spring Boot', 'Redis', 'Docker'],
                milestones: [
                  'Design PostgreSQL/MySQL schema and REST endpoints',
                  'Add Redis cache-aside lookup and TTL eviction',
                  'Containerize app + Redis with Docker Compose',
                  'Add GitHub Actions CI workflow with JUnit tests',
                ],
              },
            ],
          };
        }
        if (prompt.includes('"credentialType"')) {
          capturedPrompts.certs = prompt;
          return {
            certifications: [
              {
                name: 'Oracle Certified Professional: Java SE 17 Developer',
                organization: 'Oracle',
                credentialType: 'Professional Certification',
                skillsCovered: ['Java 17', 'OOP', 'Concurrency'],
                difficulty: 'Intermediate',
                estimatedPrepTime: '6-8 weeks',
                relevance: 'Formal exam credential validating core Java mastery.',
                officialUrl: 'https://education.oracle.com/java-se-17-developer/pexam_1Z0-829',
              },
              {
                name: 'Docker & Containers Learning Path',
                organization: 'Docker',
                credentialType: 'Online Course',
                skillsCovered: ['Docker', 'CI/CD'],
                difficulty: 'Beginner',
                estimatedPrepTime: '2 weeks',
                relevance: 'Directly addresses containerization gap.',
                officialUrl: 'javascript:alert(1)', // MUST be stripped by backend sanitizer!
              },
            ],
          };
        }
        throw new Error('Unexpected prompt in Career Gap extension test');
      });

      try {
        // 1. Run Career Gap Analysis -> persists snapshot
        const gapRes = await fetch(`${baseUrl}/api/features/career-gap`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ targetRole: 'Java Backend Developer' }),
        });
        assert.equal(gapRes.status, 200);
        const gapBody = await gapRes.json();
        assert.ok(gapBody.gapAnalysisId);
        assert.equal(gapBody.usedResume.version, 1);
        assert.ok(capturedPrompts.gap.includes('Library Management API'));

        // 2. Generate Recommended Projects -> excludes existing portfolio project & includes missing skills
        const projGenRes = await fetch(`${baseUrl}/api/features/career-gap/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ gapAnalysisId: gapBody.gapAnalysisId }),
        });
        assert.equal(projGenRes.status, 201);
        const projGenBody = await projGenRes.json();
        assert.equal(projGenBody.projects.length, 1);
        const recProj = projGenBody.projects[0];
        assert.equal(recProj.status, 'Not Started');
        assert.equal(recProj.resumeVersion, 1);
        assert.equal(recProj.gapAnalysisId, gapBody.gapAnalysisId);
        assert.ok(capturedPrompts.projects.includes('Campus Event Scheduler'), 'Must pass existing portfolio project to avoid repeats');
        assert.ok(capturedPrompts.projects.includes('Redis'), 'Must pass identified missing skills');
        assert.ok(capturedPrompts.projects.includes('Library Management API'), 'Must ground in actual resume text');

        // 3. Invalid status -> 400; valid status transitions persist
        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/projects/${recProj.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
            body: JSON.stringify({ status: 'Unknown' }),
          })).status,
          400
        );

        const inProgRes = await fetch(`${baseUrl}/api/features/career-gap/projects/${recProj.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ status: 'In Progress' }),
        });
        assert.equal(inProgRes.status, 200);
        assert.equal((await inProgRes.json()).project.status, 'In Progress');

        const doneRes = await fetch(`${baseUrl}/api/features/career-gap/projects/${recProj.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ status: 'Completed' }),
        });
        assert.equal(doneRes.status, 200);
        assert.equal((await doneRes.json()).project.status, 'Completed');

        // 4. Generate Recommended Certifications -> distinguishes cert vs course & strips unsafe URL
        const certGenRes = await fetch(`${baseUrl}/api/features/career-gap/certifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: gapCookie },
          body: JSON.stringify({ gapAnalysisId: gapBody.gapAnalysisId }),
        });
        assert.equal(certGenRes.status, 201);
        const certGenBody = await certGenRes.json();
        assert.equal(certGenBody.certifications.length, 2);
        assert.ok(capturedPrompts.certs.includes('Docker'), 'Must ground certifications in missing skills');

        const oracleCert = certGenBody.certifications.find((c) => c.organization === 'Oracle');
        const dockerCourse = certGenBody.certifications.find((c) => c.organization === 'Docker');
        assert.equal(oracleCert.credentialType, 'Professional Certification');
        assert.equal(oracleCert.officialUrl, 'https://education.oracle.com/java-se-17-developer/pexam_1Z0-829');
        assert.equal(dockerCourse.credentialType, 'Online Course');
        assert.equal(dockerCourse.officialUrl, '', 'Unsafe javascript: URL must be stripped');

        // 5. GET /latest restores full gap analysis, projects (with Completed status), and certifications
        const latestRes = await fetch(`${baseUrl}/api/features/career-gap/latest`, {
          headers: { Cookie: gapCookie },
        });
        assert.equal(latestRes.status, 200);
        const latestBody = await latestRes.json();
        assert.equal(latestBody.gap.id, gapBody.gapAnalysisId);
        assert.equal(latestBody.projects.length, 1);
        assert.equal(latestBody.projects[0].status, 'Completed');
        assert.equal(latestBody.certifications.length, 2);

        // 6. Cross-user isolation checks
        const latestB = await (await fetch(`${baseUrl}/api/features/career-gap/latest`, { headers: { Cookie: userBCookie } })).json();
        assert.equal(latestB.gap, null);
        assert.equal(latestB.projects.length, 0);
        assert.equal(latestB.certifications.length, 0);

        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/projects/${recProj.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Cookie: userBCookie },
            body: JSON.stringify({ status: 'Not Started' }),
          })).status,
          404
        );
        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/projects/${recProj.id}`, {
            method: 'DELETE',
            headers: { Cookie: userBCookie },
          })).status,
          404
        );
        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/certifications/${oracleCert.id}`, {
            method: 'DELETE',
            headers: { Cookie: userBCookie },
          })).status,
          404
        );
        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/projects`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Cookie: userBCookie },
            body: JSON.stringify({ resumeId: priyaResumeId }),
          })).status,
          404
        );

        // 7. Owner delete works cleanly
        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/projects/${recProj.id}`, {
            method: 'DELETE',
            headers: { Cookie: gapCookie },
          })).status,
          200
        );
        assert.equal(
          (await fetch(`${baseUrl}/api/features/career-gap/certifications/${dockerCourse.id}`, {
            method: 'DELETE',
            headers: { Cookie: gapCookie },
          })).status,
          200
        );
      } finally {
        setGeminiTestGenerator(null);
      }
    });

    console.log(`\nALL ${passed} BACKEND API TESTS PASSED.`);
  } finally {
    await new Promise((resolve) => {
      server.closeAllConnections?.();
      server.close(() => resolve());
    });
    closeDb();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch (rmErr) {
      console.warn(`[Test Cleanup] Could not remove temp dir ${tmpDir}: ${rmErr.message}`);
    }
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});

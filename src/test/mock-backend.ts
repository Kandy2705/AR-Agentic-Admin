/**
 * In-memory fake of the Agentic AR API used by integration tests and screenshots.
 * Fictional data only — never shipped (tests are excluded from the build).
 */
import type {
  ChatbotStatus,
  AreaAssignment,
  Building,
  Campus,
  CampusEvent,
  Category,
  ChangeRequest,
  Chatbox,
  Entrance,
  ErrorLog,
  Feedback,
  Floor,
  History,
  NavigationLog,
  Question,
  Room,
  TopDestination,
  User,
} from '@/types/api';

/** Token of the demo Employee (sign in with an email containing "employee"). */
export const EMPLOYEE_TOKEN = 'mock-token-employee';

export interface MockState {
  admin: User;
  /** Support staff account with limited pages and assigned areas. */
  employee: User;
  areaAssignments: AreaAssignment[];
  navigationLogs: NavigationLog[];
  errorLogs: ErrorLog[];
  feedback: Feedback[];
  events: CampusEvent[];
  changeRequests: ChangeRequest[];
  users: User[];
  campuses: Omit<Campus, 'buildingCount'>[];
  buildings: Building[];
  entrances: Entrance[];
  floors: Floor[];
  rooms: Room[];
  categories: Category[];
  questions: Question[];
  answers: {
    id: string;
    content: string;
    createDate: string;
    questionId: string;
    userId: string;
  }[];
  histories: History[];
  messages: Chatbox[];
  requests: { method: string; path: string; body: unknown; query: Record<string, string> }[];
}

export function createMockState(): MockState {
  const admin: User = {
    id: 'admin-1',
    name: 'Test Admin',
    email: 'admin@example.test',
    phone: '0900000000',
    birthday: '2000-01-01T00:00:00Z',
    gender: '',
    role: 'Admin',
    isActive: true,
  };
  const employee: User = {
    id: 'employee-1',
    name: 'Demo Employee',
    email: 'employee@example.test',
    phone: '0900000001',
    birthday: null,
    gender: '',
    role: 'Employee',
    isActive: true,
  };
  const now = Date.now();
  const users: User[] = Array.from({ length: 45 }, (_, i) => ({
    id: `user-${i + 1}`,
    name: `Student ${i + 1}`,
    email: `student${i + 1}@example.test`,
    phone: '',
    birthday: null,
    gender: '',
    role: i % 9 === 0 ? 'Employee' : 'Customer',
    isActive: i % 7 !== 3,
    avatarUrl: i === 0 ? 'https://storage.example.test/avatars/user-1.jpg?token=t' : null,
  }));
  return {
    admin,
    employee,
    users,
    // The demo Employee manages B9 directly and every building of campus 2.
    areaAssignments: [
      {
        id: 'aa-1',
        userId: employee.id!,
        userName: employee.name,
        userEmail: employee.email,
        campusId: null,
        campusName: null,
        buildingId: 'b-1',
        buildingName: 'B9',
        createdAt: new Date(now - 20 * DAY_MS).toISOString(),
      },
      {
        id: 'aa-2',
        userId: employee.id!,
        userName: employee.name,
        userEmail: employee.email,
        campusId: 'cs-2',
        campusName: 'Campus 2',
        buildingId: null,
        buildingName: null,
        createdAt: new Date(now - 20 * DAY_MS).toISOString(),
      },
    ],
    navigationLogs: seedNavigationLogs(users, now),
    errorLogs: seedErrorLogs(users, admin, now),
    feedback: seedFeedback(users, admin, now),
    events: seedEvents(admin, employee, now),
    changeRequests: seedChangeRequests(employee, admin, now),
    campuses: [
      {
        id: 'cs-1',
        name: 'Campus 1',
        address: '268 Ly Thuong Kiet, District 10',
        originLatitude: 10.7731,
        originLongitude: 106.6598,
        originAltitude: 5,
        radiusMeters: 400,
      },
      {
        id: 'cs-2',
        name: 'Campus 2',
        address: 'Di An, Binh Duong',
        originLatitude: 10.8805,
        originLongitude: 106.8053,
        originAltitude: null,
        radiusMeters: null,
      },
    ],
    buildings: [
      {
        id: 'b-1',
        name: 'B9',
        content: 'Computer Science building',
        latitude: 10.773479,
        longitude: 106.660469,
        campusId: 'cs-1',
      },
      {
        id: 'b-2',
        name: 'A4',
        content: 'Library',
        latitude: 10.7726,
        longitude: 106.6594,
        campusId: 'cs-1',
      },
      {
        id: 'b-3',
        name: 'C6',
        content: 'Lecture hall',
        latitude: null,
        longitude: null,
        campusId: null,
      },
    ],
    entrances: [
      {
        id: 'e-1',
        buildingId: 'b-1',
        name: 'Main gate',
        latitude: 10.77341,
        longitude: 106.66052,
        isPrimary: true,
        sortOrder: 0,
      },
      {
        id: 'e-2',
        buildingId: 'b-1',
        name: 'Side gate',
        latitude: 10.77355,
        longitude: 106.66035,
        isPrimary: false,
        sortOrder: 1,
      },
    ],
    floors: [
      {
        id: 'f-1',
        buildingId: 'b-1',
        floorNumber: 1,
        name: 'Ground floor',
        floorPlanUrl: null,
        sourceUrl: 'https://example.test/b9',
        verified: true,
      },
      {
        id: 'f-2',
        buildingId: 'b-1',
        floorNumber: 2,
        name: null,
        floorPlanUrl: null,
        sourceUrl: null,
        verified: false,
      },
    ],
    rooms: [
      {
        id: 'r-1',
        floorId: 'f-1',
        roomCode: '101',
        name: 'Lab 1',
        description: null,
        roomType: 'Computer room',
        localX: 1.5,
        localY: 0,
        localZ: 4,
        sourceUrl: null,
        verified: true,
      },
      {
        id: 'r-2',
        floorId: 'f-1',
        roomCode: '102',
        name: 'Lab 2',
        description: null,
        roomType: 'Computer room',
        localX: null,
        localY: null,
        localZ: null,
        sourceUrl: null,
        verified: false,
      },
    ],
    categories: [
      {
        id: 'c-1',
        name: 'Campus navigation',
        description: 'Buildings, rooms and directions',
        displayOrder: 1,
        isActive: true,
      },
      { id: 'c-2', name: 'Account support', description: null, displayOrder: 2, isActive: true },
      { id: 'c-3', name: 'Old topic', description: null, displayOrder: 3, isActive: false },
    ],
    questions: [
      {
        id: 'q-1',
        content: 'Where is the B9 laboratory?',
        name: 'Student Example',
        email: 'student@example.test',
        createDate: '2026-09-01T10:00:00Z',
        categoryId: 'c-1',
        userId: 'user-1',
        status: 'InProgress',
        note: null,
      },
      {
        id: 'q-2',
        content: 'How do I reset my password?',
        name: 'Student Two',
        email: 'two@example.test',
        createDate: '2026-09-03T08:30:00Z',
        categoryId: 'c-2',
        userId: 'user-2',
        status: 'Pending',
        note: null,
      },
    ],
    answers: [],
    histories: [
      {
        id: 'h-1',
        header: 'Finding the B9 laboratory',
        create_date: '2026-09-01T10:00:00Z',
        userId: 'user-1',
      },
      {
        id: 'h-2',
        header: 'Library opening hours',
        create_date: '2026-09-02T09:00:00Z',
        userId: 'user-2',
      },
    ],
    messages: [
      {
        id: 'm-1',
        content: 'How do I get to B9?',
        contact_time: '2026-09-01T10:00:00Z',
        contact_person: 'Student',
      },
      {
        id: 'm-2',
        content: 'Follow the campus route to B9.',
        contact_time: '2026-09-01T10:00:01Z',
        contact_person: 'Assistant',
      },
    ],
    requests: [],
  };
}

const json = (data: unknown, status = 200, message = 'ok') =>
  new Response(
    JSON.stringify({
      success: status < 400,
      data,
      message,
      errorCode: status < 400 ? null : 'MOCK',
    }),
    { status, headers: { 'Content-Type': 'application/json' } },
  );

// ---- Gap features: seed data ---------------------------------------------------

const DAY_MS = 86_400_000;
const VN_OFFSET_MS = 7 * 3_600_000;

/** Small deterministic PRNG so the demo data is the same on every start. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick<T>(rand: () => number, items: readonly T[], weights?: readonly number[]): T {
  if (!weights) return items[Math.floor(rand() * items.length)];
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rand() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

const iso = (ms: number) => new Date(ms).toISOString();

const DESTINATIONS = [
  { buildingId: 'b-1', buildingName: 'B9', name: 'B9', queries: ['b9', 'toa b9', 'khoa khmt'] },
  {
    buildingId: 'b-1',
    buildingName: 'B9',
    name: 'Lab 1 (B9-101)',
    roomId: 'r-1',
    queries: ['lab 1', 'phong 101', 'b9 101'],
  },
  {
    buildingId: 'b-2',
    buildingName: 'A4',
    name: 'A4 Library',
    queries: ['thu vien', 'a4', 'library'],
  },
  {
    buildingId: 'b-3',
    buildingName: 'C6',
    name: 'C6 Lecture hall',
    queries: ['c6', 'giang duong c6'],
  },
  {
    buildingId: null,
    buildingName: null,
    name: 'Gate 1 (Ly Thuong Kiet)',
    queries: ['cong 1', 'gate'],
  },
] as const;

/** Hour weights (UTC+7): morning and early-afternoon peaks like a class timetable. */
const HOUR_WEIGHTS = [0, 0, 0, 0, 0, 1, 3, 14, 12, 7, 6, 5, 6, 12, 10, 6, 5, 6, 4, 3, 2, 1, 1, 0];

function seedNavigationLogs(users: User[], now: number): NavigationLog[] {
  const rand = random(42);
  const customers = users.filter((u) => u.role === 'Customer' && u.isActive).slice(0, 18);
  const logs: NavigationLog[] = [];
  let n = 0;
  for (let session = 0; session < 420; session += 1) {
    const daysAgo = Math.floor(rand() * 30);
    const hour = pick(
      rand,
      HOUR_WEIGHTS.map((_, h) => h),
      HOUR_WEIGHTS,
    );
    const vnMidnight = Math.floor((now + VN_OFFSET_MS) / DAY_MS) * DAY_MS - VN_OFFSET_MS;
    let at = vnMidnight - daysAgo * DAY_MS + hour * 3_600_000 + Math.floor(rand() * 3_600_000);
    if (at > now) at -= DAY_MS;
    const destination = pick(rand, DESTINATIONS, [30, 12, 26, 14, 8]);
    const guest = rand() < 0.3;
    const user = guest ? null : pick(rand, customers);
    const platform = pick(rand, ['Android', 'iOS', 'Web', 'Editor'] as const, [55, 35, 6, 4]);
    const sessionId = `sess-${session + 1}`;
    const base = {
      sessionId,
      userId: user?.id ?? null,
      userName: user?.name ?? null,
      userEmail: user?.email ?? null,
      isGuest: guest,
      buildingId: destination.buildingId,
      buildingName: destination.buildingName,
      roomId: 'roomId' in destination ? destination.roomId : null,
      destinationName: destination.name,
      platform,
    };
    logs.push({
      ...base,
      id: `nav-${++n}`,
      eventType: 'Search',
      query: pick(rand, destination.queries),
      distanceMeters: null,
      durationSeconds: null,
      createdAt: iso(at),
    });
    if (rand() > 0.8) continue;
    const distance = Math.round(60 + rand() * 540);
    const started = at + 20_000 + Math.floor(rand() * 60_000);
    logs.push({
      ...base,
      id: `nav-${++n}`,
      eventType: 'NavigationStart',
      query: null,
      distanceMeters: distance,
      durationSeconds: null,
      createdAt: iso(started),
    });
    const outcome = rand();
    if (outcome < 0.78) {
      const seconds = Math.round(distance / (1 + rand() * 0.5));
      logs.push({
        ...base,
        id: `nav-${++n}`,
        eventType: 'NavigationArrive',
        query: null,
        distanceMeters: distance,
        durationSeconds: seconds,
        createdAt: iso(Math.min(now, started + seconds * 1000)),
      });
    } else if (outcome < 0.9) {
      const seconds = Math.round(30 + rand() * 120);
      logs.push({
        ...base,
        id: `nav-${++n}`,
        eventType: 'NavigationCancel',
        query: null,
        distanceMeters: distance,
        durationSeconds: seconds,
        createdAt: iso(Math.min(now, started + seconds * 1000)),
      });
    }
  }
  return logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const ERROR_SAMPLES = [
  {
    source: 'App',
    level: 'Error',
    message: 'NullReferenceException: Object reference not set to an instance of an object.',
    context: 'ArNavigation/B9',
    detail:
      'NullReferenceException: Object reference not set to an instance of an object.\n  at ArNavigationController.UpdateArrow () [0x0001a] in <a1b2c3>:0\n  at ArNavigationController.Update () [0x00008] in <a1b2c3>:0',
  },
  {
    source: 'App',
    level: 'Warning',
    message: 'GPS accuracy above 25 m, falling back to compass heading.',
    context: 'OutdoorNavigation',
    detail: null,
  },
  {
    source: 'App',
    level: 'Fatal',
    message: 'ARSession failed: camera permission denied',
    context: 'ArSessionBootstrap',
    detail:
      'UnityEngine.XR.ARFoundation.ARSession: session state NeedsInstall -> Unsupported\n  at ArSessionBootstrap.Start () [0x00042]\n  at UnityEngine.SetupCoroutine.InvokeMoveNext (System.Collections.IEnumerator enumerator)',
  },
  {
    source: 'Api',
    level: 'Error',
    message: 'TimeoutException: The operation has timed out.',
    context: 'GET /api/v1/campus/map',
    detail:
      'System.TimeoutException: The operation has timed out.\n   at Npgsql.NpgsqlConnector.ReadMessage()\n   at Infrastructure.Repositories.BuildingRepository.GetAllAsync()',
  },
  {
    source: 'Assistant',
    level: 'Error',
    message: 'Assistant reply failed: upstream returned 429 Too Many Requests',
    context: 'POST /api/v1/guest/chat',
    detail: 'HttpRequestException: Response status code does not indicate success: 429.',
  },
  {
    source: 'Admin',
    level: 'Warning',
    message: 'Map tiles failed to load (network error)',
    context: '#/buildings?view=map',
    detail: null,
  },
  {
    source: 'App',
    level: 'Error',
    message: 'JSON parse error in room list <script>alert("x")</script>',
    context: 'IndoorNavigation/A4',
    detail:
      "JsonReaderException: Unexpected character encountered while parsing value: <. Path '', line 0, position 0.\n<img src=x onerror=alert(1)>\n  at Newtonsoft.Json.JsonTextReader.ParseValue ()",
  },
] as const;

function seedErrorLogs(users: User[], admin: User, now: number): ErrorLog[] {
  const rand = random(7);
  return Array.from({ length: 46 }, (_, i) => {
    const sample = ERROR_SAMPLES[i % ERROR_SAMPLES.length];
    const user = sample.source === 'App' && rand() < 0.5 ? pick(rand, users.slice(0, 10)) : null;
    const resolved = i > 6 && rand() < 0.45;
    const createdAt = now - Math.floor(rand() * 28 * DAY_MS) - i * 60_000;
    return {
      id: `err-${i + 1}`,
      source: sample.source,
      level: sample.level,
      message: sample.message,
      detail: sample.detail,
      context: sample.context,
      userId: user?.id ?? null,
      userEmail: user?.email ?? null,
      platform: sample.source === 'App' ? pick(rand, ['Android', 'iOS'] as const) : 'Web',
      appVersion: sample.source === 'App' ? pick(rand, ['1.0.2', '1.0.3'] as const) : null,
      resolved,
      resolvedAt: resolved ? iso(createdAt + DAY_MS) : null,
      resolvedByName: resolved ? admin.name : null,
      adminNote: resolved ? 'Fixed in app 1.0.3' : null,
      createdAt: iso(createdAt),
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const FEEDBACK_SAMPLES = [
  [5, 'Navigation', 'Chỉ đường tới B9 rất chính xác, mũi tên AR dễ theo.'],
  [4, 'Navigation', 'Tìm phòng nhanh, nhưng trong nhà đôi khi lệch vài mét.'],
  [2, 'Navigation', 'GPS nhảy lung tung gần cổng 1.'],
  [5, 'Assistant', 'Trợ lý trả lời giờ mở cửa thư viện rất nhanh.'],
  [3, 'Assistant', 'Câu trả lời hơi dài, nên ngắn gọn hơn.'],
  [4, 'Content', 'Nên thêm ảnh cho từng tòa nhà.'],
  [1, 'App', 'Ứng dụng bị thoát khi mở camera trên máy Android cũ.'],
  [4, 'App', null],
  [3, 'Other', 'Mong có chế độ tối.'],
] as const;

function seedFeedback(users: User[], admin: User, now: number): Feedback[] {
  const rand = random(11);
  return Array.from({ length: 38 }, (_, i) => {
    const [rating, category, content] = FEEDBACK_SAMPLES[i % FEEDBACK_SAMPLES.length];
    const guest = rand() < 0.35;
    const user = guest ? null : pick(rand, users.slice(1, 20));
    const status = i < 9 ? 'New' : pick(rand, ['New', 'Reviewed', 'Resolved'] as const, [2, 3, 3]);
    const createdAt = now - Math.floor(rand() * 29 * DAY_MS);
    const building = category === 'Navigation' ? pick(rand, DESTINATIONS) : null;
    return {
      id: `fb-${i + 1}`,
      rating,
      category,
      content,
      buildingId: building?.buildingId ?? null,
      buildingName: building?.buildingName ?? null,
      platform: pick(rand, ['Android', 'iOS'] as const, [6, 4]),
      status,
      adminNote: status === 'New' ? null : 'Đã chuyển nhóm phát triển',
      userId: user?.id ?? null,
      userName: user?.name ?? null,
      userEmail: user?.email ?? null,
      isGuest: guest,
      reviewedByName: status === 'New' ? null : admin.name,
      reviewedAt: status === 'New' ? null : iso(createdAt + DAY_MS),
      createdAt: iso(createdAt),
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function seedEvents(admin: User, employee: User, now: number): CampusEvent[] {
  const hour = 3_600_000;
  const base = (
    id: string,
    title: string,
    buildingId: string,
    buildingName: string,
    start: number,
    durationHours: number,
    status: CampusEvent['status'],
    extra: Partial<CampusEvent> = {},
  ): CampusEvent => ({
    id,
    title,
    description: null,
    buildingId,
    buildingName,
    roomId: null,
    roomCode: null,
    locationNote: null,
    startTime: iso(start),
    endTime: iso(start + durationHours * hour),
    status,
    isHappeningNow: false,
    createdByName: employee.name,
    reviewedByName: status === 'Published' || status === 'Rejected' ? admin.name : null,
    reviewedAt: status === 'Published' || status === 'Rejected' ? iso(now - DAY_MS) : null,
    reviewNote: null,
    createdAt: iso(now - 5 * DAY_MS),
    updatedAt: iso(now - 2 * DAY_MS),
    ...extra,
  });
  return [
    base('ev-1', 'Ngày hội việc làm 2026', 'b-1', 'B9', now + 6 * DAY_MS, 6, 'Published', {
      description: 'Gặp gỡ hơn 40 doanh nghiệp công nghệ.',
      locationNote: 'Sảnh tầng trệt',
    }),
    base(
      'ev-2',
      'Workshop: Xây dựng ứng dụng AR',
      'b-1',
      'B9',
      now + 10 * DAY_MS,
      3,
      'PendingReview',
      {
        description: 'Thực hành Unity AR Foundation.',
        roomId: 'r-1',
        roomCode: '101',
      },
    ),
    base('ev-3', 'Tuần lễ sách', 'b-2', 'A4', now - hour, 4, 'Published', {
      locationNote: 'Tầng 1 thư viện',
      createdByName: admin.name,
    }),
    base('ev-4', 'Hội thảo trí tuệ nhân tạo', 'b-1', 'B9', now + 14 * DAY_MS, 4, 'Draft'),
    base('ev-5', 'Triển lãm đồ án', 'b-1', 'B9', now + 20 * DAY_MS, 8, 'Rejected', {
      reviewNote: 'Thiếu phòng tổ chức, vui lòng bổ sung.',
    }),
    base('ev-6', 'Chào tân sinh viên', 'b-3', 'C6', now - 40 * DAY_MS, 5, 'Published', {
      createdByName: admin.name,
    }),
  ];
}

function seedChangeRequests(employee: User, admin: User, now: number): ChangeRequest[] {
  const common = {
    entityType: 'Building' as const,
    requestedById: employee.id!,
    requestedByName: employee.name,
  };
  return [
    {
      ...common,
      id: 'cr-1',
      entityId: 'b-1',
      entityName: 'B9',
      action: 'Update',
      payload: { content: 'Computer Science building – labs on floors 1–3, open 7:00–21:00' },
      previous: {
        name: 'B9',
        content: 'Computer Science building',
        latitude: 10.773479,
        longitude: 106.660469,
        campusId: 'cs-1',
      },
      status: 'Pending',
      reviewedByName: null,
      reviewedAt: null,
      reviewNote: null,
      createdAt: iso(now - 3 * 3_600_000),
    },
    {
      ...common,
      id: 'cr-2',
      entityId: null,
      entityName: null,
      action: 'Create',
      payload: {
        name: 'H6',
        content: 'Dormitory area, campus 2',
        latitude: 10.8812,
        longitude: 106.8061,
        campusId: 'cs-2',
      },
      previous: null,
      status: 'Pending',
      reviewedByName: null,
      reviewedAt: null,
      reviewNote: null,
      createdAt: iso(now - DAY_MS),
    },
    {
      ...common,
      id: 'cr-3',
      entityId: 'b-1',
      entityName: 'B9',
      action: 'Update',
      payload: { latitude: 10.77349, longitude: 106.66049 },
      previous: {
        name: 'B9',
        content: 'Computer Science building',
        latitude: 10.7735,
        longitude: 106.6605,
        campusId: 'cs-1',
      },
      status: 'Approved',
      reviewedByName: admin.name,
      reviewedAt: iso(now - 4 * DAY_MS),
      reviewNote: null,
      createdAt: iso(now - 5 * DAY_MS),
    },
    {
      ...common,
      id: 'cr-4',
      entityId: 'b-1',
      entityName: 'B9',
      action: 'Update',
      payload: { name: 'B9 (KHMT)' },
      previous: {
        name: 'B9',
        content: 'Computer Science building',
        latitude: 10.7735,
        longitude: 106.6605,
        campusId: 'cs-1',
      },
      status: 'Rejected',
      reviewedByName: admin.name,
      reviewedAt: iso(now - 6 * DAY_MS),
      reviewNote: 'Giữ tên ngắn gọn như biển hiệu.',
      createdAt: iso(now - 7 * DAY_MS),
    },
  ];
}

let seq = 100;

/** Returns a `fetch` implementation backed by `state`. */
export function createMockFetch(state: MockState): typeof fetch {
  return async (input, init = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^.*\/api\/v1/, '');
    const method = (init.method ?? 'GET').toUpperCase();
    const body = init.body ? JSON.parse(String(init.body)) : null;
    state.requests.push({ method, path, body, query: Object.fromEntries(url.searchParams) });
    const seg = path.split('/').filter(Boolean);
    const all = () => [state.admin, state.employee, ...state.users];
    const paginate = <T>(rows: T[]) => {
      const page = Number(url.searchParams.get('page') ?? 1);
      const pageSize = Number(url.searchParams.get('pageSize') ?? 20);
      return json({
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        totalItems: rows.length,
        totalPages: Math.ceil(rows.length / pageSize),
      });
    };

    // ---- Identity: the token says who is signed in (Admin or the demo Employee) ----
    const token = (new Headers(init.headers as HeadersInit | undefined).get('authorization') ?? '')
      .replace(/^Bearer\s+/i, '')
      .trim();
    const me = token === EMPLOYEE_TOKEN ? state.employee : state.admin;
    const isAdmin = me.role === 'Admin';
    const forbidden = (message = 'Bạn không có quyền thực hiện thao tác này') =>
      json(null, 403, message);
    const areaForbidden = () => forbidden('Bạn không phụ trách khu vực của tòa nhà này');
    const myAreas = () => {
      const mine = state.areaAssignments.filter((a) => a.userId === me.id);
      return {
        isAdmin,
        campusIds: mine.flatMap((a) => (a.campusId ? [a.campusId] : [])),
        buildingIds: mine.flatMap((a) => (a.buildingId ? [a.buildingId] : [])),
      };
    };
    /** Area rule `CanManageBuilding`. */
    const canManage = (buildingId: string | null | undefined) => {
      if (isAdmin) return true;
      if (!buildingId) return false;
      const areas = myAreas();
      const building = state.buildings.find((b) => b.id === buildingId);
      return (
        areas.buildingIds.includes(buildingId) ||
        (!!building?.campusId && areas.campusIds.includes(building.campusId))
      );
    };
    const q = (key: string) => url.searchParams.get(key) ?? '';
    /** `from`/`to` query (default: last 30 days up to now). */
    const range = () => {
      const to = q('to') ? Date.parse(q('to')) : Date.now();
      const from = q('from') ? Date.parse(q('from')) : to - 30 * DAY_MS;
      return { from, to };
    };
    const inRange = (value: string, r = range()) => {
      const at = Date.parse(value);
      return at >= r.from && at <= r.to;
    };
    const vnDay = (ms: number) => new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 10);
    const countBy = <T>(rows: T[], key: (row: T) => string) => {
      const counts = new Map<string, number>();
      for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
      return [...counts].map(([k, count]) => ({ key: k, count })).sort((a, b) => b.count - a.count);
    };

    if (path === '/users/login') {
      if (body?.password === 'wrong') return json(null, 400, 'Invalid email or password.');
      const employee = String(body?.email ?? '')
        .toLowerCase()
        .includes('employee');
      return json({
        accessToken: employee ? EMPLOYEE_TOKEN : 'mock-token',
        refreshToken: 'r',
        expiresAt: '2099-01-01T00:00:00Z',
      });
    }
    if (path === '/users/me') return json(me);
    if (path === '/users/me/areas') return json(myAreas());

    // Admin-only area (statistics are open to Employees too).
    if (seg[0] === 'admin' && path !== '/admin/statistics/navigation' && !isAdmin) {
      return forbidden();
    }

    // ---- Assistant monitor (fictional numbers) -----------------------------------------
    if (path === '/admin/chatbot/status') return json(MOCK_CHATBOT_STATUS);

    // ---- Statistics & route history -------------------------------------------------
    const navLogs = () => {
      const r = range();
      const campusId = q('campusId');
      const buildingId = q('buildingId');
      const platform = q('platform');
      return state.navigationLogs.filter(
        (log) =>
          inRange(log.createdAt, r) &&
          (!buildingId || log.buildingId === buildingId) &&
          (!campusId ||
            state.buildings.find((b) => b.id === log.buildingId)?.campusId === campusId) &&
          (!platform || log.platform === platform),
      );
    };
    if (path === '/admin/statistics/navigation') {
      const r = range();
      const logs = navLogs();
      const of = (type: NavigationLog['eventType']) => logs.filter((l) => l.eventType === type);
      const starts = of('NavigationStart');
      const arrivals = of('NavigationArrive');
      const destinations = new Map<string, TopDestination>();
      for (const log of logs) {
        const key = `${log.buildingId ?? ''}|${log.destinationName}`;
        const row = destinations.get(key) ?? {
          buildingId: log.buildingId ?? null,
          destinationName: log.destinationName,
          searches: 0,
          navigations: 0,
          arrivals: 0,
        };
        if (log.eventType === 'Search') row.searches += 1;
        if (log.eventType === 'NavigationStart') row.navigations += 1;
        if (log.eventType === 'NavigationArrive') row.arrivals += 1;
        destinations.set(key, row);
      }
      const days: string[] = [];
      for (let day = vnDay(r.from); day <= vnDay(r.to);) {
        days.push(day);
        day = new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
      }
      const hourOf = (value: string) => new Date(Date.parse(value) + VN_OFFSET_MS).getUTCHours();
      return json({
        from: iso(r.from),
        to: iso(r.to),
        totalSearches: of('Search').length,
        totalNavigations: starts.length,
        totalArrivals: arrivals.length,
        totalCancellations: of('NavigationCancel').length,
        arrivalRate: starts.length
          ? Math.round((arrivals.length / starts.length) * 10000) / 10000
          : 0,
        uniqueUsers: new Set(logs.flatMap((l) => (l.userId ? [l.userId] : []))).size,
        guestSessions: new Set(logs.filter((l) => l.isGuest).map((l) => l.sessionId)).size,
        topDestinations: [...destinations.values()]
          .sort((a, b) => b.navigations - a.navigations || b.searches - a.searches)
          .slice(0, 10),
        topQueries: countBy(
          of('Search').filter((l) => l.query),
          (l) => l.query!.trim().toLowerCase(),
        )
          .slice(0, 10)
          .map(({ key, count }) => ({ query: key, count })),
        byDay: days.map((date) => {
          const day = logs.filter((l) => vnDay(Date.parse(l.createdAt)) === date);
          return {
            date,
            searches: day.filter((l) => l.eventType === 'Search').length,
            navigations: day.filter((l) => l.eventType === 'NavigationStart').length,
            arrivals: day.filter((l) => l.eventType === 'NavigationArrive').length,
          };
        }),
        byHour: Array.from({ length: 24 }, (_, hour) => ({
          hour,
          count: starts.filter((l) => hourOf(l.createdAt) === hour).length,
        })),
        byPlatform: countBy(logs, (l) => l.platform).map(({ key, count }) => ({
          platform: key,
          count,
        })),
      });
    }
    if (path === '/admin/navigation-logs') {
      const r = range();
      return paginate(
        state.navigationLogs.filter(
          (log) =>
            inRange(log.createdAt, r) &&
            (!q('userId') || log.userId === q('userId')) &&
            (!q('eventType') || log.eventType === q('eventType')) &&
            (!q('buildingId') || log.buildingId === q('buildingId')),
        ),
      );
    }

    // ---- Error log ----------------------------------------------------------------
    if (path === '/admin/error-logs/summary') {
      const rows = state.errorLogs.filter((log) => inRange(log.createdAt));
      return json({
        total: rows.length,
        unresolved: rows.filter((log) => !log.resolved).length,
        bySource: countBy(rows, (log) => log.source),
        byLevel: countBy(rows, (log) => log.level),
        byDay: countBy(rows, (log) => vnDay(Date.parse(log.createdAt)))
          .map(({ key, count }) => ({ date: key, count }))
          .sort((a, b) => a.date.localeCompare(b.date)),
      });
    }
    if (path === '/admin/error-logs') {
      const r = range();
      const search = q('search').toLowerCase();
      return paginate(
        state.errorLogs.filter(
          (log) =>
            inRange(log.createdAt, r) &&
            (!q('source') || log.source === q('source')) &&
            (!q('level') || log.level === q('level')) &&
            (!q('resolved') || log.resolved === (q('resolved') === 'true')) &&
            (!search || `${log.message} ${log.context ?? ''}`.toLowerCase().includes(search)),
        ),
      );
    }
    if (seg[0] === 'admin' && seg[1] === 'error-logs' && seg[2] && method === 'PATCH') {
      const log = state.errorLogs.find((l) => l.id === decodeURIComponent(seg[2]));
      if (!log) return json(null, 404, 'Not found');
      log.resolved = body.resolved === true;
      log.resolvedAt = log.resolved ? iso(Date.now()) : null;
      log.resolvedByName = log.resolved ? me.name : null;
      log.adminNote = body.adminNote ?? null;
      return json(log);
    }

    // ---- Feedback -----------------------------------------------------------------
    if (path === '/admin/feedback/summary') {
      const rows = state.feedback.filter((f) => inRange(f.createdAt));
      const total = rows.length;
      return json({
        total,
        averageRating: total
          ? Math.round((rows.reduce((sum, f) => sum + f.rating, 0) / total) * 100) / 100
          : 0,
        newCount: rows.filter((f) => f.status === 'New').length,
        byRating: [1, 2, 3, 4, 5].map((rating) => ({
          rating,
          count: rows.filter((f) => f.rating === rating).length,
        })),
        byCategory: countBy(rows, (f) => f.category),
      });
    }
    if (path === '/admin/feedback') {
      const r = range();
      return paginate(
        state.feedback.filter(
          (f) =>
            inRange(f.createdAt, r) &&
            (!q('status') || f.status === q('status')) &&
            (!q('category') || f.category === q('category')) &&
            (!q('rating') || f.rating === Number(q('rating'))),
        ),
      );
    }
    if (seg[0] === 'admin' && seg[1] === 'feedback' && seg[2] && method === 'PATCH') {
      const item = state.feedback.find((f) => f.id === decodeURIComponent(seg[2]));
      if (!item) return json(null, 404, 'Not found');
      item.status = body.status;
      item.adminNote = body.adminNote ?? null;
      item.reviewedByName = me.name;
      item.reviewedAt = iso(Date.now());
      return json(item);
    }

    // ---- Area assignments -----------------------------------------------------------
    if (path === '/admin/area-assignments' && method === 'GET') {
      return json(state.areaAssignments.filter((a) => !q('userId') || a.userId === q('userId')));
    }
    if (path === '/admin/area-assignments' && method === 'POST') {
      const user = all().find((u) => u.id === body?.userId);
      if (!user || user.role !== 'Employee' || !user.isActive) {
        return json(null, 400, 'Chỉ có thể phân quyền cho tài khoản Employee đang hoạt động');
      }
      if (!body.campusId === !body.buildingId) {
        return json(null, 400, 'Chọn đúng một cơ sở hoặc một tòa nhà');
      }
      if (
        state.areaAssignments.some(
          (a) =>
            a.userId === user.id &&
            (a.campusId ?? null) === (body.campusId ?? null) &&
            (a.buildingId ?? null) === (body.buildingId ?? null),
        )
      ) {
        return json(null, 409, 'Khu vực này đã được phân quyền cho nhân viên');
      }
      const assignment: AreaAssignment = {
        id: `aa-${++seq}`,
        userId: user.id!,
        userName: user.name,
        userEmail: user.email,
        campusId: body.campusId ?? null,
        campusName: state.campuses.find((c) => c.id === body.campusId)?.name ?? null,
        buildingId: body.buildingId ?? null,
        buildingName: state.buildings.find((b) => b.id === body.buildingId)?.name ?? null,
        createdAt: iso(Date.now()),
      };
      state.areaAssignments.push(assignment);
      return json(assignment);
    }
    if (seg[0] === 'admin' && seg[1] === 'area-assignments' && seg[2] && method === 'DELETE') {
      const id = decodeURIComponent(seg[2]);
      if (!state.areaAssignments.some((a) => a.id === id)) return json(null, 404, 'Not found');
      state.areaAssignments = state.areaAssignments.filter((a) => a.id !== id);
      return json(true);
    }

    // ---- Events ---------------------------------------------------------------------
    const eventView = (event: CampusEvent): CampusEvent => ({
      ...event,
      isHappeningNow:
        event.status === 'Published' &&
        Date.parse(event.startTime) <= Date.now() &&
        Date.parse(event.endTime) >= Date.now(),
    });
    if (seg[0] === 'events') {
      const id = seg[1] ? decodeURIComponent(seg[1]) : '';
      const event = state.events.find((e) => e.id === id);
      const validate = () => {
        if (!body?.title?.trim() || !body.buildingId || !body.startTime || !body.endTime) {
          return 'Thiếu thông tin sự kiện';
        }
        if (Date.parse(body.endTime) <= Date.parse(body.startTime)) {
          return 'Thời gian kết thúc phải sau thời gian bắt đầu';
        }
        return null;
      };
      const roomCode = (roomId: string | null | undefined) =>
        state.rooms.find((r) => r.id === roomId)?.roomCode ?? null;
      if (!id && method === 'GET') {
        return json(
          state.events
            .filter(
              (e) =>
                (!q('status') || e.status === q('status')) &&
                (!q('buildingId') || e.buildingId === q('buildingId')),
            )
            .sort((a, b) => b.startTime.localeCompare(a.startTime))
            .map(eventView),
        );
      }
      if (!id && method === 'POST') {
        const invalid = validate();
        if (invalid) return json(null, 400, invalid);
        if (!canManage(body.buildingId)) return areaForbidden();
        const now = iso(Date.now());
        const created: CampusEvent = {
          id: `ev-${++seq}`,
          title: body.title.trim(),
          description: body.description ?? null,
          buildingId: body.buildingId,
          buildingName: state.buildings.find((b) => b.id === body.buildingId)?.name ?? null,
          roomId: body.roomId ?? null,
          roomCode: roomCode(body.roomId),
          locationNote: body.locationNote ?? null,
          startTime: body.startTime,
          endTime: body.endTime,
          status: isAdmin && body.publish ? 'Published' : 'Draft',
          isHappeningNow: false,
          createdByName: me.name,
          reviewedByName: null,
          reviewedAt: null,
          reviewNote: null,
          createdAt: now,
          updatedAt: now,
        };
        state.events.push(created);
        return json(eventView(created));
      }
      if (!event) return json(null, 404, 'Không tìm thấy sự kiện');
      if (method === 'GET') return json(eventView(event));
      if (seg[2] === 'review' && method === 'POST') {
        if (!isAdmin) return forbidden();
        if (event.status !== 'PendingReview')
          return json(null, 409, 'Sự kiện không ở trạng thái chờ duyệt');
        if (!body.approve && !body.note?.trim()) return json(null, 400, 'Cần ghi chú khi từ chối');
        Object.assign(event, {
          status: body.approve ? 'Published' : 'Rejected',
          reviewedByName: me.name,
          reviewedAt: iso(Date.now()),
          reviewNote: body.note ?? null,
        });
        return json(eventView(event));
      }
      if (!canManage(event.buildingId)) return areaForbidden();
      if (seg[2] === 'submit' && method === 'POST') {
        if (event.status !== 'Draft' && event.status !== 'Rejected') {
          return json(null, 409, 'Chỉ gửi duyệt được sự kiện nháp hoặc bị từ chối');
        }
        event.status = 'PendingReview';
        return json(eventView(event));
      }
      if (method === 'PUT') {
        const invalid = validate();
        if (invalid) return json(null, 400, invalid);
        if (!canManage(body.buildingId)) return areaForbidden();
        Object.assign(event, {
          title: body.title.trim(),
          description: body.description ?? null,
          buildingId: body.buildingId,
          buildingName: state.buildings.find((b) => b.id === body.buildingId)?.name ?? null,
          roomId: body.roomId ?? null,
          roomCode: roomCode(body.roomId),
          locationNote: body.locationNote ?? null,
          startTime: body.startTime,
          endTime: body.endTime,
          updatedAt: iso(Date.now()),
        });
        if (!isAdmin && (event.status === 'Published' || event.status === 'Rejected')) {
          event.status = 'Draft';
        }
        return json(eventView(event));
      }
      if (method === 'DELETE') {
        state.events = state.events.filter((e) => e.id !== id);
        return json(true);
      }
    }

    // ---- Change requests ------------------------------------------------------------
    if (seg[0] === 'change-requests') {
      const id = seg[1] ? decodeURIComponent(seg[1]) : '';
      if (!id && method === 'GET') {
        return json(
          state.changeRequests
            .filter(
              (r) =>
                (isAdmin || r.requestedById === me.id) &&
                (!q('status') || r.status === q('status')),
            )
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
      }
      const request = state.changeRequests.find((r) => r.id === id);
      if (!request || (!isAdmin && request.requestedById !== me.id)) {
        return json(null, 404, 'Không tìm thấy yêu cầu');
      }
      if (method === 'GET') return json(request);
      if (seg[2] === 'cancel' && method === 'POST') {
        if (request.requestedById !== me.id) return forbidden();
        if (request.status !== 'Pending') return json(null, 409, 'Yêu cầu đã được xử lý');
        request.status = 'Cancelled';
        return json(request);
      }
      if (seg[2] === 'review' && method === 'POST') {
        if (!isAdmin) return forbidden();
        if (request.status !== 'Pending') return json(null, 409, 'Yêu cầu đã được xử lý');
        if (!body.approve && !body.note?.trim()) return json(null, 400, 'Cần ghi chú khi từ chối');
        const reviewed = { reviewedByName: me.name, reviewedAt: iso(Date.now()) };
        if (body.approve) {
          if (request.action === 'Create') {
            const building: Building = {
              id: `buildings-${++seq}`,
              name: request.payload.name ?? '',
              content: request.payload.content ?? '',
              latitude: request.payload.latitude ?? null,
              longitude: request.payload.longitude ?? null,
              campusId: request.payload.campusId ?? null,
            };
            state.buildings.push(building);
            request.entityId = building.id;
          } else {
            const building = state.buildings.find((b) => b.id === request.entityId);
            if (!building) {
              Object.assign(request, reviewed, {
                status: 'Rejected',
                reviewNote: 'Tòa nhà đã bị xóa',
              });
              return json(null, 409, 'Tòa nhà đã bị xóa');
            }
            Object.assign(building, request.payload);
          }
        }
        Object.assign(request, reviewed, {
          status: body.approve ? 'Approved' : 'Rejected',
          reviewNote: body.note ?? null,
        });
        return json(request);
      }
    }

    // ---- Employee building writes: area rule, edits become change requests (202) ----
    if (!isAdmin) {
      const floorOf = (floorId: string) => state.floors.find((f) => f.id === floorId);
      const roomBuilding = (roomId: string) =>
        floorOf(state.rooms.find((r) => r.id === roomId)?.floorId ?? '')?.buildingId;
      if (seg[0] === 'buildings' && method === 'DELETE') return forbidden();
      if (seg[0] === 'buildings' && (method === 'POST' || method === 'PUT') && seg.length <= 2) {
        const id = seg[1] ? decodeURIComponent(seg[1]) : null;
        const existing = id ? state.buildings.find((b) => b.id === id) : undefined;
        if (id && !existing) return json(null, 404, 'Not found');
        if (id ? !canManage(id) : !body?.campusId || !myAreas().campusIds.includes(body.campusId)) {
          return areaForbidden();
        }
        const payload = Object.fromEntries(
          (['name', 'content', 'latitude', 'longitude', 'campusId'] as const)
            .filter((key) => body && key in body && body[key] !== null)
            .map((key) => [key, body[key]]),
        );
        const request: ChangeRequest = {
          id: `cr-${++seq}`,
          entityType: 'Building',
          entityId: id,
          entityName: existing?.name ?? null,
          action: id ? 'Update' : 'Create',
          payload,
          previous: existing
            ? {
                name: existing.name,
                content: existing.content,
                latitude: existing.latitude,
                longitude: existing.longitude,
                campusId: existing.campusId ?? null,
              }
            : null,
          status: 'Pending',
          requestedById: me.id!,
          requestedByName: me.name,
          reviewedByName: null,
          reviewedAt: null,
          reviewNote: null,
          createdAt: iso(Date.now()),
        };
        state.changeRequests.push(request);
        return json(request, 202, 'Đã gửi yêu cầu thay đổi, chờ quản trị viên duyệt');
      }
      const writeTarget =
        method === 'GET'
          ? undefined
          : seg[0] === 'buildings' && (seg[2] === 'floors' || seg[2] === 'entrances')
            ? decodeURIComponent(seg[1])
            : seg[0] === 'floors' && seg[1]
              ? floorOf(decodeURIComponent(seg[1]))?.buildingId
              : seg[0] === 'rooms' && seg[1]
                ? roomBuilding(decodeURIComponent(seg[1]))
                : seg[0] === 'entrances' && seg[1]
                  ? state.entrances.find((e) => e.id === decodeURIComponent(seg[1]))?.buildingId
                  : undefined;
      if (method !== 'GET' && ['buildings', 'floors', 'rooms', 'entrances'].includes(seg[0])) {
        if (!canManage(writeTarget)) return areaForbidden();
      }
    }
    if (path === '/users/update-customer') return json(Object.assign(me, body));
    if (path === '/users/request-password-change') return json(true);
    if (path === '/users/change-password') return json(me);
    if (path === '/admin/dashboard/summary') {
      const users = all();
      return json({
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.isActive).length,
        disabledUsers: users.filter((u) => !u.isActive).length,
        totalBuildings: state.buildings.length,
        totalQuestions: state.questions.length,
        totalAnswers: state.answers.length,
        totalCategories: state.categories.length,
        totalHistories: state.histories.length,
        totalChatboxes: state.messages.length,
      });
    }
    if (path === '/admin/users') {
      const search = (url.searchParams.get('search') ?? '').toLowerCase();
      const role = url.searchParams.get('role');
      const active = url.searchParams.get('isActive');
      return paginate(
        all().filter(
          (u) =>
            `${u.name} ${u.email}`.toLowerCase().includes(search) &&
            (!role || u.role === role) &&
            (!active || u.isActive === (active === 'true')),
        ),
      );
    }
    if (seg[0] === 'admin' && seg[1] === 'users' && seg[2]) {
      const user = all().find((u) => u.id === decodeURIComponent(seg[2]));
      if (!user) return json(null, 404, 'Not found');
      if (method === 'PUT') Object.assign(user, body);
      if (method === 'PATCH') user.isActive = body.isActive;
      return json(user);
    }
    if (path === '/admin/chat/histories') {
      const userId = url.searchParams.get('userId');
      return paginate(state.histories.filter((h) => !userId || h.userId === userId));
    }
    if (seg[0] === 'chat' && seg[1] === 'chatboxes' && seg[2] === 'history')
      return json(state.messages);
    if (seg[0] === 'chat' && seg[1] === 'chatboxes' && method === 'DELETE') {
      state.messages = state.messages.filter((m) => m.id !== seg[2]);
      return json(true);
    }
    if (seg[0] === 'chat' && seg[1] === 'histories' && method === 'DELETE') {
      state.histories = state.histories.filter((h) => h.id !== seg[2]);
      return json(true);
    }
    const campusView = (campus: MockState['campuses'][number]): Campus => ({
      ...campus,
      buildingCount: state.buildings.filter((b) => b.campusId === campus.id).length,
    });
    const buildingView = (building: Building): Building => ({
      ...building,
      campusName: state.campuses.find((c) => c.id === building.campusId)?.name ?? null,
    });
    /** Server rule: only one primary entrance per building. */
    const clearPrimary = (buildingId: string | null, keepId: string | null) => {
      for (const entrance of state.entrances) {
        if (entrance.buildingId === buildingId && entrance.id !== keepId) {
          entrance.isPrimary = false;
        }
      }
    };

    if (seg[0] === 'campuses') {
      const id = seg[1] ? decodeURIComponent(seg[1]) : '';
      const campus = state.campuses.find((c) => c.id === id);
      if (!id && method === 'GET') return json(state.campuses.map(campusView));
      if (!id && method === 'POST') {
        const record = {
          address: null,
          originAltitude: null,
          radiusMeters: null,
          ...body,
          id: `cs-${++seq}`,
        };
        state.campuses.push(record);
        return json(campusView(record));
      }
      if (!campus) return json(null, 404, 'Not found');
      if (method === 'PUT') Object.assign(campus, body);
      if (method === 'DELETE') {
        if (state.buildings.some((b) => b.campusId === id)) {
          return json(null, 409, 'Campus is still used by buildings.');
        }
        state.campuses = state.campuses.filter((c) => c.id !== id);
        return json(true);
      }
      return json(campusView(campus));
    }
    if (seg[0] === 'buildings' && seg[2] === 'entrances') {
      const buildingId = decodeURIComponent(seg[1]);
      if (method === 'POST') {
        const entrance: Entrance = {
          isPrimary: false,
          sortOrder: 0,
          ...body,
          id: `e-${++seq}`,
          buildingId,
        };
        if (entrance.isPrimary) clearPrimary(buildingId, entrance.id);
        state.entrances.push(entrance);
        return json(entrance);
      }
      return json(state.entrances.filter((e) => e.buildingId === buildingId));
    }
    if (seg[0] === 'entrances' && seg[1]) {
      const id = decodeURIComponent(seg[1]);
      const entrance = state.entrances.find((e) => e.id === id);
      if (!entrance) return json(null, 404, 'Not found');
      if (method === 'DELETE') {
        state.entrances = state.entrances.filter((e) => e.id !== id);
        return json(true);
      }
      Object.assign(entrance, body);
      if (entrance.isPrimary) clearPrimary(entrance.buildingId, entrance.id);
      return json(entrance);
    }
    if (path === '/buildings' && method === 'GET') return json(state.buildings.map(buildingView));
    if (seg[0] === 'buildings' && seg[1] && !seg[2] && method === 'GET') {
      const building = state.buildings.find((b) => b.id === decodeURIComponent(seg[1]));
      return building ? json(buildingView(building)) : json(null, 404, 'Not found');
    }
    if (seg[0] === 'buildings' && seg[2] === 'floors') {
      if (method === 'POST') {
        const floor = { ...body, id: `f-${++seq}`, buildingId: seg[1] };
        state.floors.push(floor);
        return json(floor);
      }
      return json(state.floors.filter((f) => f.buildingId === seg[1]));
    }
    if (seg[0] === 'floors' && seg[2] === 'rooms') {
      if (method === 'POST') {
        const room = { ...body, id: `r-${++seq}`, floorId: seg[1] };
        state.rooms.push(room);
        return json(room);
      }
      return json(state.rooms.filter((r) => r.floorId === seg[1]));
    }
    if (seg[0] === 'contacts' && seg[1] === 'questions' && seg[2] === 'categories') {
      return json(state.questions.filter((q) => q.categoryId === seg[3]));
    }
    if (path === '/contacts/categories/bulk-delete' && method === 'POST') {
      const ids: string[] = body.ids ?? [];
      const missing = ids.find((id) => !state.categories.some((c) => c.id === id));
      if (missing) return json(null, 404, `Không tìm thấy danh mục với ID: ${missing}`);
      const used = state.categories.filter(
        (c) => ids.includes(c.id ?? '') && state.questions.some((q) => q.categoryId === c.id),
      );
      if (used.length)
        return json(
          null,
          409,
          `Không thể xóa vì danh mục đang được câu hỏi sử dụng: ${used.map((c) => c.name).join(', ')}.`,
        );
      state.categories = state.categories.filter((c) => !ids.includes(c.id ?? ''));
      return json(ids.length);
    }
    if (
      seg[0] === 'contacts' &&
      seg[1] === 'questions' &&
      seg[3] === 'status' &&
      method === 'PUT'
    ) {
      const question = state.questions.find((q) => q.id === seg[2]);
      if (!question) return json(null, 404, 'Not found');
      question.status = body.status;
      question.note = body.note || null;
      return json(question);
    }
    if (seg[0] === 'contacts' && seg[1] === 'questions' && seg[3] === 'answers') {
      return json(state.answers.filter((a) => a.questionId === seg[2]));
    }

    const collections: [string, keyof MockState][] = [
      ['/buildings', 'buildings'],
      ['/floors', 'floors'],
      ['/rooms', 'rooms'],
      ['/contacts/categories', 'categories'],
      ['/contacts/questions', 'questions'],
      ['/contacts/answers', 'answers'],
    ];
    for (const [prefix, key] of collections) {
      if (path !== prefix && !path.startsWith(`${prefix}/`)) continue;
      const rows = state[key] as { id: string | null }[];
      const id = decodeURIComponent(path.slice(prefix.length + 1));
      if (method === 'GET')
        return id
          ? json(rows.find((r) => r.id === id) ?? null, rows.some((r) => r.id === id) ? 200 : 404)
          : json(rows);
      // Like the API: an empty campusId means "no campus", null/missing keeps the current one.
      if (key === 'buildings' && body && 'campusId' in body) {
        if (body.campusId === null) delete body.campusId;
        else if (body.campusId === '') body.campusId = null;
      }
      if (method === 'POST') {
        const record = { ...body, id: `${key}-${++seq}` };
        if (key === 'answers') {
          record.createDate = record.createdDate;
          delete record.createdDate;
        }
        rows.push(record);
        return json(record);
      }
      if (method === 'PUT') {
        const record = rows.find((r) => r.id === id);
        Object.assign(record ?? {}, body);
        return json(record);
      }
      if (method === 'DELETE') {
        (state[key] as unknown) = rows.filter((r) => r.id !== id);
        return json(true);
      }
    }
    return json(null, 404, `Unknown mock endpoint: ${method} ${path}`);
  };
}

/** Fictional `/admin/chatbot/status` body for the offline demo and tests. */
export const MOCK_CHATBOT_STATUS: ChatbotStatus = {
  configured: true,
  reachable: true,
  error: null,
  stats: {
    started_at: '2026-12-17T01:00:00Z',
    now: '2026-12-18T05:00:00Z',
    config: {
      llm_model: 'openai/gpt-oss-120b',
      embedding_model: 'jina-embeddings-v3',
      top_k: 5,
      min_similarity: 0.25,
      rrf_k: 60,
      llm_timeout: 8,
      embedding_timeout: 4,
      cache_seconds: 300,
      items: 58,
    },
    llm: {
      key_set: true,
      last_ok: '2026-12-18T04:58:00Z',
      last_error: 'HTTPStatusError 429 at 2026-12-17T09:00:00Z',
      calls: 30,
      failures: 1,
      prompt_tokens: 18000,
      completion_tokens: 2400,
      rate_limit: {
        requests_limit: 1000,
        requests_remaining: 970,
        requests_reset: '2m52s',
        tokens_limit: 8000,
        tokens_remaining: 7400,
        tokens_reset: '4.5s',
        updated_at: '2026-12-18T04:58:00Z',
      },
    },
    embedding: {
      key_set: true,
      cached: 58,
      last_ok: '2026-12-18T04:58:00Z',
      last_error: null,
      calls: 32,
      tokens: 9100,
      last_top_similarity: [0.626, 0.57, 0.569],
      last_matches: 42,
    },
    answers: { questions: 44, model: 29, bm25: 1, guide: 10, navigation: 4, error: 0 },
    latency_ms: { count: 44, avg: 1500, p50: 1400, p95: 2100, max: 6900 },
    daily: [
      {
        date: '2026-12-17',
        questions: 16,
        model: 10,
        bm25: 1,
        guide: 4,
        navigation: 1,
        error: 0,
        llm_tokens: 7000,
        embedding_tokens: 6000,
      },
      {
        date: '2026-12-18',
        questions: 28,
        model: 19,
        bm25: 0,
        guide: 6,
        navigation: 3,
        error: 0,
        llm_tokens: 13400,
        embedding_tokens: 3100,
      },
    ],
  },
};

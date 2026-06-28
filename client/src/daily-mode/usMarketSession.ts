const TZ = 'America/New_York';
const OPEN_MINUTES = 9 * 60 + 30;
const CLOSE_MINUTES = 16 * 60;

const DOW_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const DOW_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface EtParts {
  y: number;
  m: number;
  day: number;
  dow: number;
  h: number;
  min: number;
}

export interface UsMarketSession {
  isOpen: boolean;
  sessionDateLabel: string;
  statusText: string;
  isPreviewingNextSession: boolean;
  sessionWeekday: string;
}

function getEtParts(date: Date): EtParts {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );

  return {
    y: Number(parts.year),
    m: Number(parts.month),
    day: Number(parts.day),
    dow: DOW_MAP[parts.weekday] ?? 0,
    h: Number(parts.hour),
    min: Number(parts.minute),
  };
}

function formatYmd(y: number, m: number, day: number): string {
  const anchor = new Date(Date.UTC(y, m - 1, day, 17, 0, 0));
  return anchor.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: TZ,
  });
}

function weekdayFromYmd(y: number, m: number, day: number): string {
  const anchor = new Date(Date.UTC(y, m - 1, day, 17, 0, 0));
  return anchor.toLocaleDateString('en-US', { weekday: 'long', timeZone: TZ });
}

function findNextWeekdayYmd(start: Date): { y: number; m: number; day: number } {
  let probe = new Date(start.getTime());

  for (let i = 0; i < 10; i++) {
    const et = getEtParts(probe);
    if (et.dow >= 1 && et.dow <= 5) {
      return { y: et.y, m: et.m, day: et.day };
    }
    probe = new Date(probe.getTime() + 24 * 60 * 60 * 1000);
  }

  const fallback = getEtParts(start);
  return { y: fallback.y, m: fallback.m, day: fallback.day };
}

/** US equity session — when closed, points at the next open trading day. */
export function getUsMarketSession(now = new Date()): UsMarketSession {
  const et = getEtParts(now);
  const minutes = et.h * 60 + et.min;
  const isWeekday = et.dow >= 1 && et.dow <= 5;
  const isOpen = isWeekday && minutes >= OPEN_MINUTES && minutes < CLOSE_MINUTES;

  if (isOpen) {
    return {
      isOpen: true,
      sessionDateLabel: formatYmd(et.y, et.m, et.day),
      statusText: 'Market Open',
      isPreviewingNextSession: false,
      sessionWeekday: DOW_NAMES[et.dow],
    };
  }

  let session = { y: et.y, m: et.m, day: et.day };
  let isPreviewingNextSession = false;

  if (!isWeekday) {
    session = findNextWeekdayYmd(new Date(now.getTime() + 24 * 60 * 60 * 1000));
    isPreviewingNextSession = true;
  } else if (minutes >= CLOSE_MINUTES) {
    session = findNextWeekdayYmd(new Date(now.getTime() + 24 * 60 * 60 * 1000));
    isPreviewingNextSession = true;
  } else {
    // Weekday before 9:30 AM — session is still today
    isPreviewingNextSession = false;
  }

  const sessionWeekday = weekdayFromYmd(session.y, session.m, session.day);
  const isSameCalendarDay = session.y === et.y && session.m === et.m && session.day === et.day;

  const statusText = isSameCalendarDay
    ? 'Opens Today 9:30 AM ET'
    : `Opens ${sessionWeekday}`;

  return {
    isOpen: false,
    sessionDateLabel: formatYmd(session.y, session.m, session.day),
    statusText,
    isPreviewingNextSession,
    sessionWeekday,
  };
}

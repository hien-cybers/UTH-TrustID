// src/utils/courseAutoAttendance.js - Lưu danh sách môn học sinh viên đã quét QR ít nhất 1 lần
// Cho phép tự động thông báo & điểm danh 1 chạm ở các buổi học tiếp theo của cùng môn mà không cần giơ camera quét lại

const STORAGE_KEY = 'uth_verified_courses_v1';

function normalizeCode(courseCode) {
  return String(courseCode || '').trim().toUpperCase();
}

export function getVerifiedCourses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function markCourseAttendanceVerified({
  courseCode,
  classId = '',
  courseName = '',
  room = '',
  sessionId = ''
}) {
  const code = normalizeCode(courseCode);
  if (!code) return null;

  const map = getVerifiedCourses();
  const prev = map[code] || {};
  const nextRecord = {
    courseCode: code,
    classId: classId || prev.classId || '',
    courseName: courseName || prev.courseName || code,
    room: room || prev.room || 'A2-301',
    lastSessionId: sessionId || prev.lastSessionId || '',
    firstVerifiedAt: prev.firstVerifiedAt || Date.now(),
    lastCheckedAt: Date.now()
  };

  map[code] = nextRecord;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {}
  return nextRecord;
}

export function getVerifiedCourseRecord(courseCode) {
  const code = normalizeCode(courseCode);
  if (!code) return null;
  const map = getVerifiedCourses();
  return map[code] || null;
}

export function isCourseEnrolledForQuickCheckIn(courseCode) {
  return Boolean(getVerifiedCourseRecord(courseCode));
}

export function hasAlreadyCheckedInSession(courseCode, sessionId) {
  if (!sessionId) return false;
  const record = getVerifiedCourseRecord(courseCode);
  if (record?.lastSessionId && record.lastSessionId === sessionId) {
    return true;
  }
  try {
    const raw = sessionStorage.getItem('uth_checked_in_session');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.sessionId === sessionId) return true;
    }
  } catch {}
  return false;
}

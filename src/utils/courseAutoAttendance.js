// src/utils/courseAutoAttendance.js - Lưu danh sách môn học sinh viên đã quét QR ít nhất 1 lần
// Cho phép tự động thông báo & điểm danh 1 chạm ở các buổi học tiếp theo của cùng môn mà không cần giơ camera quét lại

const STORAGE_KEY = 'uth_verified_courses_v1';

function normalizeCode(courseCode) {
  return String(courseCode || '').trim().toUpperCase();
}

function getScopedStorageKey() {
  const sid = getActiveStudentProfile()?.studentId || '2251120000';
  return `${STORAGE_KEY}_${sid}`;
}

export function getVerifiedCourses() {
  try {
    const raw = localStorage.getItem(getScopedStorageKey());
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
    localStorage.setItem(getScopedStorageKey(), JSON.stringify(map));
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
  const currentStudentId = getActiveStudentProfile()?.studentId || '2251120000';
  const record = getVerifiedCourseRecord(courseCode);
  if (record?.lastSessionId && record.lastSessionId === sessionId) {
    return true;
  }
  try {
    const raw = sessionStorage.getItem('uth_checked_in_session');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed?.sessionId === sessionId &&
        (!parsed?.studentId || String(parsed.studentId) === String(currentStudentId))
      ) {
        return true;
      }
    }
  } catch {}
  return false;
}

export function removeVerifiedCourse(courseCode) {
  const code = normalizeCode(courseCode);
  if (!code) return;
  const map = getVerifiedCourses();
  if (map[code]) {
    delete map[code];
    try {
      localStorage.setItem(getScopedStorageKey(), JSON.stringify(map));
    } catch {}
  }
}

// Tính Mã PIN phòng học 6 số đồng bộ tất định giữa Màn chiếu Giảng viên và App Sinh viên từ currentNonce
export function computeSessionPinFromNonce(nonce = '849201') {
  const s = String(nonce || '849201');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) % 900000;
  }
  return String(100000 + Math.abs(h)).padStart(6, '0');
}

export function formatSessionPinDisplay(pin) {
  const clean = String(pin || '').replace(/\D/g, '').padStart(6, '0').slice(0, 6);
  return `${clean.slice(0, 3)} ${clean.slice(3)}`;
}

// Đọc hồ sơ sinh viên đang đăng nhập an toàn từ localStorage để đồng bộ tên & MSSV trên toàn App
export function getActiveStudentProfile() {
  try {
    const raw = localStorage.getItem('trustid_profile');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.studentId) {
        return {
          studentId: String(parsed.studentId),
          fullName: parsed.fullName || parsed.name || 'Nguyễn Đức Hiển',
          major: parsed.major || 'An toàn Thông tin',
          faculty: parsed.faculty || 'Công nghệ Thông tin'
        };
      }
    }
  } catch {}
  return {
    studentId: '2251120000',
    fullName: 'Nguyễn Đức Hiển',
    major: 'An toàn Thông tin',
    faculty: 'Công nghệ Thông tin'
  };
}

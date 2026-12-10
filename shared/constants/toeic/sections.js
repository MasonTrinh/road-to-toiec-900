// Hai phần của bài thi TOEIC Listening & Reading (định dạng hiện hành, 200 câu).
// Không React, không import gì — để node chạy thẳng được trong test.

export const SECTION_KEYS = Object.freeze({ LISTENING: 'listening', READING: 'reading' });

/**
 *   Listening: 100 câu, ~45 phút, băng chạy một lần, không quay lại — Part 1-4
 *   Reading:   100 câu,  75 phút, tự phân bổ giờ — Part 5-7
 */
export const TOEIC_SECTIONS = Object.freeze({
  listening: { key: 'listening', label: 'Listening', parts: [1, 2, 3, 4], questions: 100, minutes: 45, timedByAudio: true },
  reading: { key: 'reading', label: 'Reading', parts: [5, 6, 7], questions: 100, minutes: 75, timedByAudio: false },
});

export const TOTAL_QUESTIONS = 200;

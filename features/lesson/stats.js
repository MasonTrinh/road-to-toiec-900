// Mấy con số đếm được từ một buổi học. Nhiều màn cùng cần nên gom lại đây.

/** Tổng số câu nghe của một buổi. */
export const countQuestions = (day) =>
  day.listening.reduce((n, set) => n + set.questions.length, 0);

/** Tổng số câu trắc nghiệm ngữ pháp của một buổi. */
export const countExercises = (day) =>
  day.exercises.reduce((n, set) => n + set.questions.length, 0);

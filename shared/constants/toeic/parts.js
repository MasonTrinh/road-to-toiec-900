// BẢY PART của bài thi TOEIC L&R — nguồn duy nhất cho "Part n là gì".
//
// Mỗi Part mô tả bốn thứ, đúng theo đề thật:
//   · cấu trúc  — bao nhiêu câu, câu số mấy, chia thành bao nhiêu nhóm
//   · cách hiển thị — người học thấy / nghe gì (`display`)
//   · hình dạng dữ liệu — một câu hỏi của Part này cần những trường nào (`fields`)
//   · dạng câu hỏi — các kiểu hỏi hay gặp (`questionTypes`), để gắn nhãn sau này
//
// Không React, không import — chạy thẳng bằng node. Bài tập tự luyện KHÔNG thuộc
// Part nào thì xem practiceTypes.js, đừng nhét vào đây.

/**
 * Cách một Part được trình bày cho người học.
 *   photo            ảnh + nghe bốn câu miêu tả (Part 1)
 *   audio-response   chỉ nghe, chọn A–C, không có chữ (Part 2)
 *   audio-group      nghe một đoạn rồi trả lời một nhóm câu có chữ (Part 3, 4)
 *   sentence-gap     một câu có một chỗ trống (Part 5)
 *   passage-gap      một bài đọc có nhiều chỗ trống, mỗi chỗ một câu (Part 6)
 *   passage-set      một hoặc nhiều bài đọc kèm các câu hỏi (Part 7)
 */
export const DISPLAY = Object.freeze({
  PHOTO: 'photo',
  AUDIO_RESPONSE: 'audio-response',
  AUDIO_GROUP: 'audio-group',
  SENTENCE_GAP: 'sentence-gap',
  PASSAGE_GAP: 'passage-gap',
  PASSAGE_SET: 'passage-set',
});

export const TOEIC_PARTS = Object.freeze({
  1: {
    part: 1,
    key: 'photographs',
    section: 'listening',
    label: 'Photographs',
    labelVi: 'Mô tả tranh',
    questions: 6,
    numbers: [1, 6],
    groups: null, // mỗi câu là một ảnh riêng
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.PHOTO,
      showsPhoto: true,
      optionsPrinted: false, // bốn câu miêu tả chỉ NGHE, đề không in
      audioPer: 'question',
    },
    fields: { required: ['audio', 'image', 'answer'], optional: ['transcript'], transcriptShape: 'A-D' },
    photoKinds: ['one-person', 'several-people', 'no-people-scene'],
    questionTypes: ['action', 'state', 'position', 'scene-object'],
    tips: 'Nghe cả bốn phương án; loại câu sai chi tiết (đồ vật, hành động, vị trí) so với ảnh.',
  },
  2: {
    part: 2,
    key: 'question-response',
    section: 'listening',
    label: 'Question–Response',
    labelVi: 'Hỏi đáp',
    questions: 25,
    numbers: [7, 31],
    groups: null,
    choices: ['A', 'B', 'C'], // chỉ ba phương án
    display: {
      layout: DISPLAY.AUDIO_RESPONSE,
      showsPhoto: false,
      optionsPrinted: false, // câu hỏi lẫn phương án đều chỉ NGHE
      audioPer: 'question',
    },
    fields: { required: ['audio', 'answer'], optional: ['transcript'], transcriptShape: 'Q-A-B-C' },
    questionTypes: [
      'wh-question', // who / what / when / where / why / how
      'yes-no-question',
      'choice-question', // A or B?
      'statement',
      'request-suggestion',
      'tag-question',
      'negative-question',
      'indirect-question',
    ],
    tips: 'Bắt từ để hỏi ở đầu câu; coi chừng đáp án gần âm hoặc lặp từ trong câu hỏi.',
  },
  3: {
    part: 3,
    key: 'conversations',
    section: 'listening',
    label: 'Conversations',
    labelVi: 'Hội thoại ngắn',
    questions: 39,
    numbers: [32, 70],
    groups: { count: 13, size: 3 }, // 13 đoạn thoại × 3 câu
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.AUDIO_GROUP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: 'group',
      speakers: [2, 3], // hai hoặc ba người nói
      mayHaveGraphic: true, // một số nhóm kèm bảng/biểu đồ/bản đồ
    },
    fields: {
      required: ['audio', 'question', 'options', 'answer'],
      optional: ['image', 'transcript'],
      transcriptShape: 'conversation-text',
    },
    questionTypes: [
      'topic-purpose',
      'speaker-identity-place',
      'detail',
      'problem-concern',
      'next-action-request',
      'implied-meaning', // "What does the man mean when he says …?"
      'graphic', // đối chiếu lời nói với hình
    ],
    tips: 'Đọc trước câu hỏi và phương án; câu 1 thường là chủ đề, câu 3 thường là hành động tiếp theo.',
  },
  4: {
    part: 4,
    key: 'talks',
    section: 'listening',
    label: 'Talks',
    labelVi: 'Bài nói ngắn',
    questions: 30,
    numbers: [71, 100],
    groups: { count: 10, size: 3 }, // 10 bài nói × 3 câu
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.AUDIO_GROUP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: 'group',
      speakers: [1], // một người nói
      mayHaveGraphic: true,
    },
    fields: {
      required: ['audio', 'question', 'options', 'answer'],
      optional: ['image', 'transcript'],
      transcriptShape: 'talk-text',
    },
    talkKinds: [
      'announcement',
      'telephone-message',
      'recorded-message',
      'radio-broadcast', // thời tiết, tin tức, giao thông
      'advertisement',
      'meeting-excerpt',
      'speech-introduction',
      'tour-guide',
    ],
    questionTypes: ['topic-purpose', 'speaker-identity-place', 'detail', 'next-action-request', 'implied-meaning', 'graphic'],
    tips: 'Nhận dạng thể loại bài nói ngay câu đầu; "who is the speaker / listener" thường nằm ở câu 1.',
  },
  5: {
    part: 5,
    key: 'incomplete-sentences',
    section: 'reading',
    label: 'Incomplete Sentences',
    labelVi: 'Điền từ vào câu',
    questions: 30,
    numbers: [101, 130],
    groups: null, // mỗi câu độc lập
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.SENTENCE_GAP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: null,
      blankMarker: '-------',
    },
    fields: { required: ['text', 'options', 'answer'], optional: ['explain', 'vi'], transcriptShape: null },
    questionTypes: [
      'part-of-speech', // loại từ / dạng từ
      'verb-tense-voice',
      'subject-verb-agreement',
      'preposition',
      'conjunction-connector',
      'pronoun',
      'vocabulary-collocation',
      'comparison-quantifier',
    ],
    tips: 'Nhìn cấu trúc quanh chỗ trống trước; từ vựng chỉ cần khi bốn đáp án cùng loại từ.',
  },
  6: {
    part: 6,
    key: 'text-completion',
    section: 'reading',
    label: 'Text Completion',
    labelVi: 'Điền từ vào đoạn văn',
    questions: 16,
    numbers: [131, 146],
    groups: { count: 4, size: 4 }, // 4 đoạn × 4 chỗ trống
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.PASSAGE_GAP,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: null,
      passageKinds: ['email', 'memo', 'notice', 'article', 'letter', 'advertisement', 'announcement'],
    },
    fields: { required: ['passage', 'text', 'options', 'answer'], optional: ['explain', 'vi'], transcriptShape: null },
    questionTypes: [
      'word-form-grammar',
      'vocabulary',
      'connector-transition',
      'sentence-insertion', // chọn CẢ CÂU điền vào chỗ trống — mỗi đoạn có một chỗ
    ],
    tips: 'Với câu chèn nguyên câu, đọc câu trước và sau chỗ trống để bắt mạch logic; đừng chỉ nhìn ngữ pháp.',
  },
  7: {
    part: 7,
    key: 'reading-comprehension',
    section: 'reading',
    label: 'Reading Comprehension',
    labelVi: 'Đọc hiểu',
    questions: 54,
    numbers: [147, 200],
    groups: null, // số câu mỗi bài đổi theo bài, xem `structure`
    choices: ['A', 'B', 'C', 'D'],
    display: {
      layout: DISPLAY.PASSAGE_SET,
      showsPhoto: false,
      optionsPrinted: true,
      audioPer: null,
    },
    // Đề thật chia ba khối theo số bài đọc dùng chung cho một nhóm câu.
    structure: [
      { kind: 'single', passages: 1, questions: 29, numbers: [147, 175], questionsPerSet: [2, 4] },
      { kind: 'double', passages: 2, questions: 10, numbers: [176, 185], questionsPerSet: [5, 5] },
      { kind: 'triple', passages: 3, questions: 15, numbers: [186, 200], questionsPerSet: [5, 5] },
    ],
    passageKinds: [
      'email', 'letter', 'memo', 'notice', 'advertisement', 'article', 'form', 'web-page',
      'text-message-chain', 'online-chat', 'schedule', 'invoice-receipt', 'review', 'press-release',
    ],
    fields: { required: ['passage', 'text', 'options', 'answer'], optional: ['explain', 'vi'], transcriptShape: null },
    questionTypes: [
      'main-idea-purpose',
      'detail',
      'not-true', // "Which is NOT mentioned / true?"
      'inference',
      'vocabulary-in-context',
      'intention-line-reference', // "What does X mean when writing …?"
      'sentence-insertion', // "Where does the following sentence belong?"
      'cross-reference', // chỉ có ở bài đôi / bài ba: nối thông tin giữa các bài
    ],
    tips: 'Đọc câu hỏi trước, rà tìm từ khoá trong bài; bài đôi/ba thường cần đối chiếu giữa hai văn bản.',
  },
});

export const PART_NUMBERS = Object.freeze([1, 2, 3, 4, 5, 6, 7]);

/** Spec của một Part, hoặc null nếu không phải Part TOEIC (1–7). */
export const getPart = (part) => TOEIC_PARTS[part] ?? null;

export const isListeningPart = (part) => getPart(part)?.section === 'listening';
export const isReadingPart = (part) => getPart(part)?.section === 'reading';
export const partsOfSection = (section) => PART_NUMBERS.filter((n) => TOEIC_PARTS[n].section === section);

/** Part nào chứa câu hỏi số `no` (1–200); null nếu ngoài khoảng. */
export const partOfQuestionNumber = (no) =>
  PART_NUMBERS.find((n) => no >= TOEIC_PARTS[n].numbers[0] && no <= TOEIC_PARTS[n].numbers[1]) ?? null;

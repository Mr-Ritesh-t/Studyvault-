import type {
  Bookmark,
  Chapter,
  Note,
  NoteRequest,
  Notification,
  Profile,
  Subject,
} from '@/types'

const STORAGE_KEY = 'studyvault_demo_db_v1'
const SESSION_KEY = 'studyvault_demo_session_v1'

export interface DemoDatabase {
  profiles: Profile[]
  subjects: Subject[]
  chapters: Chapter[]
  notes: Note[]
  note_requests: NoteRequest[]
  bookmarks: Bookmark[]
  notifications: Notification[]
}

const now = new Date()
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString()

export const INITIAL_DEMO_DB: DemoDatabase = {
  profiles: [
    {
      id: 'demo-student-1',
      full_name: 'Ritesh Sharma',
      email: 'student@studyvault.app',
      role: 'student',
      is_active: true,
      created_at: daysAgo(45),
    },
    {
      id: 'demo-student-2',
      full_name: 'Ananya Verma',
      email: 'ananya@studyvault.app',
      role: 'student',
      is_active: true,
      created_at: daysAgo(32),
    },
    {
      id: 'demo-student-3',
      full_name: 'Kabir Patel',
      email: 'kabir@studyvault.app',
      role: 'student',
      is_active: true,
      created_at: daysAgo(18),
    },
    {
      id: 'demo-admin-1',
      full_name: 'StudyVault Admin',
      email: 'admin@studyvault.app',
      role: 'admin',
      is_active: true,
      created_at: daysAgo(90),
    },
  ],
  subjects: [
    {
      id: 'sub-os',
      name: 'Operating Systems',
      description: 'Processes, threads, CPU scheduling, memory management, deadlocks, and file systems.',
      icon: 'Cpu',
      is_published: true,
      created_at: daysAgo(60),
      updated_at: daysAgo(3),
    },
    {
      id: 'sub-ooad',
      name: 'Object Oriented Analysis & Design',
      description: 'UML diagrams, design patterns, SOLID principles, and domain modeling.',
      icon: 'Code2',
      is_published: true,
      created_at: daysAgo(55),
      updated_at: daysAgo(5),
    },
    {
      id: 'sub-dbms',
      name: 'Database Management Systems',
      description: 'ER modeling, relational algebra, SQL, normalization, transactions, and indexing.',
      icon: 'Database',
      is_published: true,
      created_at: daysAgo(50),
      updated_at: daysAgo(2),
    },
    {
      id: 'sub-cn',
      name: 'Computer Networks',
      description: 'OSI & TCP/IP models, routing protocols, congestion control, and network security.',
      icon: 'Network',
      is_published: true,
      created_at: daysAgo(45),
      updated_at: daysAgo(7),
    },
    {
      id: 'sub-se',
      name: 'Software Engineering',
      description: 'SDLC models, Agile methodologies, requirements engineering, and software testing.',
      icon: 'Layers',
      is_published: true,
      created_at: daysAgo(40),
      updated_at: daysAgo(10),
    },
    {
      id: 'sub-java',
      name: 'Java Programming',
      description: 'Core Java, OOP concepts, collections framework, multithreading, and exception handling.',
      icon: 'Coffee',
      is_published: true,
      created_at: daysAgo(35),
      updated_at: daysAgo(1),
    },
  ],
  chapters: [
    {
      id: 'ch-os-1',
      subject_id: 'sub-os',
      title: 'Introduction to OS',
      description: 'History, types of operating systems, kernel architecture, and system calls.',
      chapter_number: 1,
      is_published: true,
      created_at: daysAgo(58),
    },
    {
      id: 'ch-os-2',
      subject_id: 'sub-os',
      title: 'Process Management',
      description: 'Process states, PCB, context switching, IPC, and multithreading.',
      chapter_number: 2,
      is_published: true,
      created_at: daysAgo(56),
    },
    {
      id: 'ch-os-3',
      subject_id: 'sub-os',
      title: 'CPU Scheduling',
      description: 'FCFS, SJF, Round Robin, Priority Scheduling, and multi-level feedback queues.',
      chapter_number: 3,
      is_published: true,
      created_at: daysAgo(52),
    },
    {
      id: 'ch-os-4',
      subject_id: 'sub-os',
      title: 'Memory Management',
      description: 'Paging, segmentation, virtual memory, and page replacement algorithms.',
      chapter_number: 4,
      is_published: true,
      created_at: daysAgo(48),
    },
    {
      id: 'ch-os-5',
      subject_id: 'sub-os',
      title: 'File System',
      description: 'Directory structures, allocation methods, free-space management, and disk scheduling.',
      chapter_number: 5,
      is_published: true,
      created_at: daysAgo(42),
    },
    {
      id: 'ch-dbms-1',
      subject_id: 'sub-dbms',
      title: 'ER Model & Relational Schema',
      description: 'Entities, attributes, cardinality, and mapping ER diagrams to tables.',
      chapter_number: 1,
      is_published: true,
      created_at: daysAgo(46),
    },
    {
      id: 'ch-dbms-2',
      subject_id: 'sub-dbms',
      title: 'SQL & Normalization',
      description: 'Joins, subqueries, functional dependencies, 1NF, 2NF, 3NF, and BCNF.',
      chapter_number: 2,
      is_published: true,
      created_at: daysAgo(38),
    },
    {
      id: 'ch-ooad-1',
      subject_id: 'sub-ooad',
      title: 'UML Diagrams & Modeling',
      description: 'Use case, class, sequence, and activity diagrams with real-world examples.',
      chapter_number: 1,
      is_published: true,
      created_at: daysAgo(44),
    },
    {
      id: 'ch-cn-1',
      subject_id: 'sub-cn',
      title: 'OSI & TCP/IP Layers',
      description: 'Layered architecture, encapsulation, IP addressing, and subnetting.',
      chapter_number: 1,
      is_published: true,
      created_at: daysAgo(39),
    },
    {
      id: 'ch-java-1',
      subject_id: 'sub-java',
      title: 'OOP Foundations in Java',
      description: 'Classes, objects, inheritance, polymorphism, abstraction, and interfaces.',
      chapter_number: 1,
      is_published: true,
      created_at: daysAgo(30),
    },
  ],
  notes: [
    {
      id: 'note-1',
      subject_id: 'sub-os',
      chapter_id: 'ch-os-2',
      title: 'Process Management — Complete Notes',
      description: 'Comprehensive guide covering process lifecycle, states, PCB, and context switching with diagrams.',
      file_path: 'demo/process_management_notes.pdf',
      file_type: 'application/pdf',
      file_size: 2516582,
      allow_download: true,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(2),
      updated_at: daysAgo(2),
    },
    {
      id: 'note-2',
      subject_id: 'sub-os',
      chapter_id: 'ch-os-2',
      title: 'Process States & Transitions',
      description: 'Visual breakdown of New, Ready, Running, Waiting, and Terminated states.',
      file_path: 'demo/process_states_transitions.pdf',
      file_type: 'application/pdf',
      file_size: 1887436,
      allow_download: true,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(4),
      updated_at: daysAgo(4),
    },
    {
      id: 'note-3',
      subject_id: 'sub-os',
      chapter_id: 'ch-os-2',
      title: 'PCB and Context Switching',
      description: 'Detailed explanation of Process Control Block fields and CPU context switching overhead.',
      file_path: 'demo/pcb_context_switching.pdf',
      file_type: 'application/pdf',
      file_size: 1992294,
      allow_download: false,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(6),
      updated_at: daysAgo(6),
    },
    {
      id: 'note-4',
      subject_id: 'sub-os',
      chapter_id: 'ch-os-3',
      title: 'CPU Scheduling Solved Problems',
      description: 'Step-by-step Gantt charts and turnaround/waiting time calculations.',
      file_path: 'demo/cpu_scheduling_solved.pdf',
      file_type: 'application/pdf',
      file_size: 2202009,
      allow_download: true,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(5),
      updated_at: daysAgo(5),
    },
    {
      id: 'note-5',
      subject_id: 'sub-dbms',
      chapter_id: 'ch-dbms-2',
      title: 'Normalization Cheat Sheet (1NF–BCNF)',
      description: 'Quick revision sheet with functional dependency rules and decomposition examples.',
      file_path: 'demo/normalization_cheatsheet.pdf',
      file_type: 'application/pdf',
      file_size: 1468006,
      allow_download: true,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(1),
      updated_at: daysAgo(1),
    },
    {
      id: 'note-6',
      subject_id: 'sub-ooad',
      chapter_id: 'ch-ooad-1',
      title: 'Use Case & Class Diagrams Guide',
      description: 'UML notation reference with library management and e-commerce examples.',
      file_path: 'demo/uml_diagrams_guide.pdf',
      file_type: 'application/pdf',
      file_size: 3145728,
      allow_download: true,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(8),
      updated_at: daysAgo(8),
    },
    {
      id: 'note-7',
      subject_id: 'sub-java',
      chapter_id: 'ch-java-1',
      title: 'Core Java OOP Summary',
      description: 'Interfaces vs abstract classes, method overriding, and SOLID principles in Java.',
      file_path: 'demo/java_oop_summary.pdf',
      file_type: 'application/pdf',
      file_size: 1730150,
      allow_download: true,
      is_published: true,
      uploaded_by: 'demo-admin-1',
      created_at: daysAgo(3),
      updated_at: daysAgo(3),
    },
  ],
  note_requests: [
    {
      id: 'req-1',
      user_id: 'demo-student-1',
      subject_id: 'sub-os',
      chapter_id: null,
      custom_chapter: 'Deadlocks',
      requested_title: 'Deadlock Detection & Banker’s Algorithm',
      description: 'Please add detailed notes on Deadlock with worked examples and solutions.',
      status: 'pending',
      admin_response: null,
      related_note_id: null,
      created_at: daysAgo(1),
      updated_at: daysAgo(1),
    },
    {
      id: 'req-2',
      user_id: 'demo-student-1',
      subject_id: 'sub-os',
      chapter_id: 'ch-os-4',
      custom_chapter: null,
      requested_title: 'Paging & Segmentation Comparison',
      description: 'Summary table comparing paging, segmentation, and TLB hits.',
      status: 'completed',
      admin_response: 'Uploaded under Memory Management chapter. Happy studying!',
      related_note_id: 'note-1',
      created_at: daysAgo(6),
      updated_at: daysAgo(4),
    },
    {
      id: 'req-3',
      user_id: 'demo-student-2',
      subject_id: 'sub-cn',
      chapter_id: 'ch-cn-1',
      custom_chapter: null,
      requested_title: 'Subnetting Practice Problems',
      description: 'Need 10+ CIDR subnetting practice questions with answers.',
      status: 'under_review',
      admin_response: 'Currently preparing the answer key.',
      related_note_id: null,
      created_at: daysAgo(3),
      updated_at: daysAgo(2),
    },
  ],
  bookmarks: [
    {
      id: 'bm-1',
      user_id: 'demo-student-1',
      note_id: 'note-1',
      created_at: daysAgo(2),
    },
    {
      id: 'bm-2',
      user_id: 'demo-student-1',
      note_id: 'note-5',
      created_at: daysAgo(1),
    },
  ],
  notifications: [
    {
      id: 'notif-1',
      user_id: 'demo-student-1',
      title: 'New Notes Uploaded',
      message: '"Normalization Cheat Sheet (1NF–BCNF)" was added to Database Management Systems.',
      type: 'note_uploaded',
      is_read: false,
      created_at: daysAgo(1),
    },
    {
      id: 'notif-2',
      user_id: 'demo-student-1',
      title: 'Request Completed',
      message: 'Your request for "Paging & Segmentation Comparison" has been completed.',
      type: 'request_completed',
      is_read: false,
      created_at: daysAgo(4),
    },
    {
      id: 'notif-3',
      user_id: 'demo-admin-1',
      title: 'New Note Request',
      message: 'Ritesh Sharma requested "Deadlock Detection & Banker’s Algorithm".',
      type: 'request_update',
      is_read: false,
      created_at: daysAgo(1),
    },
  ],
}

export function loadDemoDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const initialDb = JSON.parse(JSON.stringify(INITIAL_DEMO_DB)) as DemoDatabase
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDb))
      return initialDb
    }
    return JSON.parse(raw) as DemoDatabase
  } catch (error) {
    throw new Error(
      `Could not load demo data from browser storage: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}

export function saveDemoDb(db: DemoDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch (error) {
    throw new Error(
      `Could not save demo data. Browser storage may be unavailable or full: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}

export function removeDemoSubject(database: DemoDatabase, subjectId: string): void {
  database.subjects = database.subjects.filter((subject) => subject.id !== subjectId)
  database.chapters = database.chapters.filter((chapter) => chapter.subject_id !== subjectId)
  database.notes = database.notes.filter((note) => note.subject_id !== subjectId)
}

export function removeDemoChapter(database: DemoDatabase, chapterId: string): void {
  database.chapters = database.chapters.filter((chapter) => chapter.id !== chapterId)
  database.notes = database.notes.filter((note) => note.chapter_id !== chapterId)
}

export function loadDemoSession(): Profile | null {
  const profileId = localStorage.getItem(SESSION_KEY)
  if (!profileId) return null
  const profile = loadDemoDb().profiles.find((item) => item.id === profileId && item.is_active)
  if (!profile) localStorage.removeItem(SESSION_KEY)
  return profile ?? null
}

export function saveDemoSession(profileId: string): void {
  localStorage.setItem(SESSION_KEY, profileId)
}

export function clearDemoSession(): void {
  localStorage.removeItem(SESSION_KEY)
}

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

import type { Role } from './util';

export type LinkTo = 'staff' | 'students' | 'classes' | 'exams' | 'routes' | 'campuses' | 'groups' | 'templates';
export type FieldDef = {
  key: string;
  label: string;
  type: 'text' | 'long' | 'number' | 'money' | 'date' | 'select' | 'link' | 'url' | 'file' | 'time' | 'email' | 'phone' | 'bool' | 'datetime';
  options?: string[];
  to?: LinkTo;
  list?: boolean;
  required?: boolean;
};
export type ModuleDef = { table: string; title: string; singular: string; view: Role[]; edit: Role[]; fields: FieldDef[] };

const A: Role[] = ['Super Admin'];
const OFFICE: Role[] = ['Super Admin', 'Accountant'];
const LEAD: Role[] = ['Super Admin', 'School Director'];
const ACAD: Role[] = ['Super Admin', 'School Director', 'Teacher'];
const ALL: Role[] = ['Super Admin', 'Accountant', 'Teacher', 'School Director', 'Registrar', 'Health Officer', 'Report Officer', 'EMIS Officer'];

export const MODULES = {
  groups: {
    table: 'studentGroups', title: 'Student Groups', singular: 'group', view: ACAD, edit: ACAD,
    fields: [
      { key: 'groupName', label: 'Group name', type: 'text', list: true, required: true },
      { key: 'class', label: 'Class', type: 'link', to: 'classes', list: true },
      { key: 'mentor', label: 'Mentor', type: 'link', to: 'staff', list: true },
      { key: 'department', label: 'Department / subject', type: 'text', list: true },
      { key: 'description', label: 'Description', type: 'long' },
    ],
  },
  assignments: {
    table: 'assignments', title: 'Tasks & Projects', singular: 'task or project', view: ACAD, edit: ACAD,
    fields: [
      { key: 'title', label: 'Title', type: 'text', list: true, required: true },
      { key: 'kind', label: 'Kind', type: 'select', options: ['Task', 'Project'], list: true },
      { key: 'class', label: 'Class', type: 'link', to: 'classes', list: true },
      { key: 'group', label: 'Group (optional — only this group)', type: 'link', to: 'groups', list: true },
      { key: 'subjectName', label: 'Subject', type: 'text', list: true },
      { key: 'maxScore', label: 'Max score', type: 'number', list: true },
      { key: 'dueDate', label: 'Due / deadline', type: 'date', list: true },
      { key: 'submissionStatus', label: 'Submissions', type: 'select', options: ['Open', 'Closed'], list: true },
      { key: 'assignedBy', label: 'Assigned by', type: 'link', to: 'staff' },
      { key: 'attachment', label: 'Attachment', type: 'file' },
      { key: 'description', label: 'Instructions', type: 'long' },
    ],
  },
  issuedCerts: {
    table: 'issuedCertificates', title: 'Issued Certificates', singular: 'certificate', view: LEAD, edit: LEAD,
    fields: [
      { key: 'certificateTitle', label: 'Certificate title', type: 'text', list: true, required: true },
      { key: 'student', label: 'Student', type: 'link', to: 'students', list: true, required: true },
      { key: 'template', label: 'Template', type: 'link', to: 'templates', list: true },
      { key: 'issuedOn', label: 'Issued on', type: 'date', list: true },
      { key: 'notes', label: 'Achievement / notes', type: 'long' },
    ],
  },
  timetable: {
    table: 'timetableEntries', title: 'Timetables', singular: 'timetable entry', view: ALL, edit: LEAD,
    fields: [
      { key: 'subject', label: 'Subject', type: 'text', list: true, required: true },
      { key: 'kind', label: 'Timetable', type: 'select', options: ['Class', 'Exam', 'Test'], list: true },
      { key: 'day', label: 'Day', type: 'select', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], list: true },
      { key: 'entryDate', label: 'Date (exams/tests)', type: 'date', list: true },
      { key: 'startTime', label: 'Start', type: 'time', list: true },
      { key: 'endTime', label: 'End', type: 'time', list: true },
      { key: 'class', label: 'Class', type: 'link', to: 'classes', list: true },
      { key: 'teacher', label: 'Teacher / invigilator', type: 'link', to: 'staff', list: true },
      { key: 'exam', label: 'Exam / test', type: 'link', to: 'exams' },
      { key: 'room', label: 'Room', type: 'text' },
    ],
  },
  leave: {
    table: 'leaveRequests', title: 'Leave Management', singular: 'leave request', view: ALL, edit: ['Super Admin', 'School Director', 'Registrar'],
    fields: [
      { key: 'reason', label: 'Reason', type: 'text', list: true, required: true },
      { key: 'applicantType', label: 'For', type: 'select', options: ['Staff', 'Student'], list: true },
      { key: 'staffMember', label: 'Staff member', type: 'link', to: 'staff', list: true },
      { key: 'student', label: 'Student', type: 'link', to: 'students', list: true },
      { key: 'fromDate', label: 'From', type: 'date', list: true },
      { key: 'toDate', label: 'To', type: 'date', list: true },
      { key: 'leaveType', label: 'Leave type', type: 'select', options: ['Sick', 'Casual', 'Family', 'Other'], list: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Rejected'], list: true },
      { key: 'notes', label: 'Notes', type: 'long' },
      { key: 'reviewNote', label: 'Review note', type: 'long' },
    ],
  },
  complaints: {
    table: 'feedbackMessages', title: 'Parent Complaints & Public Messages', singular: 'message', view: ['Super Admin', 'School Director', 'Registrar'], edit: ['Super Admin', 'School Director', 'Registrar'],
    fields: [
      { key: 'subject', label: 'Subject', type: 'text', list: true, required: true },
      { key: 'kind', label: 'Kind', type: 'select', options: ['Parent Complaint', 'Public Message'], list: true },
      { key: 'senderName', label: 'From', type: 'text', list: true },
      { key: 'senderPhone', label: 'Phone', type: 'phone', list: true },
      { key: 'senderEmail', label: 'Email', type: 'email' },
      { key: 'message', label: 'Message', type: 'long' },
      { key: 'status', label: 'Status', type: 'select', options: ['Open', 'In Progress', 'Resolved'], list: true },
      { key: 'response', label: 'Response', type: 'long' },
    ],
  },
  salaries: {
    table: 'salaries', title: 'Salaries', singular: 'salary', view: OFFICE, edit: OFFICE,
    fields: [
      { key: 'title', label: 'Title', type: 'text', list: true, required: true },
      { key: 'staffMember', label: 'Staff member', type: 'link', to: 'staff', list: true, required: true },
      { key: 'salaryMonth', label: 'Month', type: 'date', list: true },
      { key: 'basic', label: 'Basic', type: 'money', list: true },
      { key: 'allowances', label: 'Allowances', type: 'money', list: true },
      { key: 'deductions', label: 'Deductions', type: 'money', list: true },
      { key: 'loanDeduction', label: 'Loan deduction', type: 'money', list: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Unpaid', 'Paid'], list: true },
      { key: 'paidOn', label: 'Paid on', type: 'date' },
    ],
  },
  loans: {
    table: 'staffLoans', title: 'Loan Management', singular: 'loan', view: OFFICE, edit: OFFICE,
    fields: [
      { key: 'purpose', label: 'Purpose', type: 'text', list: true, required: true },
      { key: 'staffMember', label: 'Staff member', type: 'link', to: 'staff', list: true, required: true },
      { key: 'amount', label: 'Amount', type: 'money', list: true },
      { key: 'monthlyInstallment', label: 'Monthly installment', type: 'money', list: true },
      { key: 'repaid', label: 'Repaid', type: 'money', list: true },
      { key: 'issuedOn', label: 'Issued on', type: 'date', list: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Cleared'], list: true },
    ],
  },
  wallet: {
    table: 'walletTransactions', title: 'Family Credit & Parent Wallet', singular: 'wallet transaction', view: OFFICE, edit: OFFICE,
    fields: [
      { key: 'description', label: 'Description', type: 'text', list: true, required: true },
      { key: 'familyCode', label: 'Family code', type: 'text', list: true, required: true },
      { key: 'type', label: 'Type', type: 'select', options: ['Credit', 'Debit'], list: true },
      { key: 'amount', label: 'Amount', type: 'money', list: true },
      { key: 'transactionDate', label: 'Date', type: 'date', list: true },
    ],
  },
  certificates: {
    table: 'certificateTemplates', title: 'Certificate Templates', singular: 'template', view: LEAD, edit: LEAD,
    fields: [
      { key: 'templateName', label: 'Template name', type: 'text', list: true, required: true },
      { key: 'for', label: 'For', type: 'select', options: ['Student', 'Staff'], list: true },
      { key: 'heading', label: 'Heading', type: 'text', list: true },
      { key: 'body', label: 'Body — use {name}, {class}, {admissionNumber}, {role}, {date}, {school}', type: 'long' },
    ],
  },
  materials: {
    table: 'studyMaterials', title: 'Study Materials & Lectures', singular: 'study material', view: ALL, edit: ACAD,
    fields: [
      { key: 'title', label: 'Title', type: 'text', list: true, required: true },
      { key: 'class', label: 'Class', type: 'link', to: 'classes', list: true },
      { key: 'subjectName', label: 'Subject', type: 'text', list: true },
      { key: 'materialType', label: 'Type', type: 'select', options: ['Notes', 'Lecture video', 'Worksheet', 'Online class', 'Other'], list: true },
      { key: 'scheduledFor', label: 'Scheduled for', type: 'datetime', list: true },
      { key: 'link', label: 'Video / web link', type: 'url', list: true },
      { key: 'file', label: 'File', type: 'file', list: true },
      { key: 'description', label: 'Description', type: 'long' },
    ],
  },
  online: {
    table: 'onlineClasses', title: 'Online Classes', singular: 'online class', view: ALL, edit: ACAD,
    fields: [
      { key: 'topic', label: 'Topic', type: 'text', list: true, required: true },
      { key: 'class', label: 'Class', type: 'link', to: 'classes', list: true },
      { key: 'platform', label: 'Platform', type: 'select', options: ['Zoom', 'Google Meet', 'Jitsi', 'Other'], list: true },
      { key: 'meetingLink', label: 'Meeting link', type: 'url', list: true },
      { key: 'classDate', label: 'Date', type: 'date', list: true },
      { key: 'startTime', label: 'Start', type: 'time', list: true },
      { key: 'teacher', label: 'Teacher', type: 'link', to: 'staff', list: true },
    ],
  },
  quizzes: {
    table: 'quizzes', title: 'Quiz Management', singular: 'quiz', view: ACAD, edit: ACAD,
    fields: [
      { key: 'title', label: 'Title', type: 'text', list: true, required: true },
      { key: 'class', label: 'Class', type: 'link', to: 'classes', list: true },
      { key: 'subjectName', label: 'Subject', type: 'text', list: true },
      { key: 'quizDate', label: 'Date', type: 'date', list: true },
      { key: 'examKind', label: 'Type', type: 'select', options: ['Quiz', 'Mid Exam', 'Final Exam'], list: true },
      { key: 'examStatus', label: 'Online status', type: 'select', options: ['Draft', 'Open', 'Closed'], list: true },
      { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number', list: true },
      { key: 'points', label: 'Total points', type: 'number', list: true },
      { key: 'questions', label: 'Questions (one per line: question | correct answer | wrong option | wrong option …)', type: 'long' },
    ],
  },
  products: {
    table: 'products', title: 'Products & Stock', singular: 'product', view: OFFICE, edit: OFFICE,
    fields: [
      { key: 'productName', label: 'Product', type: 'text', list: true, required: true },
      { key: 'category', label: 'Category', type: 'select', options: ['Uniform', 'Books', 'Stationery', 'Other'], list: true },
      { key: 'price', label: 'Price', type: 'money', list: true },
      { key: 'stock', label: 'In stock', type: 'number', list: true },
      { key: 'sku', label: 'SKU', type: 'text', list: true },
    ],
  },
  sales: {
    table: 'sales', title: 'Sales', singular: 'sale', view: OFFICE, edit: A,
    fields: [
      { key: 'receipt', label: 'Receipt', type: 'text', list: true },
      { key: 'customer', label: 'Customer', type: 'text', list: true },
      { key: 'items', label: 'Items', type: 'long', list: true },
      { key: 'total', label: 'Total', type: 'money', list: true },
      { key: 'method', label: 'Method', type: 'select', options: ['Cash', 'Mobile Money', 'Bank'], list: true },
      { key: 'saleDate', label: 'Date', type: 'date', list: true },
    ],
  },
  transport: {
    table: 'transportRoutes', title: 'Transport Routes', singular: 'route', view: OFFICE, edit: OFFICE,
    fields: [
      { key: 'routeName', label: 'Route', type: 'text', list: true, required: true },
      { key: 'vehicle', label: 'Vehicle', type: 'text', list: true },
      { key: 'driver', label: 'Driver', type: 'text', list: true },
      { key: 'driverPhone', label: 'Driver phone', type: 'phone', list: true },
      { key: 'monthlyFee', label: 'Monthly fee', type: 'money', list: true },
      { key: 'stops', label: 'Stops', type: 'long' },
    ],
  },
  campuses: {
    table: 'campuses', title: 'Manage Campuses', singular: 'campus', view: A, edit: A,
    fields: [
      { key: 'campusName', label: 'Campus', type: 'text', list: true, required: true },
      { key: 'head', label: 'Head', type: 'text', list: true },
      { key: 'phone', label: 'Phone', type: 'phone', list: true },
      { key: 'address', label: 'Address', type: 'long', list: true },
    ],
  },
  // ── From Project 2 (school-management-system) ──
  devices: {
    table: 'attendanceDevices', title: 'Biometric & Barcode Devices', singular: 'device', view: ['Super Admin', 'School Director', 'Registrar'], edit: ['Super Admin', 'School Director', 'Registrar'],
    fields: [
      { key: 'deviceName', label: 'Device name', type: 'text', list: true, required: true },
      { key: 'deviceType', label: 'Type', type: 'select', options: ['Biometric', 'Barcode scanner', 'RFID', 'Face recognition'], list: true },
      { key: 'serialNumber', label: 'Serial no.', type: 'text', list: true },
      { key: 'location', label: 'Location', type: 'text', list: true },
      { key: 'ipAddress', label: 'IP address', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['Online', 'Offline', 'Maintenance'], list: true },
      { key: 'lastSync', label: 'Last sync', type: 'datetime', list: true },
    ],
  },
  website: {
    table: 'websiteContent', title: 'Website Content', singular: 'item', view: A, edit: A,
    fields: [
      { key: 'title', label: 'Title', type: 'text', list: true, required: true },
      { key: 'section', label: 'Section', type: 'select', options: ['General', 'Gallery', 'Classes to show', 'About', 'Contact'], list: true },
      { key: 'content', label: 'Content', type: 'long' },
      { key: 'imageUrl', label: 'Image URL', type: 'url', list: true },
      { key: 'visible', label: 'Show on website', type: 'bool', list: true },
    ],
  },
  automations: {
    table: 'automationTasks', title: 'Automation Settings', singular: 'automation', view: A, edit: A,
    fields: [
      { key: 'taskName', label: 'Task', type: 'text', list: true, required: true },
      { key: 'taskType', label: 'Type', type: 'select', options: ['Auto fee generation', 'Auto salary generation', 'Fee defaulter reminder', 'Birthday wishes', 'Absence alert', 'Other'], list: true },
      { key: 'frequency', label: 'Frequency', type: 'select', options: ['Daily', 'Weekly', 'Monthly'], list: true },
      { key: 'dayOfMonth', label: 'Day of month', type: 'number', list: true },
      { key: 'enabled', label: 'Enabled', type: 'bool', list: true },
      { key: 'lastRun', label: 'Last run', type: 'datetime', list: true },
      { key: 'notes', label: 'Notes', type: 'long' },
    ],
  },
  templates: {
    table: 'messageTemplates', title: 'Message Templates', singular: 'template', view: ALL, edit: LEAD,
    fields: [
      { key: 'templateName', label: 'Name', type: 'text', list: true, required: true },
      { key: 'body', label: 'Message — use {name}, {balance}, {school}', type: 'long', list: true },
    ],
  },
} satisfies Record<string, ModuleDef>;

export type ModuleKey = keyof typeof MODULES;
export const MODULE_KEYS = Object.keys(MODULES) as [ModuleKey, ...ModuleKey[]];
export type Row = Record<string, string | number | boolean | null> & { id: string };

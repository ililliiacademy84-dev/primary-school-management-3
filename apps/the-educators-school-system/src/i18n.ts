import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'om', label: 'Afaan Oromoo' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'so', label: 'Soomaali' },
  { code: 'ti', label: 'ትግርኛ' },
  { code: 'ar', label: 'العربية' },
] as const;

type Dict = Record<string, string>;
const keys = [
  'nav.dashboard', 'nav.kpis', 'nav.admissions', 'nav.students', 'nav.staff', 'nav.classes', 'nav.attendance', 'nav.health', 'nav.playground',
  'nav.fees', 'nav.expenses', 'nav.exams', 'nav.diary', 'nav.notices', 'nav.reports', 'nav.emis', 'nav.notifications', 'nav.users', 'nav.audit', 'nav.settings', 'nav.profile',
  'common.save', 'common.cancel', 'common.add', 'common.edit', 'common.delete', 'common.search', 'common.export', 'common.print', 'common.filter',
  'common.language', 'common.logout', 'common.all', 'common.from', 'common.to', 'common.loading', 'common.none', 'common.markRead', 'common.markAllRead', 'common.mainNav',
  'msg.saved', 'msg.deleted', 'msg.required', 'msg.invalidEmail', 'msg.error',
  'kpi.students', 'kpi.teachers', 'kpi.male', 'kpi.female', 'kpi.classrooms', 'kpi.levels', 'kpi.attendanceRate', 'kpi.enrolled', 'kpi.healthCases', 'kpi.playground',
  'kpi.byLevel', 'kpi.gender', 'kpi.attendanceTrend', 'kpi.monthlyEnrollment', 'kpi.healthStats', 'kpi.byGrade',
  'health.title', 'health.add', 'health.followups', 'health.student', 'health.type', 'health.severity', 'health.status', 'health.details', 'health.action', 'health.followupDate', 'health.done',
  'play.title', 'play.add', 'play.activity', 'play.date', 'play.time', 'play.supervisor', 'play.participants', 'play.incident', 'play.complete',
  'emis.title', 'emis.validate', 'emis.export', 'emis.import', 'emis.history', 'emis.status', 'emis.notConnected',
  'rep.title', 'rep.type', 'rep.pdf', 'rep.excel', 'rep.rows',
];

const en: Dict = {
  'nav.dashboard': 'Dashboard', 'nav.kpis': 'School KPIs', 'nav.admissions': 'Admission Management', 'nav.students': 'Student Management', 'nav.staff': 'Teachers & Staff',
  'nav.classes': 'Levels, Classes & Subjects', 'nav.attendance': 'Manage Attendance', 'nav.health': 'Health Monitoring', 'nav.playground': 'Playground',
  'nav.fees': 'Accounting & Fees', 'nav.expenses': 'Expense Management', 'nav.exams': 'Exam Management', 'nav.diary': 'Daily Homework Diary', 'nav.notices': 'School Noticeboard',
  'nav.reports': 'Reports', 'nav.emis': 'EMIS Integration', 'nav.notifications': 'Notifications', 'nav.users': 'Users & Roles', 'nav.audit': 'Audit Log', 'nav.settings': 'Settings', 'nav.profile': 'My Profile',
  'common.save': 'Save', 'common.cancel': 'Cancel', 'common.add': 'Add', 'common.edit': 'Edit', 'common.delete': 'Delete', 'common.search': 'Search…', 'common.export': 'Export',
  'common.print': 'Print', 'common.filter': 'Filter', 'common.language': 'Language', 'common.logout': 'Log Out', 'common.all': 'All', 'common.from': 'From', 'common.to': 'To',
  'common.loading': 'Loading…', 'common.none': 'Nothing here yet.', 'common.markRead': 'Mark read', 'common.markAllRead': 'Mark all read', 'common.mainNav': 'Main navigation',
  'msg.saved': 'Saved successfully', 'msg.deleted': 'Deleted', 'msg.required': 'This field is required', 'msg.invalidEmail': 'Enter a valid email', 'msg.error': 'Something went wrong',
  'kpi.students': 'Total students', 'kpi.teachers': 'Total teachers', 'kpi.male': 'Male students', 'kpi.female': 'Female students', 'kpi.classrooms': 'Classrooms',
  'kpi.levels': 'Educational levels', 'kpi.attendanceRate': 'Attendance rate', 'kpi.enrolled': 'Enrolled in period', 'kpi.healthCases': 'Health cases', 'kpi.playground': 'Playground activities',
  'kpi.byLevel': 'Students by level', 'kpi.gender': 'Gender distribution', 'kpi.attendanceTrend': 'Attendance trend', 'kpi.monthlyEnrollment': 'Monthly enrollment',
  'kpi.healthStats': 'Health cases by type', 'kpi.byGrade': 'Students by grade',
  'health.title': 'Student Health Monitoring', 'health.add': 'New health record', 'health.followups': 'Follow-ups due', 'health.student': 'Student', 'health.type': 'Record type',
  'health.severity': 'Severity', 'health.status': 'Health status', 'health.details': 'Details', 'health.action': 'Action taken', 'health.followupDate': 'Follow-up date', 'health.done': 'Mark done',
  'play.title': 'Playground Scheduling', 'play.add': 'Schedule activity', 'play.activity': 'Activity', 'play.date': 'Date', 'play.time': 'Time', 'play.supervisor': 'Supervisor',
  'play.participants': 'Participants', 'play.incident': 'Incident notes', 'play.complete': 'Record completion',
  'emis.title': 'EMIS Integration', 'emis.validate': 'Validate data', 'emis.export': 'Export EMIS file', 'emis.import': 'Import file', 'emis.history': 'Synchronization history',
  'emis.status': 'Integration status', 'emis.notConnected': 'Not connected to the official EMIS API. File-based exchange (CSV/Excel) is active.',
  'rep.title': 'Report Generation', 'rep.type': 'Report', 'rep.pdf': 'PDF', 'rep.excel': 'Excel', 'rep.rows': 'rows',
};

const om: Dict = {
  'nav.dashboard': 'Daashboordii', 'nav.kpis': 'Agarsiistota Mana Barumsaa', 'nav.admissions': 'Galmee Barattootaa', 'nav.students': 'Bulchiinsa Barattootaa', 'nav.staff': 'Barsiisotaa fi Hojjettoota',
  'nav.classes': 'Sadarkaa, Kutaa fi Gosa Barnootaa', 'nav.attendance': 'Argama', 'nav.health': 'Hordoffii Fayyaa', 'nav.playground': 'Dirree Taphaa',
  'nav.fees': 'Herregaa fi Kaffaltii', 'nav.expenses': 'Baasii', 'nav.exams': 'Qormaata', 'nav.diary': 'Hojii Manaa', 'nav.notices': 'Beeksisa',
  'nav.reports': 'Gabaasa', 'nav.emis': 'Walitti Hidhamiinsa EMIS', 'nav.notifications': 'Beeksisaalee', 'nav.users': 'Fayyadamtootaa fi Gahee', 'nav.audit': 'Galmee Odiitii', 'nav.settings': 'Qindaa\'ina', 'nav.profile': 'Piroofaayilii Koo',
  'common.save': 'Olkaa\'i', 'common.cancel': 'Dhiisi', 'common.add': 'Dabali', 'common.edit': 'Gulaali', 'common.delete': 'Haqi', 'common.search': 'Barbaadi…', 'common.export': 'Baasi',
  'common.print': 'Maxxansi', 'common.filter': 'Calaqqisi', 'common.language': 'Afaan', 'common.logout': 'Ba\'i', 'common.all': 'Hunda', 'common.from': 'Irraa', 'common.to': 'Hanga',
  'common.loading': 'Fe\'aa jira…', 'common.none': 'Ammaaf homtuu hin jiru.', 'common.markRead': 'Dubbifame', 'common.markAllRead': 'Hunda dubbifame godhi', 'common.mainNav': 'Qajeelfama ijoo',
  'msg.saved': 'Milkaa\'inaan olkaa\'ameera', 'msg.deleted': 'Haqameera', 'msg.required': 'Kun barbaachisaadha', 'msg.invalidEmail': 'Imeelii sirrii galchi', 'msg.error': 'Dogoggorri uumameera',
  'kpi.students': 'Barattoota waliigalaa', 'kpi.teachers': 'Barsiisota waliigalaa', 'kpi.male': 'Barattoota dhiiraa', 'kpi.female': 'Barattoota dubaraa', 'kpi.classrooms': 'Kutaalee',
  'kpi.levels': 'Sadarkaalee barnootaa', 'kpi.attendanceRate': 'Sadarkaa argamaa', 'kpi.enrolled': 'Kan galmaa\'an', 'kpi.healthCases': 'Dhimmoota fayyaa', 'kpi.playground': 'Sochiiwwan taphaa',
  'kpi.byLevel': 'Barattoota sadarkaan', 'kpi.gender': 'Qoqqoodama saalaa', 'kpi.attendanceTrend': 'Adeemsa argamaa', 'kpi.monthlyEnrollment': 'Galmee ji\'aa',
  'kpi.healthStats': 'Dhimmoota fayyaa gosaan', 'kpi.byGrade': 'Barattoota kutaan',
  'health.title': 'Hordoffii Fayyaa Barattootaa', 'health.add': 'Galmee fayyaa haaraa', 'health.followups': 'Hordoffii yeroon ga\'e', 'health.student': 'Barataa', 'health.type': 'Gosa galmee',
  'health.severity': 'Cimina', 'health.status': 'Haala fayyaa', 'health.details': 'Ibsa', 'health.action': 'Tarkaanfii fudhatame', 'health.followupDate': 'Guyyaa hordoffii', 'health.done': 'Xumurame',
  'play.title': 'Sagantaa Dirree Taphaa', 'play.add': 'Sochii qindeessi', 'play.activity': 'Sochii', 'play.date': 'Guyyaa', 'play.time': 'Yeroo', 'play.supervisor': 'To\'ataa',
  'play.participants': 'Hirmaattota', 'play.incident': 'Yaadannoo balaa', 'play.complete': 'Xumura galmeessi',
  'emis.title': 'Walitti Hidhamiinsa EMIS', 'emis.validate': 'Daataa mirkaneessi', 'emis.export': 'Faayilii EMIS baasi', 'emis.import': 'Faayilii galchi', 'emis.history': 'Seenaa walsimsiisuu',
  'emis.status': 'Haala walitti hidhamiinsaa', 'emis.notConnected': 'API EMIS mootummaa wajjin hin hidhamne. Jijjiirraan faayilii (CSV/Excel) hojii irra jira.',
  'rep.title': 'Gabaasa Qopheessuu', 'rep.type': 'Gabaasa', 'rep.pdf': 'PDF', 'rep.excel': 'Excel', 'rep.rows': 'tarreewwan',
};

const am: Dict = {
  'nav.dashboard': 'ዳሽቦርድ', 'nav.kpis': 'የትምህርት ቤት አመላካቾች', 'nav.admissions': 'የቅበላ አስተዳደር', 'nav.students': 'የተማሪዎች አስተዳደር', 'nav.staff': 'መምህራንና ሠራተኞች',
  'nav.classes': 'ደረጃዎች፣ ክፍሎችና ትምህርቶች', 'nav.attendance': 'የመገኘት አስተዳደር', 'nav.health': 'የጤና ክትትል', 'nav.playground': 'የመጫወቻ ሜዳ',
  'nav.fees': 'ሂሳብና ክፍያ', 'nav.expenses': 'ወጪዎች', 'nav.exams': 'ፈተናዎች', 'nav.diary': 'የቤት ሥራ ማስታወሻ', 'nav.notices': 'የማስታወቂያ ሰሌዳ',
  'nav.reports': 'ሪፖርቶች', 'nav.emis': 'EMIS ትስስር', 'nav.notifications': 'ማሳወቂያዎች', 'nav.users': 'ተጠቃሚዎችና ሚናዎች', 'nav.audit': 'የኦዲት መዝገብ', 'nav.settings': 'ቅንብሮች', 'nav.profile': 'የእኔ መገለጫ',
  'common.save': 'አስቀምጥ', 'common.cancel': 'ሰርዝ', 'common.add': 'ጨምር', 'common.edit': 'አስተካክል', 'common.delete': 'አጥፋ', 'common.search': 'ፈልግ…', 'common.export': 'ላክ',
  'common.print': 'አትም', 'common.filter': 'አጣራ', 'common.language': 'ቋንቋ', 'common.logout': 'ውጣ', 'common.all': 'ሁሉም', 'common.from': 'ከ', 'common.to': 'እስከ',
  'common.loading': 'በመጫን ላይ…', 'common.none': 'እስካሁን ምንም የለም።', 'common.markRead': 'እንደተነበበ ምልክት አድርግ', 'common.markAllRead': 'ሁሉንም እንደተነበበ', 'common.mainNav': 'ዋና ማውጫ',
  'msg.saved': 'በተሳካ ሁኔታ ተቀምጧል', 'msg.deleted': 'ተሰርዟል', 'msg.required': 'ይህ መስክ ያስፈልጋል', 'msg.invalidEmail': 'ትክክለኛ ኢሜይል ያስገቡ', 'msg.error': 'ስህተት ተፈጥሯል',
  'kpi.students': 'ጠቅላላ ተማሪዎች', 'kpi.teachers': 'ጠቅላላ መምህራን', 'kpi.male': 'ወንድ ተማሪዎች', 'kpi.female': 'ሴት ተማሪዎች', 'kpi.classrooms': 'የመማሪያ ክፍሎች',
  'kpi.levels': 'የትምህርት ደረጃዎች', 'kpi.attendanceRate': 'የመገኘት መጠን', 'kpi.enrolled': 'በጊዜው የተመዘገቡ', 'kpi.healthCases': 'የጤና ጉዳዮች', 'kpi.playground': 'የመጫወቻ እንቅስቃሴዎች',
  'kpi.byLevel': 'ተማሪዎች በደረጃ', 'kpi.gender': 'የጾታ ስርጭት', 'kpi.attendanceTrend': 'የመገኘት አዝማሚያ', 'kpi.monthlyEnrollment': 'ወርሃዊ ምዝገባ',
  'kpi.healthStats': 'የጤና ጉዳዮች በዓይነት', 'kpi.byGrade': 'ተማሪዎች በክፍል',
  'health.title': 'የተማሪዎች ጤና ክትትል', 'health.add': 'አዲስ የጤና መዝገብ', 'health.followups': 'የሚደርሱ ክትትሎች', 'health.student': 'ተማሪ', 'health.type': 'የመዝገብ ዓይነት',
  'health.severity': 'ክብደት', 'health.status': 'የጤና ሁኔታ', 'health.details': 'ዝርዝር', 'health.action': 'የተወሰደ እርምጃ', 'health.followupDate': 'የክትትል ቀን', 'health.done': 'ተጠናቋል',
  'play.title': 'የመጫወቻ ሜዳ መርሐግብር', 'play.add': 'እንቅስቃሴ ያቅዱ', 'play.activity': 'እንቅስቃሴ', 'play.date': 'ቀን', 'play.time': 'ሰዓት', 'play.supervisor': 'ተቆጣጣሪ',
  'play.participants': 'ተሳታፊዎች', 'play.incident': 'የአደጋ ማስታወሻ', 'play.complete': 'ማጠናቀቅ መዝግብ',
  'emis.title': 'EMIS ትስስር', 'emis.validate': 'መረጃ አረጋግጥ', 'emis.export': 'የEMIS ፋይል ላክ', 'emis.import': 'ፋይል አስገባ', 'emis.history': 'የማመሳሰል ታሪክ',
  'emis.status': 'የትስስር ሁኔታ', 'emis.notConnected': 'ከኦፊሴላዊ EMIS API ጋር አልተገናኘም። በፋይል (CSV/Excel) ልውውጥ እየሰራ ነው።',
  'rep.title': 'ሪፖርት ማመንጨት', 'rep.type': 'ሪፖርት', 'rep.pdf': 'PDF', 'rep.excel': 'Excel', 'rep.rows': 'ረድፎች',
};

const so: Dict = {
  'nav.dashboard': 'Dashboard', 'nav.kpis': 'Tilmaamayaasha Dugsiga', 'nav.admissions': 'Maamulka Diiwaangelinta', 'nav.students': 'Maamulka Ardayda', 'nav.staff': 'Macallimiinta & Shaqaalaha',
  'nav.classes': 'Heerarka, Fasallada & Maaddooyinka', 'nav.attendance': 'Maamulka Imaanshaha', 'nav.health': 'La-socodka Caafimaadka', 'nav.playground': 'Garoonka Ciyaarta',
  'nav.fees': 'Xisaabaadka & Lacagaha', 'nav.expenses': 'Kharashyada', 'nav.exams': 'Imtixaanaadka', 'nav.diary': 'Buugga Shaqada Guriga', 'nav.notices': 'Looxa Ogeysiisyada',
  'nav.reports': 'Warbixinnada', 'nav.emis': 'Isku-xirka EMIS', 'nav.notifications': 'Ogeysiisyo', 'nav.users': 'Isticmaalayaasha & Doorarka', 'nav.audit': 'Diiwaanka Hubinta', 'nav.settings': 'Dejinta', 'nav.profile': 'Astaantayda',
  'common.save': 'Kaydi', 'common.cancel': 'Jooji', 'common.add': 'Ku dar', 'common.edit': 'Wax ka beddel', 'common.delete': 'Tirtir', 'common.search': 'Raadi…', 'common.export': 'Dhoofi',
  'common.print': 'Daabac', 'common.filter': 'Sifee', 'common.language': 'Luqadda', 'common.logout': 'Ka bax', 'common.all': 'Dhammaan', 'common.from': 'Laga bilaabo', 'common.to': 'Ilaa',
  'common.loading': 'Waa la soo rarayaa…', 'common.none': 'Weli waxba ma jiraan.', 'common.markRead': 'Calaamadee akhrisay', 'common.markAllRead': 'Dhammaan calaamadee', 'common.mainNav': 'Hagaha guud',
  'msg.saved': 'Si guul leh ayaa loo kaydiyay', 'msg.deleted': 'Waa la tirtiray', 'msg.required': 'Goobtan waa loo baahan yahay', 'msg.invalidEmail': 'Geli email sax ah', 'msg.error': 'Khalad ayaa dhacay',
  'kpi.students': 'Wadarta ardayda', 'kpi.teachers': 'Wadarta macallimiinta', 'kpi.male': 'Ardayda wiilasha', 'kpi.female': 'Ardayda gabdhaha', 'kpi.classrooms': 'Fasallada',
  'kpi.levels': 'Heerarka waxbarashada', 'kpi.attendanceRate': 'Heerka imaanshaha', 'kpi.enrolled': 'La diiwaangeliyay', 'kpi.healthCases': 'Kiisaska caafimaadka', 'kpi.playground': 'Hawlaha ciyaarta',
  'kpi.byLevel': 'Ardayda heer ahaan', 'kpi.gender': 'Qaybinta jinsiga', 'kpi.attendanceTrend': 'Isbeddelka imaanshaha', 'kpi.monthlyEnrollment': 'Diiwaangelinta bishii',
  'kpi.healthStats': 'Kiisaska caafimaadka nooc ahaan', 'kpi.byGrade': 'Ardayda fasal ahaan',
  'health.title': 'La-socodka Caafimaadka Ardayda', 'health.add': 'Diiwaan caafimaad cusub', 'health.followups': 'La-socod la gaaray', 'health.student': 'Arday', 'health.type': 'Nooca diiwaanka',
  'health.severity': 'Culays', 'health.status': 'Xaaladda caafimaadka', 'health.details': 'Faahfaahin', 'health.action': 'Tallaabada la qaaday', 'health.followupDate': 'Taariikhda la-socodka', 'health.done': 'Dhammaystiran',
  'play.title': 'Jadwalka Garoonka Ciyaarta', 'play.add': 'Jadwalee hawl', 'play.activity': 'Hawl', 'play.date': 'Taariikh', 'play.time': 'Waqti', 'play.supervisor': 'Kormeere',
  'play.participants': 'Ka-qaybgalayaal', 'play.incident': 'Qoraalka shilka', 'play.complete': 'Diiwaangeli dhammaystirka',
  'emis.title': 'Isku-xirka EMIS', 'emis.validate': 'Hubi xogta', 'emis.export': 'Dhoofi faylka EMIS', 'emis.import': 'Soo geli fayl', 'emis.history': 'Taariikhda isku-dubbaridka',
  'emis.status': 'Xaaladda isku-xirka', 'emis.notConnected': 'Kuma xirna API-ga rasmiga ah ee EMIS. Isweydaarsiga faylka (CSV/Excel) ayaa shaqeynaya.',
  'rep.title': 'Samaynta Warbixinta', 'rep.type': 'Warbixin', 'rep.pdf': 'PDF', 'rep.excel': 'Excel', 'rep.rows': 'saf',
};

const ti: Dict = {
  'nav.dashboard': 'ዳሽቦርድ', 'nav.kpis': 'መለክዒታት ቤት ትምህርቲ', 'nav.admissions': 'ምምሕዳር ምእታው', 'nav.students': 'ምምሕዳር ተማሃሮ', 'nav.staff': 'መማህራንን ሰራሕተኛታትን',
  'nav.classes': 'ደረጃታት፣ ክፍልታትን ዓይነት ትምህርትን', 'nav.attendance': 'ምምሕዳር ተሳትፎ', 'nav.health': 'ክትትል ጥዕና', 'nav.playground': 'ሜዳ ጸወታ',
  'nav.fees': 'ሕሳብን ክፍሊትን', 'nav.expenses': 'ወጻኢታት', 'nav.exams': 'ፈተናታት', 'nav.diary': 'መዝገብ ዕዮ ገዛ', 'nav.notices': 'ሰሌዳ ምልክታ',
  'nav.reports': 'ጸብጻባት', 'nav.emis': 'ምትእስሳር EMIS', 'nav.notifications': 'መፍለጥታት', 'nav.users': 'ተጠቀምትን ተራታትን', 'nav.audit': 'መዝገብ ኦዲት', 'nav.settings': 'ምድላዋት', 'nav.profile': 'ናተይ መግለጺ',
  'common.save': 'ዓቅብ', 'common.cancel': 'ሰርዝ', 'common.add': 'ወስኽ', 'common.edit': 'ኣመዓራሪ', 'common.delete': 'ደምስስ', 'common.search': 'ድለ…', 'common.export': 'ስደድ',
  'common.print': 'ሕተም', 'common.filter': 'ኣጻሪ', 'common.language': 'ቋንቋ', 'common.logout': 'ውጻእ', 'common.all': 'ኩሉ', 'common.from': 'ካብ', 'common.to': 'ክሳብ',
  'common.loading': 'ይጽዓን ኣሎ…', 'common.none': 'ክሳብ ሕጂ ዋላ ሓንቲ የለን።', 'common.markRead': 'ከም ዝተንበበ ምልክት', 'common.markAllRead': 'ኩሉ ከም ዝተንበበ', 'common.mainNav': 'ቀንዲ መምርሒ',
  'msg.saved': 'ብዓወት ተዓቂቡ', 'msg.deleted': 'ተደምሲሱ', 'msg.required': 'እዚ ኣድላዪ እዩ', 'msg.invalidEmail': 'ቅኑዕ ኢመይል ኣእቱ', 'msg.error': 'ጌጋ ኣጋጢሙ',
  'kpi.students': 'ጠቕላላ ተማሃሮ', 'kpi.teachers': 'ጠቕላላ መማህራን', 'kpi.male': 'ተባዕትዮ ተማሃሮ', 'kpi.female': 'ኣንስትዮ ተማሃሮ', 'kpi.classrooms': 'ክፍልታት',
  'kpi.levels': 'ደረጃታት ትምህርቲ', 'kpi.attendanceRate': 'መጠን ተሳትፎ', 'kpi.enrolled': 'ዝተመዝገቡ', 'kpi.healthCases': 'ጉዳያት ጥዕና', 'kpi.playground': 'ንጥፈታት ጸወታ',
  'kpi.byLevel': 'ተማሃሮ ብደረጃ', 'kpi.gender': 'ምክፍፋል ጾታ', 'kpi.attendanceTrend': 'ኣንፈት ተሳትፎ', 'kpi.monthlyEnrollment': 'ወርሓዊ ምዝገባ',
  'kpi.healthStats': 'ጉዳያት ጥዕና ብዓይነት', 'kpi.byGrade': 'ተማሃሮ ብክፍሊ',
  'health.title': 'ክትትል ጥዕና ተማሃሮ', 'health.add': 'ሓድሽ መዝገብ ጥዕና', 'health.followups': 'ዝበጽሑ ክትትላት', 'health.student': 'ተማሃራይ', 'health.type': 'ዓይነት መዝገብ',
  'health.severity': 'ክብደት', 'health.status': 'ኩነታት ጥዕና', 'health.details': 'ዝርዝር', 'health.action': 'ዝተወስደ ስጉምቲ', 'health.followupDate': 'ዕለት ክትትል', 'health.done': 'ተዛዚሙ',
  'play.title': 'መደብ ሜዳ ጸወታ', 'play.add': 'ንጥፈት መድብ', 'play.activity': 'ንጥፈት', 'play.date': 'ዕለት', 'play.time': 'ሰዓት', 'play.supervisor': 'ተቆጻጻሪ',
  'play.participants': 'ተሳተፍቲ', 'play.incident': 'መዘኻኸሪ ሓደጋ', 'play.complete': 'ምዝዛም መዝግብ',
  'emis.title': 'ምትእስሳር EMIS', 'emis.validate': 'ሓበሬታ ኣረጋግጽ', 'emis.export': 'ፋይል EMIS ስደድ', 'emis.import': 'ፋይል ኣእቱ', 'emis.history': 'ታሪኽ ምስምማዕ',
  'emis.status': 'ኩነታት ምትእስሳር', 'emis.notConnected': 'ምስ ወግዓዊ EMIS API ኣይተራኸበን። ብፋይል (CSV/Excel) ምልውዋጥ ይሰርሕ ኣሎ።',
  'rep.title': 'ምድላው ጸብጻብ', 'rep.type': 'ጸብጻብ', 'rep.pdf': 'PDF', 'rep.excel': 'Excel', 'rep.rows': 'መስመራት',
};

const ar: Dict = {
  'nav.dashboard': 'لوحة التحكم', 'nav.kpis': 'مؤشرات المدرسة', 'nav.admissions': 'إدارة القبول', 'nav.students': 'إدارة الطلاب', 'nav.staff': 'المعلمون والموظفون',
  'nav.classes': 'المراحل والفصول والمواد', 'nav.attendance': 'إدارة الحضور', 'nav.health': 'المتابعة الصحية', 'nav.playground': 'الملعب',
  'nav.fees': 'المحاسبة والرسوم', 'nav.expenses': 'المصروفات', 'nav.exams': 'الامتحانات', 'nav.diary': 'دفتر الواجبات', 'nav.notices': 'لوحة الإعلانات',
  'nav.reports': 'التقارير', 'nav.emis': 'تكامل EMIS', 'nav.notifications': 'الإشعارات', 'nav.users': 'المستخدمون والأدوار', 'nav.audit': 'سجل التدقيق', 'nav.settings': 'الإعدادات', 'nav.profile': 'ملفي الشخصي',
  'common.save': 'حفظ', 'common.cancel': 'إلغاء', 'common.add': 'إضافة', 'common.edit': 'تعديل', 'common.delete': 'حذف', 'common.search': 'بحث…', 'common.export': 'تصدير',
  'common.print': 'طباعة', 'common.filter': 'تصفية', 'common.language': 'اللغة', 'common.logout': 'تسجيل الخروج', 'common.all': 'الكل', 'common.from': 'من', 'common.to': 'إلى',
  'common.loading': 'جارٍ التحميل…', 'common.none': 'لا يوجد شيء بعد.', 'common.markRead': 'تمييز كمقروء', 'common.markAllRead': 'تمييز الكل كمقروء', 'common.mainNav': 'القائمة الرئيسية',
  'msg.saved': 'تم الحفظ بنجاح', 'msg.deleted': 'تم الحذف', 'msg.required': 'هذا الحقل مطلوب', 'msg.invalidEmail': 'أدخل بريدًا إلكترونيًا صحيحًا', 'msg.error': 'حدث خطأ ما',
  'kpi.students': 'إجمالي الطلاب', 'kpi.teachers': 'إجمالي المعلمين', 'kpi.male': 'الطلاب الذكور', 'kpi.female': 'الطالبات', 'kpi.classrooms': 'الفصول الدراسية',
  'kpi.levels': 'المراحل التعليمية', 'kpi.attendanceRate': 'نسبة الحضور', 'kpi.enrolled': 'المسجلون في الفترة', 'kpi.healthCases': 'الحالات الصحية', 'kpi.playground': 'أنشطة الملعب',
  'kpi.byLevel': 'الطلاب حسب المرحلة', 'kpi.gender': 'توزيع الجنس', 'kpi.attendanceTrend': 'اتجاه الحضور', 'kpi.monthlyEnrollment': 'التسجيل الشهري',
  'kpi.healthStats': 'الحالات الصحية حسب النوع', 'kpi.byGrade': 'الطلاب حسب الصف',
  'health.title': 'المتابعة الصحية للطلاب', 'health.add': 'سجل صحي جديد', 'health.followups': 'متابعات مستحقة', 'health.student': 'الطالب', 'health.type': 'نوع السجل',
  'health.severity': 'الخطورة', 'health.status': 'الحالة الصحية', 'health.details': 'التفاصيل', 'health.action': 'الإجراء المتخذ', 'health.followupDate': 'تاريخ المتابعة', 'health.done': 'تم',
  'play.title': 'جدولة الملعب', 'play.add': 'جدولة نشاط', 'play.activity': 'النشاط', 'play.date': 'التاريخ', 'play.time': 'الوقت', 'play.supervisor': 'المشرف',
  'play.participants': 'المشاركون', 'play.incident': 'ملاحظات الحوادث', 'play.complete': 'تسجيل الإتمام',
  'emis.title': 'تكامل EMIS', 'emis.validate': 'التحقق من البيانات', 'emis.export': 'تصدير ملف EMIS', 'emis.import': 'استيراد ملف', 'emis.history': 'سجل المزامنة',
  'emis.status': 'حالة التكامل', 'emis.notConnected': 'غير متصل بواجهة EMIS الرسمية. تبادل الملفات (CSV/Excel) مفعّل.',
  'rep.title': 'إنشاء التقارير', 'rep.type': 'التقرير', 'rep.pdf': 'PDF', 'rep.excel': 'Excel', 'rep.rows': 'صفوف',
};

void keys;
const STORAGE = 'school.lang';
const stored = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE) : null;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, om: { translation: om }, am: { translation: am }, so: { translation: so }, ti: { translation: ti }, ar: { translation: ar } },
    lng: stored ?? 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
}

export function applyDir(lng: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
}

export function setLanguage(lng: string) {
  window.localStorage.setItem(STORAGE, lng);
  applyDir(lng);
  void i18n.changeLanguage(lng);
}

export default i18n;

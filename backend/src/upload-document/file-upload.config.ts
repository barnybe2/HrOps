export const FILE_UPLOAD_CONFIG = {
  // Maximum file size (10MB)
  MAX_FILE_SIZE: 10 * 1024 * 1024,

  // Allowed MIME types
  ALLOWED_MIME_TYPES: [
    // Documents
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',

    // Images
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/bmp',
  ],

  // Allowed file extensions
  ALLOWED_EXTENSIONS: [
    '.pdf',
    '.doc',
    '.docx',
    '.xls',
    '.xlsx',
    '.txt',
    '.csv',
    '.jpg',
    '.jpeg',
    '.png',
    '.gif',
    '.webp',
    '.bmp',
  ],

  // Dangerous file extensions to block
  BLOCKED_EXTENSIONS: [
    '.exe',
    '.bat',
    '.cmd',
    '.sh',
    '.php',
    '.js',
    '.jsx',
    '.ts',
    '.tsx',
    '.html',
    '.htm',
    '.asp',
    '.aspx',
    '.jsp',
    '.py',
    '.rb',
    '.pl',
    '.cgi',
    '.dll',
    '.com',
    '.msi',
    '.jar',
    '.vbs',
    '.vbe',
    '.wsf',
    '.wsh',
    '.ps1',
    '.psm1',
    '.scr',
    '.reg',
    '.inf',
    '.lnk',
    '.pif',
    '.application',
    '.gadget',
    '.hta',
    '.cpl',
    '.msc',
    '.scf',
  ],

  // Upload directory (outside web root)
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads/documents',

  // Quarantine directory for suspicious files
  QUARANTINE_DIR: process.env.QUARANTINE_DIR || './uploads/quarantine',

  // Max filename length
  MAX_FILENAME_LENGTH: 255,

  // Rate limiting
  RATE_LIMIT: {
    MAX_UPLOADS_PER_MINUTE: 10,
    MAX_UPLOADS_PER_HOUR: 50,
  },
};

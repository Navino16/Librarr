import 'reflect-metadata';
import path from 'node:path';
import { DataSource } from 'typeorm';
import { User } from './entity/User.js';
import { UserSettings } from './entity/UserSettings.js';
import { Work } from './entity/Work.js';
import { Edition } from './entity/Edition.js';
import { WorkAvailability } from './entity/WorkAvailability.js';
import { Author } from './entity/Author.js';
import { WorkAuthor } from './entity/WorkAuthor.js';
import { Series } from './entity/Series.js';
import { BookRequest } from './entity/BookRequest.js';
import { MusicAlbum } from './entity/MusicAlbum.js';
import { MusicRequest } from './entity/MusicRequest.js';
import { Issue } from './entity/Issue.js';
import { IssueComment } from './entity/IssueComment.js';
import { Session } from './entity/Session.js';
import { UnmatchedMediaItem } from './entity/UnmatchedMediaItem.js';
import { InitialSchema1774351432650 } from './migration/1774351432650-InitialSchema.js';

const CONFIG_DIR = process.env.CONFIG_DIR || path.join(process.cwd(), 'config');

const isProduction = process.env.NODE_ENV === 'production';
const synchronize = process.env.DB_SYNCHRONIZE === 'true';

if (isProduction && synchronize) {
  console.warn(
    '⚠️  WARNING: DB_SYNCHRONIZE=true in production! This can cause data loss. ' +
      'Use migrations instead. Set DB_SYNCHRONIZE=false for safety.'
  );
}

const dataSource = new DataSource({
  type: 'better-sqlite3',
  database: path.join(CONFIG_DIR, 'db', 'librarr.db'),
  synchronize: isProduction ? false : synchronize,
  migrationsRun: isProduction,
  logging: false,
  enableWAL: true,
  entities: [
    User,
    UserSettings,
    Work,
    Edition,
    WorkAvailability,
    Author,
    WorkAuthor,
    Series,
    BookRequest,
    MusicAlbum,
    MusicRequest,
    Issue,
    IssueComment,
    Session,
    UnmatchedMediaItem,
  ],
  // Listed explicitly: a glob matching nothing skips migrations silently (see docs/03-development.md)
  migrations: [InitialSchema1774351432650],
});

export default dataSource;

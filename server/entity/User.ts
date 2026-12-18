import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { UserType } from '../constants/user.js';
import { BookRequest } from './BookRequest.js';
import { MusicRequest } from './MusicRequest.js';
import { Issue } from './Issue.js';
import { UserSettings } from './UserSettings.js';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true, nullable: true })
  email?: string;

  @Column({ type: 'varchar' })
  username: string;

  @Column({ type: 'varchar', nullable: true, select: false })
  password?: string;

  @Column({ type: 'varchar', nullable: true })
  jellyfinUserId?: string;

  @Column({ type: 'varchar', nullable: true, select: false })
  jellyfinToken?: string;

  @Column({ type: 'varchar', nullable: true })
  plexId?: string;

  @Column({ type: 'varchar', nullable: true, select: false })
  plexToken?: string;

  @Column({ type: 'varchar', nullable: true })
  oidcSub?: string;

  @Column({ type: 'varchar', nullable: true })
  oidcIssuer?: string;

  @Column({ type: 'integer', default: UserType.LOCAL })
  userType: UserType;

  @Column({ type: 'integer', default: 0 })
  permissions: number;

  @Column({ type: 'varchar', nullable: true })
  avatar?: string;

  @Column({ nullable: true, type: 'integer' })
  ebookQuotaLimit?: number;

  @Column({ nullable: true, type: 'integer' })
  audiobookQuotaLimit?: number;

  @Column({ nullable: true, type: 'integer' })
  musicQuotaLimit?: number;

  @Column({ type: 'varchar', nullable: true, select: false })
  resetPasswordGuid?: string;

  @Column({ nullable: true, type: 'datetime', select: false })
  resetPasswordExpiry?: Date;

  @OneToMany(
    () => BookRequest,
    (request) => request.requestedBy
  )
  bookRequests: BookRequest[];

  @OneToMany(
    () => MusicRequest,
    (request) => request.requestedBy
  )
  musicRequests: MusicRequest[];

  @OneToMany(
    () => Issue,
    (issue) => issue.createdBy
  )
  issues: Issue[];

  @OneToOne(
    () => UserSettings,
    (settings) => settings.user,
    { cascade: true }
  )
  settings?: UserSettings;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { type IssueType, IssueStatus } from '../constants/issue.js';
import { Work } from './Work.js';
import { MusicAlbum } from './MusicAlbum.js';
import { User } from './User.js';
import { IssueComment } from './IssueComment.js';

@Entity()
export class Issue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  issueType: IssueType;

  @Column({ type: 'integer', default: IssueStatus.OPEN })
  @Index()
  status: IssueStatus;

  @ManyToOne(() => Work, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  work?: Work;

  @ManyToOne(() => MusicAlbum, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  musicAlbum?: MusicAlbum;

  @ManyToOne(
    () => User,
    (user) => user.issues
  )
  createdBy: User;

  @ManyToOne(() => User, { nullable: true })
  modifiedBy?: User;

  @OneToMany(
    () => IssueComment,
    (comment) => comment.issue
  )
  comments: IssueComment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

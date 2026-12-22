import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity()
export class UserSettings {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(
    () => User,
    (user) => user.settings
  )
  @JoinColumn()
  user: User;

  @Column({ type: 'varchar', default: 'en' })
  locale: string;

  // Default: all notification types enabled (all flags set except TEST_NOTIFICATION)
  @Column({ type: 'integer', default: 1023 })
  notificationTypes: number;

  @Column({ type: 'varchar', nullable: true })
  discordId?: string;

  @Column({ type: 'varchar', nullable: true })
  telegramChatId?: string;

  @Column({ type: 'varchar', nullable: true })
  pushbulletAccessToken?: string;

  @Column({ type: 'varchar', nullable: true })
  pushoverApplicationToken?: string;

  @Column({ type: 'varchar', nullable: true })
  pushoverUserKey?: string;
}

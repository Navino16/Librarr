import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity()
export class UnmatchedMediaItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true })
  sourceItemId: string;

  @Column({ type: 'varchar', default: 'audiobookshelf' })
  source: string;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'varchar', nullable: true })
  authors?: string;

  @Column({ type: 'varchar', nullable: true })
  isbn?: string;

  @Column({ type: 'varchar', nullable: true })
  asin?: string;

  @Column({ type: 'varchar' })
  format: string;

  @Column({ type: 'varchar', nullable: true })
  libraryName?: string;

  @Column({ type: 'varchar', nullable: true })
  sourceUrl?: string;

  // 'unmatched' = no Hardcover match, 'duplicate' = another ABS item already covers this work+format
  @Column({ type: 'varchar', default: 'unmatched' })
  reason: string;

  @CreateDateColumn()
  firstSeenAt: Date;

  @UpdateDateColumn()
  lastAttemptedAt: Date;
}

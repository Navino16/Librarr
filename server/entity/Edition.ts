import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, Index } from 'typeorm';
import { Work } from './Work.js';

@Entity()
export class Edition {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(
    () => Work,
    (work) => work.editions,
    {
      onDelete: 'CASCADE',
    }
  )
  work: Work;

  @Column({ type: 'varchar', nullable: true })
  @Index()
  isbn13?: string;

  @Column({ type: 'varchar', nullable: true })
  @Index()
  isbn10?: string;

  @Column({ type: 'varchar', nullable: true })
  @Index()
  asin?: string;

  @Column({ type: 'varchar', nullable: true })
  title?: string;

  @Column({ type: 'varchar', nullable: true })
  publisher?: string;

  @Column({ type: 'varchar', nullable: true })
  publishedDate?: string;

  // ISO 639-1 language code
  @Column({ type: 'varchar', nullable: true })
  language?: string;

  @Column({ nullable: true, type: 'integer' })
  pageCount?: number;

  @Column({ type: 'varchar', nullable: true })
  coverUrl?: string;

  @Column({ type: 'varchar' })
  format: string;

  @Column({ type: 'boolean', default: false })
  matched: boolean;

  // 'hardcover' | 'openlibrary' | 'googlebooks'
  @Column({ type: 'varchar', nullable: true })
  source?: string;

  @CreateDateColumn()
  createdAt: Date;
}

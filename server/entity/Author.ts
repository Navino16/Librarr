import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany, Index } from 'typeorm';
import { WorkAuthor } from './WorkAuthor.js';

@Entity()
export class Author {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true })
  hardcoverId: string;

  @Column({ type: 'varchar' })
  @Index()
  name: string;

  @Column({ type: 'text', nullable: true })
  bio?: string;

  @Column({ type: 'varchar', nullable: true })
  photoUrl?: string;

  @Column({ type: 'varchar', nullable: true })
  sourceUrl?: string;

  @OneToMany(
    () => WorkAuthor,
    (workAuthor) => workAuthor.author
  )
  works: WorkAuthor[];

  @CreateDateColumn()
  createdAt: Date;
}

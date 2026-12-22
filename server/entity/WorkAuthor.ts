import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Work } from './Work.js';
import { Author } from './Author.js';

@Entity()
export class WorkAuthor {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(
    () => Work,
    (work) => work.authors,
    {
      onDelete: 'CASCADE',
    }
  )
  work: Work;

  @ManyToOne(
    () => Author,
    (author) => author.works,
    {
      onDelete: 'CASCADE',
    }
  )
  author: Author;

  // 'author' | 'narrator' | 'illustrator'
  @Column({ type: 'varchar', nullable: true })
  role?: string;
}

import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Work } from './Work.js';

@Entity()
export class Series {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true })
  hardcoverId: string;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ nullable: true, type: 'integer' })
  booksCount?: number;

  @OneToMany(
    () => Work,
    (work) => work.series
  )
  works: Work[];
}

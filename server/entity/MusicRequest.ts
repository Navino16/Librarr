import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { RequestStatus } from '../constants/work.js';
import { MusicAlbum } from './MusicAlbum.js';
import { User } from './User.js';

@Entity()
export class MusicRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(
    () => MusicAlbum,
    (album) => album.requests,
    {
      onDelete: 'CASCADE',
    }
  )
  album: MusicAlbum;

  @ManyToOne(() => User)
  requestedBy: User;

  @ManyToOne(() => User, { nullable: true })
  modifiedBy?: User;

  @Column({ type: 'integer', default: RequestStatus.PENDING })
  @Index()
  status: RequestStatus;

  @Column({ nullable: true, type: 'integer' })
  lidarrServerId?: number;

  @Column({ nullable: true, type: 'integer' })
  lidarrAlbumId?: number;

  // Lidarr foreign artist ID used when adding the album
  @Column({ type: 'varchar', nullable: true })
  artistForeignId?: string;

  @Column({ nullable: true, type: 'real' })
  downloadProgress?: number;

  @Column({ type: 'varchar', nullable: true })
  downloadStatus?: string;

  @Column({ type: 'varchar', nullable: true })
  downloadTimeLeft?: string;

  @Column({ type: 'varchar', nullable: true })
  declineReason?: string;

  @Column({ type: 'boolean', default: false })
  isAutoRequest: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

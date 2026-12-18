import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, Index } from 'typeorm';
import { MusicAlbumStatus, type MusicAlbumType } from '../constants/music.js';
import { MusicRequest } from './MusicRequest.js';

@Entity()
export class MusicAlbum {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true })
  musicBrainzId: string;

  @Column({ type: 'varchar', nullable: true })
  spotifyId?: string;

  // Lidarr foreign album ID
  @Column({ type: 'varchar', nullable: true })
  foreignAlbumId?: string;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'varchar', nullable: true })
  artistName?: string;

  // MusicBrainz / Lidarr foreign artist ID
  @Column({ type: 'varchar', nullable: true })
  artistForeignId?: string;

  @Column({ type: 'varchar', nullable: true })
  coverUrl?: string;

  @Column({ type: 'varchar', nullable: true })
  releaseDate?: string;

  // 'album' | 'single' | 'ep'
  @Column({ type: 'varchar', nullable: true })
  albumType?: MusicAlbumType;

  // JSON string of genres array
  @Column({ type: 'text', nullable: true })
  genresJson?: string;

  @Column({ type: 'integer', default: MusicAlbumStatus.UNKNOWN })
  @Index()
  status: MusicAlbumStatus;

  @Column({ type: 'boolean', default: false })
  available: boolean;

  // External service tracking (Lidarr)
  @Column({ nullable: true, type: 'integer' })
  serviceId?: number;

  @Column({ nullable: true, type: 'integer' })
  externalServiceId?: number;

  @Column({ type: 'varchar', nullable: true })
  externalServiceSlug?: string;

  @Column({ type: 'datetime', nullable: true })
  mediaAddedAt?: Date;

  @OneToMany(
    () => MusicRequest,
    (request) => request.album
  )
  requests: MusicRequest[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

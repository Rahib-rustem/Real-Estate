import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BackgroundMusicTrack, MusicCategory } from '@apartments/database';

@Injectable()
export class BackgroundMusicService {
  private readonly logger = new Logger(BackgroundMusicService.name);

  constructor(
    @InjectRepository(BackgroundMusicTrack)
    private readonly trackRepository: Repository<BackgroundMusicTrack>,
  ) {}

  async getRandomActiveTracks(
    count: number,
    category?: MusicCategory,
  ): Promise<
    { id: string; url: string; name: string; durationSeconds: number | null; category: string }[]
  > {
    const where: { isActive: boolean; category?: MusicCategory } = { isActive: true };
    if (category) {
      where.category = category;
    }

    const tracks = await this.trackRepository.find({
      where,
      order: { sortOrder: 'ASC' },
    });

    if (tracks.length === 0) {
      return [];
    }

    // Shuffle and take requested count
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, Math.min(count, tracks.length));

    return selected.map((track) => ({
      id: track.id,
      url: track.fileUrl,
      name: track.name,
      durationSeconds: track.durationSeconds,
      category: track.category,
    }));
  }

  async getCategories(): Promise<{ category: string; count: number }[]> {
    const results = await this.trackRepository
      .createQueryBuilder('t')
      .select('t.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('t.is_active = :active', { active: true })
      .groupBy('t.category')
      .orderBy('count', 'DESC')
      .getRawMany();

    return results.map((r) => ({
      category: r.category,
      count: parseInt(r.count, 10),
    }));
  }

  async getRandomTrackUrl(): Promise<string> {
    const tracks = await this.trackRepository.find({
      where: { isActive: true },
    });

    if (tracks.length === 0) {
      throw new Error('No active background music tracks available');
    }

    const idx = Math.floor(Math.random() * tracks.length);
    return tracks[idx].fileUrl;
  }
}

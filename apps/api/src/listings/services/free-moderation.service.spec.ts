import { Test, TestingModule } from '@nestjs/testing';
import { FreeModerationService } from './free-moderation.service';
import { NSFWDetectionService } from './nsfw-detection.service';
import { TextModerationService } from './text-moderation.service';
import { VideoModerationService } from './video-moderation.service';
import { ProfanityDetectionService } from './profanity-detection.service';
import { CloudImageModerationService } from './cloud-image-moderation.service';

describe('FreeModerationService', () => {
  let service: FreeModerationService;
  let nsfwService: jest.Mocked<NSFWDetectionService>;
  let textService: jest.Mocked<TextModerationService>;
  let videoService: jest.Mocked<VideoModerationService>;
  let profanityService: jest.Mocked<ProfanityDetectionService>;
  let cloudImageService: jest.Mocked<CloudImageModerationService>;

  const mockNsfwService = {
    checkImages: jest.fn().mockResolvedValue({
      approved: true,
      reason: null,
      rejectedImage: undefined,
      results: [],
    }),
  };

  const mockTextService = {
    moderateText: jest.fn().mockResolvedValue({
      approved: true,
      reason: null,
      categories: {},
      scores: {},
      severity: 'SAFE',
    }),
  };

  const mockVideoService = {
    moderateVideo: jest.fn().mockResolvedValue({
      approved: true,
      reason: null,
      severity: 'SAFE',
    }),
  };

  const mockProfanityService = {
    checkText: jest.fn().mockResolvedValue({
      isProfane: false,
      detectedWords: [],
      cleanedText: '',
    }),
  };

  const mockCloudImageService = {
    isReady: jest.fn().mockReturnValue(false),
    moderateImages: jest.fn().mockResolvedValue({
      approved: true,
      reason: null,
      rejectedImages: [],
    }),
    moderateVideos: jest.fn().mockResolvedValue({
      approved: true,
      reason: null,
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FreeModerationService,
        { provide: NSFWDetectionService, useValue: mockNsfwService },
        { provide: TextModerationService, useValue: mockTextService },
        { provide: VideoModerationService, useValue: mockVideoService },
        { provide: ProfanityDetectionService, useValue: mockProfanityService },
        { provide: CloudImageModerationService, useValue: mockCloudImageService },
      ],
    }).compile();

    service = module.get<FreeModerationService>(FreeModerationService);
    nsfwService = module.get(NSFWDetectionService);
    textService = module.get(TextModerationService);
    videoService = module.get(VideoModerationService);
    profanityService = module.get(ProfanityDetectionService);
    cloudImageService = module.get(CloudImageModerationService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('moderateListing', () => {
    it('should approve listing with clean content', async () => {
      const dto = {
        title: 'Beautiful apartment',
        description: 'Nice place to live',
        mediaUrls: ['https://example.com/image1.jpg'],
      };

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(true);
      expect(result.severity).toBe('SAFE');
      expect(result.rejectionReason).toBeUndefined();
    });

    it('should reject listing with profanity in title', async () => {
      const dto = {
        title: 'Bad word here',
        description: 'Nice place',
      };
      profanityService.checkText.mockResolvedValue({
        isProfane: true,
        detectedWords: ['bad'],
        cleanedText: 'Bad word here',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(result.severity).toBe('CRITICAL');
      expect(result.rejectionReason).toContain('Profanity');
      expect(result.profanity?.detected).toBe(true);
    });

    it('should reject listing with profanity in description', async () => {
      const dto = {
        title: 'Nice title',
        description: 'Bad word here',
      };
      profanityService.checkText.mockResolvedValue({
        isProfane: true,
        detectedWords: ['bad'],
        cleanedText: 'Bad word here',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(result.severity).toBe('CRITICAL');
    });

    it('should use cloud image moderation when available', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Beautiful place',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateImages.mockResolvedValue({
        approved: true,
        reason: null,
        rejectedImages: [],
      });

      const result = await service.moderateListing(dto);

      expect(cloudImageService.moderateImages).toHaveBeenCalled();
      expect(nsfwService.checkImages).not.toHaveBeenCalled();
      expect(result.approved).toBe(true);
    });

    it('should fallback to local NSFW detection when cloud not available', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Beautiful place',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      cloudImageService.isReady.mockReturnValue(false);
      nsfwService.checkImages.mockResolvedValue({
        approved: true,
        reason: null,
        rejectedImage: undefined,
        results: [],
      });

      const result = await service.moderateListing(dto);

      expect(nsfwService.checkImages).toHaveBeenCalled();
      expect(result.approved).toBe(true);
    });

    it('should reject listing with inappropriate images (cloud)', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Beautiful place',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateImages.mockResolvedValue({
        approved: false,
        reason: 'Inappropriate content detected',
        rejectedImages: ['https://example.com/image1.jpg'],
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(result.severity).toBe('CRITICAL');
      expect(result.rejectionReason).toContain('Inappropriate');
      expect(result.images?.approved).toBe(false);
    });

    it('should reject listing with inappropriate images (local)', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Nice place',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      cloudImageService.isReady.mockReturnValue(false);
      nsfwService.checkImages.mockResolvedValue({
        approved: false,
        reason: 'NSFW content detected',
        rejectedImage: 'https://example.com/image1.jpg',
        results: [],
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(result.severity).toBe('CRITICAL');
      expect(result.images?.approved).toBe(false);
    });

    it('should use cloud video moderation when available', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Beautiful place',
        videoUrls: ['https://example.com/video1.mp4'],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateVideos.mockResolvedValue({
        approved: true,
        reason: null,
      });

      const result = await service.moderateListing(dto);

      expect(cloudImageService.moderateVideos).toHaveBeenCalled();
      expect(result.approved).toBe(true);
    });

    it('should reject listing with inappropriate videos', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Beautiful place',
        videoUrls: ['https://example.com/video1.mp4'],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateVideos.mockResolvedValue({
        approved: false,
        reason: 'Inappropriate video content',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(result.severity).toBe('CRITICAL');
      expect(result.videos?.approved).toBe(false);
    });

    it('should reject listing with inappropriate text', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Some text',
      };
      textService.moderateText.mockResolvedValue({
        approved: false,
        reason: 'Hate speech detected',
        categories: {
          hate: true,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0.9,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        severity: 'CRITICAL',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(result.severity).toBe('CRITICAL');
      expect(result.text?.approved).toBe(false);
    });

    it('should process all moderation steps in order', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Nice place',
        mediaUrls: ['https://example.com/image1.jpg'],
        videoUrls: ['https://example.com/video1.mp4'],
      };
      cloudImageService.isReady.mockReturnValue(true);

      const result = await service.moderateListing(dto);

      expect(profanityService.checkText).toHaveBeenCalled();
      expect(cloudImageService.moderateImages).toHaveBeenCalled();
      expect(cloudImageService.moderateVideos).toHaveBeenCalled();
      expect(textService.moderateText).toHaveBeenCalled();
      expect(result.approved).toBe(true);
    });

    it('should stop at first rejection (profanity)', async () => {
      const dto = {
        title: 'Bad word',
        description: 'Nice place',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      profanityService.checkText.mockResolvedValue({
        isProfane: true,
        detectedWords: ['bad'],
        cleanedText: 'Bad word here',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(cloudImageService.moderateImages).not.toHaveBeenCalled();
      expect(textService.moderateText).not.toHaveBeenCalled();
    });

    it('should stop at first rejection (images)', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Nice place',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateImages.mockResolvedValue({
        approved: false,
        reason: 'Inappropriate',
        rejectedImages: ['https://example.com/image1.jpg'],
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(false);
      expect(textService.moderateText).not.toHaveBeenCalled();
    });

    it('should handle empty media arrays', async () => {
      const dto = {
        title: 'Nice apartment',
        description: 'Nice place',
        mediaUrls: [],
        videoUrls: [],
      };

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(true);
      expect(cloudImageService.moderateImages).not.toHaveBeenCalled();
      expect(cloudImageService.moderateVideos).not.toHaveBeenCalled();
    });

    it('should handle missing title and description', async () => {
      const dto = {
        mediaUrls: ['https://example.com/image1.jpg'],
      };

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(true);
      expect(profanityService.checkText).toHaveBeenCalledWith('');
    });
  });

  describe('moderateImages', () => {
    it('should delegate to NSFW service', async () => {
      const imageUrls = ['https://example.com/image1.jpg'];
      nsfwService.checkImages.mockResolvedValue({
        approved: true,
        reason: null,
        rejectedImage: undefined,
        results: [],
      });

      const result = await service.moderateImages(imageUrls);

      expect(nsfwService.checkImages).toHaveBeenCalledWith(imageUrls);
      expect(result.approved).toBe(true);
    });

    it('should return rejection when images fail', async () => {
      const imageUrls = ['https://example.com/image1.jpg'];
      nsfwService.checkImages.mockResolvedValue({
        approved: false,
        reason: 'NSFW detected',
        rejectedImage: 'https://example.com/image1.jpg',
        results: [],
      });

      const result = await service.moderateImages(imageUrls);

      expect(result.approved).toBe(false);
      expect(result.reason).toContain('NSFW');
    });
  });

  describe('moderateVideos', () => {
    it('should moderate all videos', async () => {
      const videoUrls = [
        'https://example.com/video1.mp4',
        'https://example.com/video2.mp4',
      ];
      videoService.moderateVideo
        .mockResolvedValueOnce({
          approved: true,
          reason: null,
          severity: 'SAFE',
        })
        .mockResolvedValueOnce({
          approved: true,
          reason: null,
          severity: 'SAFE',
        });

      const result = await service.moderateVideos(videoUrls);

      expect(result.approved).toBe(true);
      expect(videoService.moderateVideo).toHaveBeenCalledTimes(2);
    });

    it('should reject on first failed video', async () => {
      const videoUrls = [
        'https://example.com/video1.mp4',
        'https://example.com/video2.mp4',
      ];
      videoService.moderateVideo
        .mockResolvedValueOnce({
          approved: false,
          reason: 'Inappropriate content',
          severity: 'CRITICAL',
        });

      const result = await service.moderateVideos(videoUrls);

      expect(result.approved).toBe(false);
      expect(result.rejectedVideo).toBe(videoUrls[0]);
      expect(videoService.moderateVideo).toHaveBeenCalledTimes(1);
    });
  });

  describe('moderateText', () => {
    it('should check profanity first', async () => {
      const text = 'Some text';
      profanityService.checkText.mockResolvedValue({
        isProfane: false,
        detectedWords: [],
        cleanedText: '',
      });
      textService.moderateText.mockResolvedValue({
        approved: true,
        reason: null,
        categories: {
          hate: false,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        severity: 'SAFE',
      });

      const result = await service.moderateText(text);

      expect(profanityService.checkText).toHaveBeenCalledWith(text);
      expect(textService.moderateText).toHaveBeenCalledWith(text);
      expect(result.approved).toBe(true);
    });

    it('should reject on profanity detection', async () => {
      const text = 'Bad word';
      profanityService.checkText.mockResolvedValue({
        isProfane: true,
        detectedWords: ['bad'],
        cleanedText: 'Bad word here',
      });

      const result = await service.moderateText(text);

      expect(result.approved).toBe(false);
      expect(textService.moderateText).not.toHaveBeenCalled();
    });

    it('should reject on text moderation failure', async () => {
      const text = 'Some text';
      profanityService.checkText.mockResolvedValue({
        isProfane: false,
        detectedWords: [],
        cleanedText: '',
      });
      textService.moderateText.mockResolvedValue({
        approved: false,
        reason: 'Hate speech',
        categories: {
          hate: true,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0.9,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        severity: 'CRITICAL',
      });

      const result = await service.moderateText(text);

      expect(result.approved).toBe(false);
      expect(result.reason).toContain('Hate');
    });
  });

  describe('edge cases', () => {
    it('should handle very long text', async () => {
      const dto = {
        title: 'A'.repeat(1000),
        description: 'B'.repeat(5000),
      };
      profanityService.checkText.mockResolvedValue({
        isProfane: false,
        detectedWords: [],
        cleanedText: '',
      });
      textService.moderateText.mockResolvedValue({
        approved: true,
        reason: null,
        categories: {
          hate: false,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        severity: 'SAFE',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(true);
    });

    it('should handle special characters in text', async () => {
      const dto = {
        title: 'Mənzil satılır - Bakı 🏠',
        description: 'Gözəl mənzil',
      };
      profanityService.checkText.mockResolvedValue({
        isProfane: false,
        detectedWords: [],
        cleanedText: '',
      });
      textService.moderateText.mockResolvedValue({
        approved: true,
        reason: null,
        categories: {
          hate: false,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        severity: 'SAFE',
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(true);
    });

    it('should handle multiple images', async () => {
      const dto = {
        title: 'Nice apartment',
        mediaUrls: [
          'https://example.com/image1.jpg',
          'https://example.com/image2.jpg',
          'https://example.com/image3.jpg',
        ],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateImages.mockResolvedValue({
        approved: true,
        reason: null,
        rejectedImages: [],
      });

      const result = await service.moderateListing(dto);

      expect(result.approved).toBe(true);
      expect(cloudImageService.moderateImages).toHaveBeenCalledWith(dto.mediaUrls);
    });

    it('should handle service errors gracefully', async () => {
      const dto = {
        title: 'Nice apartment',
        mediaUrls: ['https://example.com/image1.jpg'],
      };
      cloudImageService.isReady.mockReturnValue(true);
      cloudImageService.moderateImages.mockRejectedValue(new Error('Service error'));

      await expect(service.moderateListing(dto)).rejects.toThrow();
    });
  });
});

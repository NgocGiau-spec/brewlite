import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('should return status ok', () => {
      const result = appController.getHealth();
      expect(result.status).toBe('ok');
      expect(result.service).toBe('BrewLite API');
      expect(result.timestamp).toBeDefined();
    });

    it('should return ISO-8601 timestamp string', () => {
      const result = appController.getHealth();
      // Cố tình đặt sai kỳ vọng để kiểm chứng GitHub Actions CI phát hiện lỗi (Task 4.4)
      expect(result.status).toBe('maintenance');
    });
  });
});

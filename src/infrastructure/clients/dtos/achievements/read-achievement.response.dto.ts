import { AchievementLevel } from '../../../../domain/enums/achievement-level';

export interface AchievementThresholds {
  bronzeMin: number;
  silverMin: number;
  goldMin: number;
}

export class ReadAchievementResponseDto {
  name: string;
  description: string;
  imageUrl: string;
  achievementTimes: string[];
  level: AchievementLevel;
  thresholds?: AchievementThresholds;

  constructor(name: string, description: string, imageUrl: string, achievementTimes: string[], level: AchievementLevel, thresholds?: AchievementThresholds) {
    this.name = name;
    this.description = description;
    this.imageUrl = imageUrl;
    this.achievementTimes = achievementTimes;
    this.level = level;
    this.thresholds = thresholds;
  }
}

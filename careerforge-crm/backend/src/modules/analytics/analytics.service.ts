import {
  toApplicationAnalyticsDTO,
  toCareerAnalyticsDTO,
  toCVAnalyticsDTO,
  toInterviewAnalyticsDTO,
} from "./analytics.mapper";
import { AnalyticsRepository } from "./analytics.repository";
import type {
  AnalyticsOverviewDTO,
  ApplicationAnalyticsDTO,
  CareerAnalyticsDTO,
  CVAnalyticsDTO,
  InterviewAnalyticsDTO,
} from "./analytics.types";

export class AnalyticsService {
  constructor(private readonly repository: AnalyticsRepository = new AnalyticsRepository()) {}

  async getOverview(userId: string): Promise<AnalyticsOverviewDTO> {
    const stats = await this.repository.getOverviewStats(userId);
    return {
      cvs: {
        total: stats.totalCvs,
        published: stats.publishedCvs,
      },
      applications: {
        total: stats.totalApplications,
        active: stats.activeApplications,
        offers: stats.offerApplications,
      },
      interviews: {
        total: stats.totalInterviews,
        upcoming: stats.upcomingInterviews,
        passed: stats.passedInterviews,
      },
      career: {
        totalGoals: stats.totalGoals,
        completedGoals: stats.completedGoals,
        averageProgressPercent: stats.averageGoalProgressPercent,
      },
      companiesCount: stats.companiesCount,
      skillsCount: stats.skillsCount,
    };
  }

  async getCVAnalytics(userId: string): Promise<CVAnalyticsDTO> {
    const stats = await this.repository.getCVStats(userId);
    return toCVAnalyticsDTO(stats);
  }

  async getApplicationAnalytics(userId: string, days?: number): Promise<ApplicationAnalyticsDTO> {
    const stats = await this.repository.getApplicationStats(userId, days ?? 30);
    return toApplicationAnalyticsDTO(stats);
  }

  async getInterviewAnalytics(userId: string): Promise<InterviewAnalyticsDTO> {
    const stats = await this.repository.getInterviewStats(userId);
    return toInterviewAnalyticsDTO(stats);
  }

  async getCareerAnalytics(userId: string): Promise<CareerAnalyticsDTO> {
    const stats = await this.repository.getCareerStats(userId);
    return toCareerAnalyticsDTO(stats);
  }
}

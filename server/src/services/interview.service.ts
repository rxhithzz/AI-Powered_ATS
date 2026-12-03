import { InterviewStatus, Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { ConflictError, ForbiddenError, NotFoundError } from "../lib/errors";
import { ScheduleInterviewInput } from "../validations/interview.validation";

export class InterviewService {
  /**
   * Recruiter schedules an interview for an application on their job.
   * Rejects overlapping SCHEDULED interviews for the same recruiter with 409 Conflict.
   */
  async scheduleInterview(
    applicationId: string,
    recruiterId: string,
    input: ScheduleInterviewInput
  ) {
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        job: {
          select: { id: true, recruiterId: true },
        },
      },
    });

    if (!application) {
      throw new NotFoundError("Application not found");
    }

    if (application.job.recruiterId !== recruiterId) {
      throw new ForbiddenError(
        "You can only schedule interviews for your own job postings"
      );
    }

    const newStart = new Date(input.scheduledAt);
    const newEndMs = newStart.getTime() + input.durationMinutes * 60_000;

    // Check overlapping SCHEDULED interviews for this recruiter
    const scheduledInterviews = await prisma.interview.findMany({
      where: {
        status: InterviewStatus.SCHEDULED,
        application: {
          job: {
            recruiterId,
          },
        },
      },
      select: {
        id: true,
        scheduledAt: true,
        durationMinutes: true,
      },
    });

    const hasOverlap = scheduledInterviews.some((existing) => {
      const existingStartMs = existing.scheduledAt.getTime();
      const existingEndMs = existingStartMs + existing.durationMinutes * 60_000;
      return newStart.getTime() < existingEndMs && newEndMs > existingStartMs;
    });

    if (hasOverlap) {
      throw new ConflictError(
        "You already have an overlapping scheduled interview at this time"
      );
    }

    return prisma.interview.create({
      data: {
        applicationId,
        scheduledAt: newStart,
        durationMinutes: input.durationMinutes,
        location: input.location,
        status: InterviewStatus.SCHEDULED,
      },
    });
  }

  /**
   * List interviews for an application.
   * Visible to the recruiter who owns the job and the candidate who applied.
   */
  async getApplicationInterviews(
    applicationId: string,
    userId: string,
    role: Role
  ) {
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        job: {
          select: { recruiterId: true },
        },
      },
    });

    if (!application) {
      throw new NotFoundError("Application not found");
    }

    const isOwnerRecruiter =
      role === Role.RECRUITER && application.job.recruiterId === userId;
    const isApplicantCandidate =
      role === Role.CANDIDATE && application.candidateId === userId;

    if (!isOwnerRecruiter && !isApplicantCandidate) {
      throw new ForbiddenError(
        "You do not have permission to view interviews for this application"
      );
    }

    return prisma.interview.findMany({
      where: { applicationId },
      orderBy: { scheduledAt: "asc" },
    });
  }

  /**
   * Recruiter owner cancels a scheduled interview.
   */
  async cancelInterview(interviewId: string, recruiterId: string) {
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: {
        application: {
          include: {
            job: {
              select: { recruiterId: true },
            },
          },
        },
      },
    });

    if (!interview) {
      throw new NotFoundError("Interview not found");
    }

    if (interview.application.job.recruiterId !== recruiterId) {
      throw new ForbiddenError(
        "You can only cancel interviews for your own job postings"
      );
    }

    return prisma.interview.update({
      where: { id: interviewId },
      data: { status: InterviewStatus.CANCELLED },
    });
  }
}

export const interviewService = new InterviewService();

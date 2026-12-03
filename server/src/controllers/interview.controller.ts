import { NextFunction, Request, Response } from "express";
import { interviewService } from "../services/interview.service";

export const scheduleInterviewController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const applicationId = req.params.id;
    const recruiterId = req.user!.userId;
    const interview = await interviewService.scheduleInterview(
      applicationId,
      recruiterId,
      req.body
    );

    res.status(201).json({
      success: true,
      interview,
    });
  } catch (error) {
    next(error);
  }
};

export const getApplicationInterviewsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const applicationId = req.params.id;
    const { userId, role } = req.user!;
    const interviews = await interviewService.getApplicationInterviews(
      applicationId,
      userId,
      role
    );

    res.status(200).json({
      success: true,
      count: interviews.length,
      interviews,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelInterviewController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const interviewId = req.params.id;
    const recruiterId = req.user!.userId;
    const interview = await interviewService.cancelInterview(
      interviewId,
      recruiterId
    );

    res.status(200).json({
      success: true,
      interview,
    });
  } catch (error) {
    next(error);
  }
};

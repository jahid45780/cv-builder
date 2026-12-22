import { Prisma, type Interview } from "@prisma/client";
import { prisma } from "../../config/database";
import type {
  CreateInterviewInput,
  ListInterviewsQuery,
  PrepChecklistItem,
  UpdateInterviewInput,
} from "./interview.types";

export interface PaginatedInterviewsResult {
  items: Interview[];
  total: number;
}

function toJsonChecklist(
  checklist: PrepChecklistItem[] | null | undefined
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (checklist === undefined) {
    return undefined;
  }
  if (checklist === null) {
    return Prisma.JsonNull;
  }
  return checklist.map((item) => ({ label: item.label, completed: item.completed }));
}

export class InterviewRepository {
  async findMany(
    userId: string,
    query: ListInterviewsQuery,
    skip: number,
    take: number
  ): Promise<PaginatedInterviewsResult> {
    const now = new Date();
    const where: Prisma.InterviewWhereInput = {
      userId,
      deletedAt: null,
      ...(query.jobApplicationId ? { jobApplicationId: query.jobApplicationId } : {}),
      ...(query.outcome ? { outcome: query.outcome } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.upcoming === true ? { scheduledAt: { gte: now } } : {}),
      ...(query.upcoming === false ? { scheduledAt: { lt: now } } : {}),
    };

    const orderDirection: Prisma.SortOrder = query.upcoming === true ? "asc" : "desc";

    const [items, total] = await prisma.$transaction([
      prisma.interview.findMany({
        where,
        orderBy: [{ scheduledAt: orderDirection }],
        skip,
        take,
      }),
      prisma.interview.count({ where }),
    ]);

    return { items, total };
  }

  async findByIdForUser(id: string, userId: string): Promise<Interview | null> {
    return prisma.interview.findFirst({
      where: { id, userId, deletedAt: null },
    });
  }

  async findOwnedJobApplicationId(
    jobApplicationId: string,
    userId: string
  ): Promise<string | null> {
    const application = await prisma.jobApplication.findFirst({
      where: { id: jobApplicationId, userId, deletedAt: null },
      select: { id: true },
    });
    return application?.id ?? null;
  }

  async create(userId: string, data: CreateInterviewInput): Promise<Interview> {
    const prepChecklist = toJsonChecklist(data.prepChecklist);
    return prisma.interview.create({
      data: {
        userId,
        jobApplicationId: data.jobApplicationId,
        roundTitle: data.roundTitle,
        type: data.type ?? "TECHNICAL",
        scheduledAt: data.scheduledAt,
        durationMinutes: data.durationMinutes ?? null,
        meetingUrl: data.meetingUrl ?? null,
        location: data.location ?? null,
        interviewerNames: data.interviewerNames ?? [],
        notes: data.notes ?? null,
        ...(prepChecklist !== undefined ? { prepChecklist } : {}),
        outcome: data.outcome ?? "PENDING",
      },
    });
  }

  async update(id: string, data: UpdateInterviewInput): Promise<Interview> {
    const { prepChecklist, ...rest } = data;
    const jsonChecklist = toJsonChecklist(prepChecklist);
    return prisma.interview.update({
      where: { id },
      data: {
        ...rest,
        ...(jsonChecklist !== undefined ? { prepChecklist: jsonChecklist } : {}),
      },
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.interview.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

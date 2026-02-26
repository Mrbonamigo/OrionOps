import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const TASK_STATUSES = [
  'TODO',
  'IN_PROGRESS',
  'DONE',
  'CANCELED',
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/**
 * DTO for creating a new task inside a project.
 * Workspace and project scoping are enforced server-side.
 */
export class CreateTaskDto {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: TaskStatus;
}

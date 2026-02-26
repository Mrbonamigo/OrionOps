export class CreateProjectDto {
  // Note: Validation is handled with Zod in the controller to keep behavior explicit and consistent.
  name!: string;

  // Optional project description
  description?: string;
}

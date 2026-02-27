import { IsOptional, IsString, Matches } from 'class-validator';

export class GenerateJournalDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date?: string;

  @IsOptional()
  @IsString()
  language?: string;
}

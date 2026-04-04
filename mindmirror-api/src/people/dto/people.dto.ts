import { IsString, IsOptional } from 'class-validator';

export class UpdatePersonDto {
  @IsString()
  @IsOptional()
  user_notes?: string;
}

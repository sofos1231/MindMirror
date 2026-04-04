import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class VoiceTranscribeDto {
  @IsString()
  @IsNotEmpty()
  audioBase64!: string;

  @IsString()
  @IsOptional()
  mimeType?: string;
}

export class VoiceSessionDto {
  @IsString()
  @IsNotEmpty()
  audioBase64!: string;

  @IsString()
  @IsOptional()
  mimeType?: string;

  @IsString()
  @IsOptional()
  language?: string;
}

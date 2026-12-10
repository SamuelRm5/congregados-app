import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdatePrayerDto {
  // Cadena vacía = quitar el texto formateado (el PowerPoint usa el original)
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  formattedBody?: string;

  @IsOptional()
  @IsBoolean()
  excluded?: boolean;
}

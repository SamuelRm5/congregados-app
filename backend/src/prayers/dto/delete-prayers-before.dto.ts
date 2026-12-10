import { Matches } from 'class-validator';

export class DeletePrayersBeforeDto {
  // Fecha en hora de Bogotá; ese día también se borra
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'before debe tener formato YYYY-MM-DD',
  })
  before: string;
}

import { IsString, IsNotEmpty } from 'class-validator';

export class CompletionRequestDto {
  @IsString()
  @IsNotEmpty()
  message!: string;
}

import { Injectable } from '@nestjs/common';
import type { AiTool } from '../tool.interface.js';

@Injectable()
export class WeatherTool implements AiTool {
  name = 'getCurrentWeather';
  description = 'Get the current weather for a given city';

  async execute(params: Record<string, any>): Promise<Record<string, any>> {
    const city = params.city ?? 'Unknown';
    // Mock weather data
    const weatherData: Record<string, { temp: number; condition: string }> = {
      istanbul: { temp: 22, condition: 'sunny' },
      london: { temp: 15, condition: 'cloudy' },
      tokyo: { temp: 28, condition: 'humid' },
    };

    const data = weatherData[city.toLowerCase()] ?? { temp: 20, condition: 'clear' };

    return { city, ...data };
  }
}

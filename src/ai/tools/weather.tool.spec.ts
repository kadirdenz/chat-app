import { WeatherTool } from './weather.tool.js';

describe('WeatherTool', () => {
  let tool: WeatherTool;

  beforeEach(() => {
    tool = new WeatherTool();
  });

  it('should have correct name', () => {
    expect(tool.name).toBe('getCurrentWeather');
  });

  it('should return weather for known city', async () => {
    const result = await tool.execute({ city: 'Istanbul' });

    expect(result.city).toBe('Istanbul');
    expect(result.temp).toBe(22);
    expect(result.condition).toBe('sunny');
  });

  it('should return default weather for unknown city', async () => {
    const result = await tool.execute({ city: 'Mars' });

    expect(result.city).toBe('Mars');
    expect(result.temp).toBe(20);
    expect(result.condition).toBe('clear');
  });
});

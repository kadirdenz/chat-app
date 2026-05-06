import { ToolsService } from './tools.service.js';
import { WeatherTool } from './weather.tool.js';

describe('ToolsService', () => {
  let service: ToolsService;

  beforeEach(() => {
    service = new ToolsService(new WeatherTool());
  });

  it('should register weather tool', () => {
    const tools = service.getTools();

    expect(tools).toHaveLength(1);
    expect(tools[0].name).toBe('getCurrentWeather');
  });

  it('should execute registered tool', async () => {
    const result = await service.executeTool('getCurrentWeather', { city: 'London' });

    expect(result).toBeDefined();
    expect(result!.temp).toBe(15);
  });

  it('should return null for unknown tool', async () => {
    const result = await service.executeTool('unknownTool', {});

    expect(result).toBeNull();
  });
});

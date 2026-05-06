import { Module } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { ToolsService } from './tools/tools.service.js';
import { WeatherTool } from './tools/weather.tool.js';

@Module({
  providers: [AiService, ToolsService, WeatherTool],
  exports: [AiService, ToolsService],
})
export class AiModule {}

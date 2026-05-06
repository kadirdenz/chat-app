import { Injectable } from '@nestjs/common';
import { WeatherTool } from './weather.tool.js';
import type { AiTool } from '../tool.interface.js';

@Injectable()
export class ToolsService {
  private tools: Map<string, AiTool> = new Map();

  constructor(private weatherTool: WeatherTool) {
    this.register(weatherTool);
  }

  private register(tool: AiTool) {
    this.tools.set(tool.name, tool);
  }

  getTools(): AiTool[] {
    return Array.from(this.tools.values());
  }

  async executeTool(name: string, params: Record<string, any>) {
    const tool = this.tools.get(name);
    if (!tool) return null;
    return tool.execute(params);
  }
}

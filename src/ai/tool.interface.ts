export interface AiTool {
  name: string;
  description: string;
  execute(params: Record<string, any>): Promise<Record<string, any>>;
}

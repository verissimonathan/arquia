import { createHostedHandler } from "../server/hosted.js";
const handle = createHostedHandler(process.env);
export async function GET(request: Request) {
  return handle(request);
}
export async function POST(request: Request) {
  return handle(request);
}

import { createHostedHandler } from "../server/hosted.js";
const handle = createHostedHandler(process.env);
export default handle;

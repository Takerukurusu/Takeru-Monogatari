import { getChatGPTUser, chatGPTSignInPath } from "../chatgpt-auth"
export const dynamic = "force-dynamic"
const headers = {"Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer"}
export async function GET() {
  const user = await getChatGPTUser()
  if (!user) return new Response(null, {status:302, headers:{...headers, Location:chatGPTSignInPath("/owner-identity-check")}})
  return Response.json({siteUserId:user.userId},{headers})
}

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

export async function POST() {
  return Response.redirect(`${BASE_URL}/payonline/success`, 303);
}

export async function GET() {
  return Response.redirect(`${BASE_URL}/payonline/success`, 303);
}
